import sys, json, re, numpy as np, soundfile as sf
sys.path.insert(0, "/home/user/OpenMontage/projects/digest_2026_12_16")
from script import SEG
D = "/tmp/claude-0/s/164325057938/scratchpad/digest/"
words = json.load(open(D + "work/words.json"))
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
W = [norm(w[0]) for w in words]
starts = [0,15,37,57,83,109,133,149,180,192,218,238,255,269,309,333,357]
assert len(starts) == len(SEG)
x, sr = sf.read(D + "voice_full.wav")
def quiet_point(a, b):          # lowest-energy 20 ms frame between a and b (s)
    A, B = int(a * sr), int(b * sr)
    if B - A < int(.04 * sr): return (a + b) / 2
    fr = int(.02 * sr); e = [np.sqrt(np.mean(x[k:k + fr] ** 2)) for k in range(A, B - fr, fr // 2)]
    return (A + np.argmin(e) * fr // 2 + fr / 2) / sr
cuts = [0.0]
for k in range(1, len(starts)):
    prev_end = words[starts[k] - 1][2]; nxt = words[starts[k]][1]
    cuts.append(quiet_point(prev_end, nxt))
cuts.append(len(x) / sr)
out = []
for k, (kind, text) in enumerate(SEG):
    a, b = cuts[k], cuts[k + 1]
    sp0 = words[starts[k]][1]; sp1 = words[(starts[k + 1] - 1) if k + 1 < len(starts) else -1][2]
    out.append(dict(i=k, kind=kind, a=round(a, 3), b=round(b, 3), speech0=round(sp0, 3), speech1=round(sp1, 3), text=text))
    print(f"{k:2d} {kind:5s} {a:7.2f}-{b:7.2f} ({b-a:5.2f}s) speech {sp0:7.2f}-{sp1:7.2f} ({sp1-sp0:5.2f}s) | {' '.join(w[0] for w in words[starts[k]:(starts[k+1] if k+1<len(starts) else None)])[:90]}")
json.dump(out, open(D + "work/segments.json", "w"), indent=1)

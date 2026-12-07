import sys, wave, subprocess, numpy as np
gen, voice, out = sys.argv[1], sys.argv[2], sys.argv[3]
PH = [(0.10, 1.80), (1.92, 4.18), (4.18, 5.45), (5.45, 6.30)]          # phrases in the voice file (s), cut in the pauses
def load(f, sr=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768
A, B = load(gen), load(voice)
env = lambda x, h=160: np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1))
EA, EB = env(A), env(B)
res = []; prev_end = 0
for a, b in PH:
    seg = EB[int(a * 100):int(b * 100)]; L = len(seg); best = (-2, 0, 1)
    for sc in np.arange(0.85, 1.26, 0.02):
        n = int(L * sc); s2 = np.interp(np.linspace(0, L - 1, n), np.arange(L), seg)
        for off in range(max(0, int(a * 100) - 10), int(a * 100) + 110):
            if off + n > len(EA): break
            c = np.corrcoef(EA[off:off + n], s2)[0, 1]
            if c > best[0]: best = (c, off / 100, sc)
    res.append((a, b) + best); print(f"phrase {a:.2f}-{b:.2f}: at {best[1]:.2f}s, x{best[2]:.2f}, corr {best[0]:.2f}")
# build the aligned track: each phrase cut from the clean voice, time-stretched, placed at its found start
parts, lab = [], []
for i, (a, b, c, at, sc) in enumerate(res):
    parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={1 / sc:.4f},adelay={int(at * 1000)}:all=1[p{i}]"); lab.append(f"[p{i}]")
fc = ";".join(parts) + f";{''.join(lab)}amix=inputs={len(lab)}:normalize=0[a]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", voice, "-filter_complex", fc, "-map", "[a]", "-ar", "48000", out], check=True)
import json; json.dump([[at, at + (b - a) / sc] for a, b, c, at, sc in res], open(out.rsplit(".", 1)[0] + ".json", "w"))

"""Fit the clean TTS voice to the Wan clip's own timing, so the clip plays 1:1 and Arnold moves naturally.

Per part:
  * the clip is trimmed to its speech (+ small margins); known Wan glitches are cut out (CUTS);
  * TTS words are matched to the clip's ASR words; word starts give the time map;
  * anchors = words after a pause (> 0.12 s), at least 0.8 s apart; each span between anchors is time-stretched with
    ffmpeg rubberband (pitch and formants kept), spans joined with 10 ms crossfades.
Writes  vo_w/pXX.wav  (voice in part time, length = part length),
        asr_w/pXX.json (TTS words in part time),
        seg/pXX.json   ({"segs": [[clip_a, clip_b], ...], "len": part length}).
usage: warp_voice.py <aff dir>"""
import sys, json, re, difflib, subprocess, os, numpy as np, soundfile as sf
A = sys.argv[1]; SR = 48000; FPS = 30
for d in ("vo_w", "asr_w", "seg"): os.makedirs(f"{A}/{d}", exist_ok=True)
LEAD, TAIL = 0.10, 0.20
# Wan glitches: p08 adds an extra phrase after "...on our side."; p13 says "you see every trad-" twice.
CUTS = {"08": [(6.92, 99)], "13": [(1.70, 3.30)]}
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
snap = lambda x: round(x * FPS) / FPS

def stretch(seg, ratio):
    if abs(ratio - 1) < .01: return seg
    n = int(round(len(seg) * ratio))
    if len(seg) < SR * .05: return np.interp(np.linspace(0, len(seg) - 1, max(1, n)), np.arange(len(seg)), seg).astype(np.float32)
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", f"rubberband=tempo={1 / ratio:.5f}:transients=smooth:formant=preserved:pitchq=quality",
                        "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=seg.astype(np.float32).tobytes(), capture_output=True, check=True)
    out = np.frombuffer(p.stdout, np.float32).copy()
    return out[:n] if len(out) >= n else np.concatenate([out, np.zeros(n - len(out), np.float32)])

def speech_end(wav):
    x, sr = sf.read(wav); x = x if x.ndim == 1 else x.mean(1)
    fr = int(sr * .02); r = np.sqrt(np.convolve(x ** 2, np.ones(fr) / fr, "same"))[::fr]
    v = np.where(r > r.max() * .06)[0]; return v[-1] * .02

for i in range(1, 17):
    p = f"{i:02d}"
    a, sr = sf.read(f"{A}/vo/p{p}.wav", dtype="float32"); assert sr == SR
    tw = json.load(open(f"{A}/asr/p{p}.json")); cw = json.load(open(f"{A}/casr/p{p}.json"))
    vd = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{A}/wan/p{p}.mp4"]))
    e_end = speech_end(f"{A}/casr/p{p}.wav")
    cuts = CUTS.get(p, [])
    cw = [w for w in cw if not any(c0 <= w["s"] < c1 for c0, c1 in cuts)]
    # match words (TTS <-> clip) on word starts
    sm = difflib.SequenceMatcher(None, [norm(w["w"]) for w in tw], [norm(w["w"]) for w in cw], autojunk=False)
    pairs = [(tw[b.a + k]["s"], cw[b.b + k]["s"]) for b in sm.get_matching_blocks() for k in range(b.size)]
    mono = [pairs[0]]
    for q in pairs[1:]:
        if q[0] > mono[-1][0] + .03 and q[1] > mono[-1][1] + .03: mono.append(q)
    pairs = mono
    slope = np.median([(b[1] - a_[1]) / (b[0] - a_[0]) for a_, b in zip(pairs[:-1], pairs[1:])]) if len(pairs) > 2 else 1.0
    last_tts = tw[-1]
    v_end = pairs[-1][1] + (last_tts["e"] - pairs[-1][0]) * slope
    v_end = min(v_end, e_end + .08, min([c0 for c0, _ in cuts if c0 > pairs[-1][1]], default=vd))
    pairs.append((last_tts["e"], v_end))
    ct = np.array([q[0] for q in pairs]); cv = np.array([q[1] for q in pairs])
    def f(x):                                                       # tts time -> clip time
        if x <= ct[0]: return cv[0] - (ct[0] - x)
        if x >= ct[-1]: return cv[-1] + (x - ct[-1])
        return float(np.interp(x, ct, cv))
    # clip segments (clip time) -> part time
    c_a = max(0.0, snap(f(tw[0]["s"]) - LEAD)); c_b = min(vd - 2 / FPS, snap(v_end + TAIL))
    segs, x = [], c_a
    for c0, c1 in sorted(cuts):
        if c0 >= c_b: break
        if c0 > x: segs.append([x, snap(c0)])
        x = max(x, snap(c1))
    if x < c_b: segs.append([x, c_b])
    L = sum(b - a_ for a_, b in segs)
    def to_part(ctime):
        acc = 0.0
        for s0, s1 in segs:
            if ctime < s1 or [s0, s1] == segs[-1]: return acc + max(0.0, ctime - s0)
            acc += s1 - s0
        return acc
    g = lambda x: to_part(f(x))                                     # tts time -> part time
    # anchors at pauses
    anc = [tw[0]["s"]]
    for k in range(1, len(tw)):
        if tw[k]["s"] - tw[k - 1]["e"] > .12 or tw[k]["s"] - anc[-1] > 2.5:
            if tw[k]["s"] - anc[-1] >= .8: anc.append(tw[k]["s"])
    for c0, c1 in cuts:                                             # a cut must fall on an anchor
        for k in range(1, len(tw)):
            if f(tw[k - 1]["s"]) < c0 <= f(tw[k]["s"]) and tw[k]["s"] not in anc: anc.append(tw[k]["s"])
    anc = sorted(anc)
    if tw[-1]["e"] - anc[-1] < .5 and len(anc) > 1: anc.pop()
    anc.append(tw[-1]["e"])
    bounds = [0.0] + anc + [len(a) / SR]
    out = []; xf = int(.01 * SR)
    start_pad = g(0.0)
    if start_pad > 0: out.append(np.zeros(int(round(start_pad * SR)), np.float32))
    src_from = 0.0 if start_pad >= 0 else -start_pad
    for b0, b1 in zip(bounds[:-1], bounds[1:]):
        b0 = max(b0, src_from)
        if b1 <= b0: continue
        src = a[int(b0 * SR):int(b1 * SR)]
        tgt = g(b1) - g(b0) if b1 < bounds[-1] else (b1 - b0)
        ratio = max(.6, min(1.6, tgt / max(1e-3, b1 - b0)))
        seg = stretch(src, ratio)
        if out and len(out[-1]) > xf and len(seg) > xf:
            ramp = np.linspace(0, 1, xf, dtype=np.float32)
            out[-1][-xf:] = out[-1][-xf:] * (1 - ramp) + seg[:xf] * ramp; seg = seg[xf:]
        out.append(seg)
    w = np.concatenate(out)
    n = int(round(L * SR))
    w = w[:n] if len(w) >= n else np.concatenate([w, np.zeros(n - len(w), np.float32)])
    fo = int(.03 * SR); w[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    sf.write(f"{A}/vo_w/p{p}.wav", w, SR)
    json.dump([dict(w=x["w"], s=round(g(x["s"]), 3), e=round(g(x["e"]), 3)) for x in tw], open(f"{A}/asr_w/p{p}.json", "w"))
    json.dump(dict(segs=segs, len=L), open(f"{A}/seg/p{p}.json", "w"))
    print(p, f"tts {len(a) / SR:.2f}s  part {L:.2f}s  segs {[[round(s, 2) for s in q] for q in segs]}  slope {slope:.2f}  pairs {len(pairs)}/{len(tw)}  anchors {len(anc)}")

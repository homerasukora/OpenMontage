"""Lay the original ElevenLabs voice over the Wan clip WITHOUT any time-stretching.

Wan keeps our voice almost verbatim but inserts pauses (and here and there re-voices a phrase start). So the clean voice is cut
into pieces and each piece is placed where the clip says it:
  * every 50 ms window of the TTS is located in the clip audio by cross-correlation (offsets only grow);
  * offsets are median-filtered and grouped into runs of a constant offset;
  * the voice is cut at the quietest point between two runs and each piece is placed at its run's offset (5 ms fades);
  * the clip is trimmed to the speech, Wan glitches are cut out (CUTS) and everything is mapped to part time.
Writes vo_w/pXX.wav, asr_w/pXX.json, seg/pXX.json (same format as warp_voice.py).
usage: place_voice.py <aff dir>"""
import sys, json, math, subprocess, os, re, difflib, numpy as np, soundfile as sf
from scipy.signal import correlate
A = sys.argv[1]; SR = 48000; FPS = 30
for d in ("vo_w", "asr_w", "seg", "ca48"): os.makedirs(f"{A}/{d}", exist_ok=True)
LEAD, TAIL = 0.10, 0.25
AFF = A.rstrip("/").endswith("/aff")
CUTS = {"08": [(6.92, 99)]} if AFF else {}                                    # p08: Wan adds an extra phrase at the end
snap = lambda x: round(x * FPS) / FPS
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())

def rms(x, fr): return np.sqrt(np.convolve(x ** 2, np.ones(fr) / fr, "same"))

PARTS = sys.argv[2].split(",") if len(sys.argv) > 2 else [f"{i:02d}" for i in range(1, 17)]   # optional: only these parts
for p in PARTS:
    a, _ = sf.read(f"{A}/vo/p{p}.wav", dtype="float32")
    cpath = f"{A}/ca48/p{p}.wav"
    if not os.path.exists(cpath):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{A}/wan/p{p}.mp4", "-vn", "-ac", "1", "-ar", str(SR), cpath], check=True)
    c, _ = sf.read(cpath, dtype="float32")
    vd = len(c) / SR
    tw = json.load(open(f"{A}/asr/p{p}.json"))
    cuts = CUTS.get(p, [])
    for c0, c1 in cuts: c[int(c0 * SR):int(min(c1, vd) * SR)] = 0       # never match inside a glitch
    ce = np.concatenate([[0], np.cumsum(c.astype(np.float64) ** 2)])
    # 1) word-level offsets: correlation of each word's audio in the clip; ASR alignment where Wan re-voiced the words
    cw = [x for x in json.load(open(f"{A}/casr/p{p}.json")) if not any(c0 <= x["s"] < c1 for c0, c1 in cuts)]
    sm = difflib.SequenceMatcher(None, [norm(x["w"]) for x in tw], [norm(x["w"]) for x in cw], autojunk=False)
    asr_off = {}
    for bl in sm.get_matching_blocks():
        for k in range(bl.size): asr_off[bl.a + k] = cw[bl.b + k]["s"] - tw[bl.a + k]["s"]
    seg_c = np.median(list(asr_off.values())) if asr_off else 0.0
    offs, how = [], []
    prev = None
    for k, x in enumerate(tw):
        m = (x["s"] + x["e"]) / 2; hw = max(.14, (x["e"] - x["s"]) / 2)
        s0, s1 = max(0.0, m - hw), min(len(a) / SR, m + hw)
        seg = a[int(s0 * SR):int(s1 * SR)]; w = len(seg)
        lo = 0.0 if prev is None else max(0.0, prev - (.03 if AFF else .5)); hi = 2.6 if prev is None else prev + 2.2
        k0 = int((s0 + lo) * SR); k1 = min(len(c) - w, int((s0 + hi) * SR)); o, cr = None, 0.0
        if k1 > k0 and (seg ** 2).mean() > 1e-6:
            xx = correlate(c[k0:k1 + w], seg, "valid", method="fft")
            e = ce[k0 + w:k1 + w + 1] - ce[k0:k1 + 1]
            n = xx / np.sqrt((seg.astype(np.float64) ** 2).sum() * e[:len(xx)] + 1e-9)
            j = int(n.argmax()); o, cr = (k0 + j) / SR - s0, float(n[j])
        if cr >= .7: offs.append(o); how.append("c")
        else:
            oa = asr_off.get(k)
            offs.append(oa if oa is not None else (prev if prev is not None else seg_c)); how.append("a")
        prev = (max(offs[-1], prev) if AFF else offs[-1]) if prev is not None else offs[-1]
    offs = np.array(offs)
    if AFF: offs = np.maximum.accumulate(offs)
    # snap ASR-based offsets to a neighbouring correlated offset when close (ASR is quantised to 80 ms)
    for k in range(len(offs)):
        if how[k] == "a":
            near = [offs[j] for j in range(max(0, k - 3), min(len(offs), k + 4)) if how[j] == "c"]
            if near:
                q = min(near, key=lambda v: abs(v - offs[k]))
                if abs(q - offs[k]) < .1: offs[k] = q
    if AFF: offs = np.maximum.accumulate(offs)
    # 2) pieces = runs of words with the same offset; cut in the quietest spot of the gap between words
    env = rms(a, int(.01 * SR))
    pieces, b0, k_run = [], 0.0, 0
    for k in range(1, len(tw) + 1):
        if k == len(tw) or abs(offs[k] - offs[k_run]) >= .09:            # gaps under 90 ms are not worth a cut
            if k == len(tw): b1 = len(a) / SR
            else:
                g0, g1 = int(tw[k - 1]["e"] * SR) - int(.06 * SR), int(tw[k]["s"] * SR)
                g0, g1 = max(g0, int(b0 * SR) + 1), max(g1, g0 + 2)
                b1 = (g0 + int(np.argmin(env[g0:g1]))) / SR
            pieces.append((b0, b1, float(np.median(offs[k_run:k])))); b0 = b1; k_run = k
    # an offset that goes BACK (Wan spoke faster than our voice): shorten the pause before that piece instead of overlapping
    for j in range(1, len(pieces)):
        b0, b1, o = pieces[j]; po = pieces[j - 1][2]
        if o < po:
            # the quiet stretch around the cut (voice energy below 4 % of its peak)
            i0 = i1 = int(b0 * SR); thr = env.max() * .04
            while i0 > int(pieces[j - 1][0] * SR) + 1 and env[i0 - 1] < thr: i0 -= 1
            while i1 < int(b1 * SR) - 1 and env[i1] < thr: i1 += 1
            q0, q1 = i0 / SR + .03, i1 / SR - .03                   # keep 30 ms of air on both sides
            d = min(po - o, max(0.0, q1 - q0))
            pieces[j - 1] = (pieces[j - 1][0], q0, po)
            pieces[j] = (q0 + d, b1, po - d)
    bounds = [q[0] for q in pieces] + [len(a) / SR]
    HOW = "".join(how)
    # 3) where Wan inserted SPEECH (a stutter / repeated start) instead of a pause, cut that stretch out of the clip
    cenv = rms(c, int(.02 * SR)); lvl = cenv.max()
    auto = []
    for (b0, b1, o1), (_, _, o2) in zip(pieces[:-1], pieces[1:]):
        if o2 - o1 < .30: continue                                  # shorter bits are not worth a jump cut
        r0, r1 = int((o1 + b1) * SR), int((o2 + b1) * SR)
        if (cenv[r0:r1] > lvl * .1).mean() > .2:
            auto.append((math.floor((o1 + b1) * FPS) / FPS, math.floor((o2 + b1) * FPS) / FPS))
    cuts = sorted(cuts + auto)
    # 4) clip segments -> part time
    f = lambda x: next(o for b0, b1, o in pieces if x < b1 or b1 == bounds[-1]) + x
    first = f(tw[0]["s"]); last = pieces[-1][2] + tw[-1]["e"]
    nz = np.where(rms(a, int(.02 * SR)) > env.max() * .02)[0]; last = min(last, pieces[-1][2] + nz[-1] / SR + .05) if len(nz) else last
    c_a = max(0.0, snap(first - LEAD)); c_b = min(vd - 2 / FPS, snap(last + TAIL))
    for c0, _ in cuts:
        if first < c0 < c_b and last <= c0 + .05: c_b = snap(c0)
    segs, x = [], c_a
    for c0, c1 in sorted(cuts):
        if c0 >= c_b: break
        if c0 > x: segs.append([x, snap(c0)])
        x = max(x, snap(c1))
    if x < c_b: segs.append([x, c_b])
    L = sum(b - a_ for a_, b in segs)
    def to_part(ct):
        acc = 0.0
        for s0, s1 in segs:
            if ct < s1 or [s0, s1] == segs[-1]: return acc + (ct - s0)
            acc += s1 - s0
        return acc
    # 5) assemble
    out = np.zeros(int(round(L * SR)) + SR, np.float32); fd = int(.005 * SR)
    for b0, b1, o in pieces:
        pc = a[int(b0 * SR):int(b1 * SR)].copy()
        if len(pc) > 2 * fd: pc[:fd] *= np.linspace(0, 1, fd); pc[-fd:] *= np.linspace(1, 0, fd)
        st = int(round(to_part(b0 + o) * SR))
        if st < 0: pc = pc[-st:]; st = 0
        out[st:st + len(pc)] += pc[:max(0, len(out) - st)]
    out = out[:int(round(L * SR))]
    fo = int(.03 * SR); out[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    sf.write(f"{A}/vo_w/p{p}.wav", out, SR)
    json.dump([dict(w=x["w"], s=round(to_part(f(x["s"])), 3), e=round(to_part(f(min(x["e"], bounds[-1] - 1e-3))), 3)) for x in tw], open(f"{A}/asr_w/p{p}.json", "w"))
    jumps = [round(to_part(c1), 3) for c0, c1 in auto if c_a < c1 < c_b]
    json.dump(dict(segs=segs, len=L, jumps=jumps), open(f"{A}/seg/p{p}.json", "w"))
    print(p, f"part {L:.2f}s  pieces " + " ".join(f"[{b0:.2f}-{b1:.2f}→+{o:.2f}]" for b0, b1, o in pieces) +
          f"  how {HOW}  auto-cuts {auto}  segs {[[round(s, 2) for s in q] for q in segs]}")

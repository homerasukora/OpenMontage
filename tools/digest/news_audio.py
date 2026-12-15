"""Procedural news-style music bed and SFX (no third-party music, no Content ID risk).
usage: news_audio.py bed out.wav seconds
       news_audio.py sfx outdir        -> whoosh.wav, hit.wav, sting.wav, tick.wav"""
import sys, os, numpy as np, soundfile as sf
SR = 48000
rng = np.random.default_rng(7)
def env(n, a, r):
    e = np.ones(n, np.float32); A = min(n, int(a * SR)); R = min(n, int(r * SR))
    if A: e[:A] = np.linspace(0, 1, A)
    if R: e[-R:] *= np.linspace(1, 0, R)
    return e
def lp(x, cut):
    a = np.exp(-2 * np.pi * cut / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y
def lp_fast(x, cut):                                   # one-pole low-pass via FFT-free recursion in chunks (scipy if present)
    try:
        from scipy.signal import lfilter
        a = np.exp(-2 * np.pi * cut / SR); return lfilter([1 - a], [1, -a], x).astype(np.float32)
    except Exception: return lp(x, cut)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def bed(seconds, bpm=104):
    n = int(seconds * SR); out = np.zeros(n + SR, np.float32); beat = 60 / bpm; t16 = beat / 4
    prog = [(50, [62, 65, 69]), (46, [62, 65, 70]), (48, [64, 67, 72]), (45, [61, 64, 69])]   # Dm  Bb  C  A
    bar = beat * 4; t = 0.0; k = 0
    while t < seconds:
        root, chord = prog[k % 4]
        # pad (soft saw stack, low-passed)
        L = int(bar * SR); tt = np.arange(L) / SR; pad = np.zeros(L, np.float32)
        for m in chord:
            for det in (-0.08, 0.08):
                f = hz(m) * 2 ** (det / 12); pad += ((tt * f) % 1 * 2 - 1).astype(np.float32)
        pad = lp_fast(pad, 1400) * env(L, .3, .3) * .035
        s = int(t * SR); out[s:s + L] += pad[:len(out) - s]
        # 16th-note pulse bass + arp ticks
        for j in range(16):
            ts = t + j * t16; s = int(ts * SR); l = int(t16 * .9 * SR); tt = np.arange(l) / SR
            f = hz(root - 12 if j % 4 else root - 12)
            b = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 9) * (0.16 if j % 4 == 0 else 0.09)
            out[s:s + l] += b.astype(np.float32)[:max(0, len(out) - s)]
            if j % 2 == 1:                                  # soft hat
                hl = int(.05 * SR); h = rng.standard_normal(hl).astype(np.float32); h = h - lp_fast(h, 6000)
                out[s:s + hl] += (h * np.exp(-np.arange(hl) / SR * 60) * .025)[:max(0, len(out) - s)]
            if j % 4 == 2:                                  # arp note
                m = chord[(j // 4) % 3] + 12; al = int(.12 * SR); tt = np.arange(al) / SR
                a_ = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 18) * .05
                out[s:s + al] += a_.astype(np.float32)[:max(0, len(out) - s)]
        for j in range(4):                                  # kick on beats
            s = int((t + j * beat) * SR); kl = int(.25 * SR); tt = np.arange(kl) / SR
            kk = np.sin(2 * np.pi * (45 + 80 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14) * .22
            out[s:s + kl] += kk.astype(np.float32)[:max(0, len(out) - s)]
        t += bar; k += 1
    out = out[:n]; fo = int(1.5 * SR); out[-fo:] *= np.linspace(1, 0, fo); out[:int(.5 * SR)] *= np.linspace(0, 1, int(.5 * SR))
    return out / max(1e-6, np.abs(out).max()) * .8

def whoosh(d=.55, up=True):
    n = int(d * SR); x = rng.standard_normal(n).astype(np.float32); y = np.zeros(n, np.float32)
    cuts = np.geomspace(300, 7000, 8) if up else np.geomspace(7000, 300, 8); seg = n // 8
    for i, c in enumerate(cuts):
        a, b = i * seg, (i + 1) * seg if i < 7 else n; y[a:b] = lp_fast(x[a:b], c)
    e = np.sin(np.linspace(0, np.pi, n)) ** 1.5; return (y * e / max(1e-6, np.abs(y).max()) * .5).astype(np.float32)
def hit():
    n = int(1.2 * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (38 + 60 * np.exp(-tt * 20)) * tt) * np.exp(-tt * 3.5)
    sh = rng.standard_normal(n).astype(np.float32); sh = (sh - lp_fast(sh, 4000)) * np.exp(-tt * 6) * .15
    bell = sum(np.sin(2 * np.pi * hz(m) * tt) for m in (74, 81, 86)) * np.exp(-tt * 3) * .08
    y = boom * .8 + sh + bell; return (y / np.abs(y).max() * .8).astype(np.float32)
def sting():
    r = whoosh(1.4, True) * np.linspace(.2, 1, int(1.4 * SR)); h = hit()
    y = np.zeros(int(1.4 * SR) + len(h), np.float32); y[:len(r)] += r; y[int(1.3 * SR):int(1.3 * SR) + len(h)] += h
    return (y / np.abs(y).max() * .85).astype(np.float32)
def tick():
    n = int(.08 * SR); tt = np.arange(n) / SR; return (np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt * 70) * .4).astype(np.float32)

if __name__ == "__main__":
    if sys.argv[1] == "bed": sf.write(sys.argv[2], bed(float(sys.argv[3])), SR)
    else:
        d = sys.argv[2]; os.makedirs(d, exist_ok=True)
        for name, y in (("whoosh", whoosh()), ("whoosh_down", whoosh(up=False)), ("hit", hit()), ("sting", sting()), ("tick", tick())): sf.write(f"{d}/{name}.wav", y, SR)

"""Звук ролика 1: голос (vo_raw.wav) + процедурная музыка (своя, без лицензий) + SFX по cue-листу (cues.json).
Всё синтезируется кодом. Музыка — спокойный пэд, «сердцебиение» (двойной удар, как пульс в логотипе), бас и хэты
по маркерам аранжировки. Выход: audio/mix.wav (48 кГц, стерео, −14 LUFS, TP −1.5).
  python3 audio/mix.py [--stems]
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy import signal

ROOT = os.path.dirname(os.path.abspath(__file__))
SR = 48000
rng = np.random.default_rng(7)
CUE = json.load(open(f'{ROOT}/cues.json'))
TOTAL = CUE['total']; N = int(TOTAL * SR)
BPM = 96; BEAT = 60 / BPM


def t_(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def hz(n): return 440.0 * 2 ** ((n - 69) / 12)


def add(buf, x, t, g=1.0):
    k = int(t * SR)
    if k >= len(buf): return
    if k < 0: x, k = x[-k:], 0
    n = min(len(x), len(buf) - k); buf[k:k + n] += g * x[:n]


def env(n, a, d, c=5.0):
    na = max(1, int(a * SR)); e = np.ones(n); e[:na] = np.linspace(0, 1, na)
    e[na:] = np.exp(-c * np.arange(n - na) / SR / max(d, 1e-3)); return e


# ── аранжировка: уровни слоёв по маркерам ───────────────────
LV = {  # pad, heart, bass, hats
    'intro': (0.9, 0.7, 0.0, 0.0), 'beat': (0.8, 0.8, 0.7, 0.5), 'soft': (0.9, 0.5, 0.5, 0.0),
    'lift': (1.0, 0.9, 0.8, 0.7), 'dark': (0.6, 0.4, 0.9, 0.0), 'question': (0.35, 0.0, 0.0, 0.0),
    'risk': (0.55, 0.0, 0.3, 0.0), 'outro': (1.0, 0.6, 0.6, 0.0),
}
marks = sorted(CUE['mus'], key=lambda m: m['t'])
def curve(k):
    pts = [(0, LV[marks[0]['name']][k])]
    for m in marks: pts += [(m['t'], pts[-1][1]), (m['t'] + 0.6, LV[m['name']][k])]
    pts.append((TOTAL, pts[-1][1]))
    ts = np.array([p[0] for p in pts]) * SR; vs = np.array([p[1] for p in pts])
    return np.interp(np.arange(N), ts, vs)
G = [curve(k) for k in range(4)]

# ── музыка ──────────────────────────────────────────────────
CH = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 69], [48, 55, 59, 64, 67], [55, 59, 62, 64, 69]]  # Am9 Fmaj7 Cmaj7 G6
BAR = 4 * BEAT
pad = np.zeros(N); bass = np.zeros(N); heart = np.zeros(N); hats = np.zeros(N)
nb = int(TOTAL / BAR) + 2
for b in range(nb):
    ch = CH[(b // 2) % 4]; t0 = b * BAR
    if b % 2 == 0:
        d = 2 * BAR + 0.6; tt = t_(d); x = np.zeros(len(tt))
        for n in ch:
            for det in (-0.08, 0.08):
                ph = rng.random() * 6.28; f = hz(n + det)
                x += signal.sawtooth(2 * np.pi * f * tt + ph) * 0.5
        e = np.minimum(1, tt / 1.2) * np.minimum(1, (d - tt) / 0.8)
        add(pad, lp(x, 1400) * e * 0.05, t0 - 0.3)
        tb = t_(2 * BAR); fb = hz(ch[0] - 24)
        add(bass, np.sin(2 * np.pi * fb * tb) * np.minimum(1, tb / 0.05) * np.exp(-tb * 0.3) * 0.35, t0)
    for q in range(4):
        tq = t0 + q * BEAT
        if q in (0, 2):     # «лаб-даб»
            for k, (dt, g) in enumerate(((0, 1.0), (0.17, 0.6))):
                d = 0.35; tt = t_(d); f = 55 * (1 + 1.6 * np.exp(-tt * 30))
                add(heart, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 14) * g * 0.55, tq + dt)
        for h in (0, 0.5):
            d = 0.06; add(hats, hp(noise(d), 7000) * np.exp(-t_(d) * 70) * (0.06 if h else 0.035), tq + h * BEAT)
music = pad * G[0] + heart * G[1] + bass * G[2] + hats * G[3]
fade_end = np.clip((TOTAL - np.arange(N) / SR) / 2.5, 0, 1)
music *= np.minimum(1, np.arange(N) / SR / 0.6) * fade_end

# ── SFX ─────────────────────────────────────────────────────
def sfx(name):
    if name == 'hit':
        tt = t_(0.6); f = 48 * (1 + 2 * np.exp(-tt * 25)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 7)
        return x * 0.8 + lp(noise(0.6), 2500) * np.exp(-tt * 30) * 0.15
    if name == 'whoosh':
        d = 0.7; tt = t_(d); e = np.sin(np.pi * tt / d) ** 2; x = noise(d)
        return bp(x, 400, 3500) * e * 0.22
    if name in ('tick', 'type'):
        d = 0.05; return bp(noise(d), 2500, 7000) * np.exp(-t_(d) * 120) * (0.35 if name == 'tick' else 0.2)
    if name == 'click':
        d = 0.08; tt = t_(d); return (bp(noise(d), 1500, 5000) * 0.4 + np.sin(2 * np.pi * 180 * tt) * 0.5) * np.exp(-tt * 60)
    if name in ('pop', 'card'):
        d = 0.25; tt = t_(d); f = 900 * np.exp(-tt * 12) + 300 if name == 'pop' else 500 * np.exp(-tt * 18) + 160
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.003, 0.12) * 0.3 + lp(noise(d), 3000) * np.exp(-tt * 40) * 0.08
    if name == 'flip':
        d = 0.18; tt = t_(d); return bp(noise(d), 1800, 6000) * np.sin(np.pi * tt / d) * 0.12 + np.sin(2 * np.pi * 2400 * tt) * np.exp(-tt * 40) * 0.05
    if name == 'coin':
        d = 0.9; tt = t_(d); x = sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((2630, 0.4), (3950, 0.25), (5870, 0.15)))
        return x * np.exp(-tt * 6) * 0.25 + bp(noise(d), 3000, 8000) * np.exp(-tt * 60) * 0.2
    if name == 'chime':
        d = 2.0; tt = t_(d); x = sum(np.sin(2 * np.pi * hz(n) * tt) * a for n, a in ((88, 0.5), (95, 0.3), (100, 0.2)))
        return x * env(len(tt), 0.005, 1.2, 4) * 0.18
    if name == 'pulse':
        d = 0.5; tt = t_(d); f = 60 * (1 + np.exp(-tt * 30)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 12)
        y = np.zeros(int(0.7 * SR)); y[:len(x)] += x; k = int(0.18 * SR); y[k:k + len(x)] += x * 0.6; return y * 0.6
    if name == 'riser':
        d = 1.4; tt = t_(d); x = bp(noise(d), 600, 4000) * (tt / d) ** 2; return x * 0.15
    if name == 'low':
        d = 1.6; tt = t_(d); f = 70 * np.exp(-tt * 0.6); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.02, 1.0, 3) * 0.45
    if name == 'marker':
        d = 0.35; tt = t_(d); return np.sin(2 * np.pi * 1320 * tt) * np.exp(-tt * 18) * 0.15 + np.sin(2 * np.pi * 880 * tt) * np.exp(-tt * 14) * 0.12
    if name == 'slide':
        d = 0.5; tt = t_(d); return bp(noise(d), 300, 2000) * np.sin(np.pi * tt / d) * 0.14
    if name == 'swell':
        d = 2.0; tt = t_(d); x = sum(np.sin(2 * np.pi * hz(n) * tt) for n in (57, 64, 69, 72)) * 0.06; return x * np.sin(np.pi * tt / d)
    if name == 'logo':
        d = 3.0; tt = t_(d); x = sum(np.sin(2 * np.pi * hz(n) * tt) * a for n, a in ((45, 0.5), (57, 0.35), (64, 0.25), (69, 0.2), (76, 0.12)))
        return x * env(len(tt), 0.01, 2.2, 3) * 0.3
    raise ValueError(name)

fx = np.zeros(N)
for c in CUE['cues']: add(fx, sfx(c['name']), c['t'], c['gain'])

# ── голос: HPF, мягкая компрессия; даккинг музыки под речь ───
vo, sr = sf.read(f'{ROOT}/vo_raw.wav'); assert sr == SR
vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
vo = hp(vo, 75)
envv = lp(np.abs(vo), 8)
gain = np.where(envv > 0.05, (np.maximum(envv, 0.05) / 0.05) ** -0.25, 1.0); vo = vo * gain
duck = 1 - 0.45 * np.clip(lp(np.abs(vo), 3) / 0.04, 0, 1)
mus_out = music * 0.21 * duck
L = vo + mus_out + fx * 0.6
Rr = vo + mus_out * 0.98 + fx * 0.56
st = np.stack([L, Rr], 1)
st /= max(1e-6, np.abs(st).max()) / 0.9
sf.write(f'{ROOT}/mix_pre.wav', st.astype(np.float32), SR, subtype='FLOAT')
if '--stems' in sys.argv:
    for nm, x in (('music', mus_out), ('sfx', fx), ('voice', vo)): sf.write(f'{ROOT}/stem_{nm}.wav', x.astype(np.float32), SR, subtype='FLOAT')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{ROOT}/mix_pre.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), f'{ROOT}/mix.wav'], check=True)
print('mix.wav готов,', round(TOTAL, 2), 'с')

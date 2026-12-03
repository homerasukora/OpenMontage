"""Звук ролика: голос (vo_raw.wav) + процедурная музыка по аранжировке (cues.json → mus) + SFX по cue-листу.
Всё синтезируется кодом, без сэмплов. Выход: audio/mix.wav (48 кГц, стерео, −14 LUFS, TP −1.5).

  python3 audio/mix.py            # полный микс
  python3 audio/mix.py --stems    # + отдельные стемы music/sfx/voice для проверки
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy import signal

ROOT = os.path.dirname(os.path.abspath(__file__))
SR = 48000
rng = np.random.default_rng(7)

CUE = json.load(open(f'{ROOT}/cues.json'))
TOTAL = CUE['total']
N = int(TOTAL * SR)
MUS = {m['name']: (m['t0'], m['t1']) for m in CUE['mus']}
SCN = {s['id']: s for s in json.load(open(f'{ROOT}/../timing.json'))['scenes']}
CUES = CUE['cues']
T_LOGO = next(c['t'] for c in CUES if c['name'] == 'logo')
T_BEAT0 = next(c['t'] for c in CUES if c['name'] == 'hit')          # первый удар хука = сильная доля


# ── утилиты ─────────────────────────────────────────────────
def hz(n): return 440.0 * 2 ** ((n - 69) / 12)
def t_(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))


def add(buf, x, t, g=1.0):
    k = int(t * SR)
    if k >= len(buf): return
    if k < 0: x, k = x[-k:], 0
    n = min(len(x), len(buf) - k)
    buf[k:k + n] += g * x[:n]


def env_ad(n, a, d, curve=4.0):
    """атака a сек линейно, затем экспоненциальный спад длиной d"""
    na = max(1, int(a * SR)); e = np.ones(n)
    e[:na] = np.linspace(0, 1, na)
    tt = np.arange(n - na) / SR
    e[na:] = np.exp(-curve * tt / max(d, 1e-3))
    return e


def auto(points, n=N):
    """автоматизация: [(t, v), ...] → кусочно-линейная кривая"""
    ts = np.array([p[0] for p in points]) * SR; vs = np.array([p[1] for p in points])
    return np.interp(np.arange(n), ts, vs).astype(np.float32)


def reverb_ir(d=2.2, damp=3000, seed=1):
    r = np.random.default_rng(seed)
    n = int(d * SR); tt = np.arange(n) / SR
    ir = r.standard_normal((2, n)) * np.exp(-6.9 * tt / d)
    ir = np.stack([lp(ir[0], damp), lp(ir[1], damp)])
    ir[:, :int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))


def reverb(x, ir):
    return np.stack([signal.fftconvolve(x, ir[0])[:len(x)], signal.fftconvolve(x, ir[1])[:len(x)]])


def win_env(t0, t1, fi=0.6, fo=0.6, lo=0.0, hi=1.0):
    return auto([(0, lo), (t0 - fi, lo), (t0, hi), (t1, hi), (t1 + fo, lo), (TOTAL + 1, lo)])


# ── музыка ──────────────────────────────────────────────────
BPM = 90.0
BEAT = 60 / BPM
BAR = 4 * BEAT
CH = [  # D минор: Dm9 – Bbmaj7 – Fmaj7 – Am7, бас — корень
    ([50, 53, 57, 60, 64], 38),
    ([46, 50, 53, 57, 62], 34),
    ([53, 57, 60, 64, 65], 41),
    ([45, 48, 52, 55, 60], 33),
]
CHORD_LEN = 2 * BAR
GRID0 = T_BEAT0 - np.ceil(T_BEAT0 / CHORD_LEN) * CHORD_LEN     # сетка, на которой удар хука — начало аккорда


def chord_at(t):
    return int(np.floor((t - GRID0) / CHORD_LEN)) % 4


def pad_voice(notes, d):
    tt = t_(d); y = np.zeros_like(tt)
    for n in notes:
        for det in (-0.07, 0.07):
            f = hz(n + det)
            ph = rng.uniform(0, 2 * np.pi)
            for h in range(1, 9):           # мягкая пила
                y += np.sin(2 * np.pi * f * h * tt + ph * h) / h ** 1.15
    return y / (len(notes) * 6)


def build_pad():
    """пэд: аккорды по сетке, кроссфейд; две версии фильтра (тёмная/светлая) для автоматизации яркости"""
    dark = np.zeros(N); bright = np.zeros(N)
    cache = {}
    t = GRID0
    xf = 0.6
    while t < TOTAL:
        i = chord_at(t + 0.01)
        if i not in cache:
            v = pad_voice(CH[i][0], CHORD_LEN + 2 * xf)
            cache[i] = (lp(v, 520, 2), lp(v, 2600, 2))
        n = len(cache[i][0]); e = np.ones(n); k = int(xf * SR)
        e[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2; e[-k:] = e[:k][::-1]
        add(dark, cache[i][0] * e, t - xf); add(bright, cache[i][1] * e, t - xf)
        t += CHORD_LEN
    return dark, bright


def kick():
    tt = t_(0.45); f = 44 + 80 * np.exp(-tt * 28)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 7)
    return np.tanh(1.6 * y) * 0.9 + lp(noise(0.45), 3000) * np.exp(-tt * 90) * 0.15


def hat(op=False):
    d = 0.18 if op else 0.04
    return hp(noise(d), 7000, 2) * np.exp(-t_(d) * (18 if op else 110)) * 0.35


def bass_note(n, d):
    tt = t_(d); f = hz(n)
    y = np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)
    return np.tanh(1.3 * y) * env_ad(len(tt), 0.008, d * 1.2, 3.0)


def pluck(n, d=1.8):
    tt = t_(d); f = hz(n)
    y = sum(np.sin(2 * np.pi * f * h * tt) * np.exp(-tt * (2.2 + h * 1.3)) / h for h in range(1, 6))
    return y * env_ad(len(tt), 0.004, d, 2.5) * 0.5


def build_music():
    dark, bright = build_pad()
    beat_on = auto([(0, 0), (T_BEAT0 - 0.05, 0), (T_BEAT0, 1), (T_LOGO, 1), (T_LOGO + 0.3, 0), (TOTAL + 1, 0)])
    # сцены, где бит убираем
    qa, qb = MUS['question']; da, db = MUS['dark']; aa, ab = MUS['alone']; ca, cb = MUS['clock']
    hole = np.maximum.reduce([win_env(qa, qb, 0.5, 0.4), win_env(da, db, 0.8, 1.2), win_env(aa, ab, 0.6, 0.2)])
    beat_on *= 1 - hole
    # пэд
    lvl = auto([(0, 0.0), (0.2, 0.55), (T_BEAT0, 0.85), (TOTAL - 3.5, 0.85), (TOTAL, 0)])
    lvl *= 1 - 0.85 * win_env(qa, qb, 0.5, 0.6)             # почти тишина на вопросе
    lvl *= 1 - 0.55 * win_env(aa, ab, 0.6, 0.6)             # «в одиночку»: разреженно
    br = auto([(0, 0.25), (T_BEAT0, 0.45), (SCN['market']['start'], 0.5), (TOTAL + 1, 0.5)])
    br = np.minimum(br, 1 - 0.95 * win_env(da, db, 1.0, 1.5))
    br = np.maximum(br, 0.85 * win_env(ab, T_LOGO + 1.5, 1.5, 2.0))   # подъём финала
    # сайдчейн от кика
    sc = np.ones(N); kicks, hats, basses = [], [], []
    t = GRID0; bi = 0
    while t < TOTAL:
        if t > 0:
            kicks.append(t)
            if bi % 8 == 6: kicks.append(t + BEAT * 0.75)
            hats.append((t + BEAT / 2, False)); hats.append((t + BEAT / 4 * 3, bi % 8 == 7))
            if bi % 2 == 0: hats.append((t + BEAT / 4, False))
            basses.append(t)
        t += BEAT; bi += 1
    kk = kick(); drum = np.zeros(N); bass = np.zeros(N)
    duck = (1 - 0.55 * np.exp(-t_(BEAT) * 9))
    for t in kicks:
        if t < 0: continue
        g = beat_on[min(int(t * SR), N - 1)]
        if g < 0.01: continue
        add(drum, kk, t, 0.9 * g)
        k = int(t * SR); n = min(len(duck), N - k)
        if n > 0: sc[k:k + n] = np.minimum(sc[k:k + n], 1 - (1 - duck[:n]) * g)
    for t, op in hats:
        g = beat_on[min(int(max(t, 0) * SR), N - 1)]
        if g > 0.01: add(drum, hat(op), t, g * (0.7 if op else 0.5))
    dk = win_env(da, db); bass_on = np.maximum(beat_on, 0.7 * win_env(da, db, 0.8, 1.2))
    for t in basses:
        g = bass_on[min(int(max(t, 0) * SR), N - 1)]
        if g < 0.01: continue
        root = CH[chord_at(t + 0.01)][1]
        add(bass, bass_note(root, BEAT * 0.9), t + BEAT / 2, 0.55 * g)    # офф-бит бас
        if dk[min(int(t * SR), N - 1)] > 0.5: add(bass, bass_note(root, BEAT * 3), t, 0.4 * g)
    # часы: тик-так
    clock = np.zeros(N); t = ca; i = 0
    while t < cb:
        tt = t_(0.03); f = 2600 if i % 2 == 0 else 1900
        add(clock, np.sin(2 * np.pi * f * tt) * np.exp(-tt * 260) + hp(noise(0.03), 4000) * np.exp(-tt * 300) * 0.4, t, 0.35 * min(1, (t - ca) / 0.8, (cb - t) / 0.8))
        t += BEAT / 2; i += 1
    # одиночные ноты «в одиночку» и арпеджио финала
    pl = np.zeros(N)
    t = aa
    seq = [74, 69, 72, 65, 69, 62]
    j = 0
    while t < ab:
        add(pl, pluck(seq[j % len(seq)], 2.4), t, 0.5); t += BEAT * 1.5; j += 1
    t = ab
    while t < T_LOGO:
        ch = CH[chord_at(t + 0.01)][0]
        add(pl, pluck(ch[j % len(ch)] + 12, 1.2), t, 0.18 * min(1, (t - ab) / 4)); t += BEAT / 2; j += 1
    # финальный аккорд под логотип
    fin = pad_voice([50, 57, 62, 64, 69], TOTAL - T_LOGO + 0.5)
    fin = lp(fin, 3200) * env_ad(len(fin), 0.02, TOTAL - T_LOGO, 2.2) * 1.4
    fin_end = np.zeros(N); add(fin_end, fin, T_LOGO)
    pad = (dark * (1 - br) + bright * br) * lvl * (0.55 + 0.45 * sc)
    lvl_after = auto([(0, 1), (T_LOGO - 0.4, 1), (T_LOGO + 0.2, 0.0), (TOTAL + 1, 0)])
    pad *= lvl_after
    mus = pad * 0.9 + drum * 0.5 + lp(bass, 400) * 0.6 * (0.6 + 0.4 * sc) + clock + pl + fin_end * 1.6
    # стерео: пэд/пэд-хвост широко, бит/бас по центру
    L = mus + 0.12 * np.roll(pad, int(0.011 * SR)); R = mus + 0.12 * np.roll(pad, int(0.017 * SR))
    st = np.stack([L, R])
    st += 0.18 * reverb(pl + clock * 0.5 + pad * 0.3, reverb_ir(2.8, 2500, 3))
    return st


# ── SFX ─────────────────────────────────────────────────────
def s_tick():
    tt = t_(0.05); return np.sin(2 * np.pi * 3200 * tt) * np.exp(-tt * 180) * 0.5 + hp(noise(0.05), 5000) * np.exp(-tt * 250) * 0.3
def s_pop():
    tt = t_(0.12); f = 900 * np.exp(-tt * 18) + 280
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 30) * 0.6
def s_riser(d=1.6):
    tt = t_(d); u = tt / d
    nz = noise(d); y = np.zeros_like(tt)
    for a in range(8):                          # полосовой шум, полоса растёт
        k0, k1 = int(a / 8 * len(tt)), int((a + 1) / 8 * len(tt))
        f = 300 * 2 ** (a * 0.6)
        y[k0:k1] = bp(nz, f, min(f * 2.5, 20000))[k0:k1]
    sw = np.sin(2 * np.pi * np.cumsum(120 + 500 * u ** 2) / SR) * 0.25
    return (y * 0.5 + sw) * u ** 2.2 * 0.8
def s_hit():
    tt = t_(2.2); f = 40 + 90 * np.exp(-tt * 20)
    b = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-tt * 2.6)
    return b * 0.9 + lp(noise(2.2), 2500) * np.exp(-tt * 9) * 0.5
def s_marker():
    d = 0.4; tt = t_(d); nz = bp(noise(d), 1800, 5200)
    am = 0.6 + 0.4 * np.sin(2 * np.pi * 22 * tt + 3 * np.sin(2 * np.pi * 3 * tt))
    return nz * am * np.sin(np.pi * tt / d) ** 0.6 * 0.25
def s_stamp():
    tt = t_(0.35); b = np.sin(2 * np.pi * np.cumsum(60 + 100 * np.exp(-tt * 40)) / SR) * np.exp(-tt * 14)
    return b + lp(noise(0.35), 4000) * np.exp(-tt * 60) * 0.7
def s_whoosh(d=0.8):
    tt = t_(d); u = tt / d; nz = noise(d); y = np.zeros_like(tt); seg = 16
    for a in range(seg):
        k0, k1 = int(a / seg * len(tt)), int((a + 1) / seg * len(tt))
        c = 350 + 1600 * np.sin(np.pi * (a + 0.5) / seg) ** 2
        y[k0:k1] = bp(nz, c * 0.6, c * 1.6)[k0:k1]
    return y * np.sin(np.pi * u) ** 1.6 * 0.35
def s_pin():
    tt = t_(0.5); return sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) * a for f, k, a in [(2100, 10, 0.3), (3340, 14, 0.2), (5230, 20, 0.12)]) + lp(noise(0.5), 3000) * np.exp(-tt * 120) * 0.2
def s_paper():
    d = 0.45; tt = t_(d); nz = hp(noise(d), 1500)
    crk = (rng.random(len(tt)) < 0.004).astype(float); crk = lp(crk, 6000) * 30
    return (nz * 0.15 + hp(crk, 1500) * 0.2) * np.sin(np.pi * tt / d) ** 0.8
def s_coin():
    tt = t_(1.4); y = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) * a for f, k, a in [(1580, 3, 0.25), (2410, 4, 0.2), (4020, 6, 0.12), (6150, 9, 0.06)])
    return y * (1 + 0.3 * np.sin(2 * np.pi * 14 * tt * np.exp(-tt)))
def s_scatter():
    y = np.zeros(int(0.9 * SR))
    for _ in range(26): add(y, s_tick() * rng.uniform(0.2, 0.6), rng.uniform(0, 0.8))
    return y
def s_slide(): return s_whoosh(0.55) * 0.7
def s_card():
    a, b = s_paper() * 0.8, s_stamp() * 0.25; y = np.zeros(max(len(a), len(b))); y[:len(a)] += a; y[:len(b)] += b; return y
def s_swell():
    d = 2.2; v = lp(pad_voice([62, 69, 74, 76], d), 2200); u = t_(d) / d
    return v * u ** 2 * np.minimum(1, (1 - u) * 12) * 1.4
def s_chime():
    tt = t_(2.5); return sum(np.sin(2 * np.pi * hz(n) * tt) * np.exp(-tt * k) * a for n, k, a in [(86, 1.8, 0.22), (93, 2.4, 0.14), (98, 3.0, 0.08)])
def s_strike():
    d = 0.28; tt = t_(d); return bp(noise(d), 1200, 6000) * np.sin(np.pi * tt / d) ** 0.5 * 0.35
def s_low():
    tt = t_(3.0); return np.sin(2 * np.pi * 41 * tt) * env_ad(len(tt), 0.05, 3.0, 2.5) * 0.9 + lp(noise(3.0), 150) * env_ad(len(tt), 0.05, 1.5) * 0.6
def s_flow():
    y = np.zeros(int(2.6 * SR))
    for i in range(40):
        tt = t_(0.5); f = hz(rng.choice([74, 77, 81, 86, 89]))
        add(y, np.sin(2 * np.pi * f * tt) * np.exp(-tt * 9) * 0.08, i * 0.055)
    return y
def s_logo():
    tt = t_(4.0)
    bell = sum(np.sin(2 * np.pi * hz(n) * tt) * np.exp(-tt * k) * a for n, k, a in [(74, 0.9, 0.25), (81, 1.2, 0.18), (86, 1.6, 0.12), (93, 2.2, 0.06)])
    h = s_hit(); return bell + np.pad(h, (0, len(tt) - len(h))) * 0.5
def s_flip(): return s_whoosh(0.3) * 0.8


SFX = {k[2:]: v for k, v in globals().items() if k.startswith('s_')}
GAIN = {'tick': 0.35, 'pop': 0.45, 'riser': 0.6, 'hit': 0.7, 'marker': 0.5, 'stamp': 0.8, 'whoosh': 0.55, 'pin': 0.4, 'paper': 0.6,
        'coin': 0.5, 'scatter': 0.45, 'slide': 0.5, 'card': 0.5, 'swell': 0.4, 'chime': 0.45, 'strike': 0.6, 'low': 0.7, 'flow': 0.6, 'logo': 0.8, 'flip': 0.5}


def build_sfx():
    L = np.zeros(N); R = np.zeros(N)
    for c in CUES:
        x = SFX[c['name']]() * GAIN[c['name']] * c.get('gain', 1)
        pan = rng.uniform(-0.25, 0.25)
        add(L, x, c['t'], np.sqrt(0.5 - pan / 2) * 1.414); add(R, x, c['t'], np.sqrt(0.5 + pan / 2) * 1.414)
    st = np.stack([L, R])
    return st + 0.22 * reverb((L + R) / 2, reverb_ir(1.8, 4000, 5))


# ── голос ───────────────────────────────────────────────────
def build_voice():
    v, sr = sf.read(f'{ROOT}/vo_raw.wav', dtype='float64'); assert sr == SR
    v = np.pad(v, (0, max(0, N - len(v))))[:N]
    v = hp(v, 75, 2)
    v = v + 0.18 * bp(v, 2500, 6000)                       # присутствие
    v = v - 0.12 * bp(v, 250, 450)                         # убрать «бубнение»
    # мягкий компрессор по огибающей
    e = np.sqrt(lp(v ** 2, 12) + 1e-9); thr = 0.08
    g = np.where(e > thr, (thr / e) ** (1 - 1 / 2.5), 1.0)
    v = v * lp(g, 20) * 1.6
    env = lp(np.abs(v), 4)                                 # огибающая для дакинга
    st = np.stack([v, v]) + 0.06 * reverb(v, reverb_ir(1.2, 5000, 9))
    return st, env


def lufs_norm(x, out):
    tmp = f'{ROOT}/_premix.wav'; sf.write(tmp, x.T.astype(np.float32), SR, subtype='FLOAT')
    a = subprocess.run(['ffmpeg', '-v', 'info', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(a[a.rindex('{'):a.rindex('}') + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', af, '-ar', str(SR), '-c:a', 'pcm_s16le', out], check=True)
    os.remove(tmp)


def main():
    voice, venv = build_voice(); print('voice ok')
    music = build_music(); print('music ok')
    sfx = build_sfx(); print('sfx ok')
    vn = venv / (np.percentile(venv[venv > 1e-4], 95) + 1e-9)
    duck = 1 - 0.4 * np.clip(lp(vn, 3), 0, 1)               # музыка уступает голосу
    music = music / (np.abs(music).max() + 1e-9) * 0.17 * duck
    sfx = sfx / (np.abs(sfx).max() + 1e-9) * 0.5
    voice = voice / (np.abs(voice).max() + 1e-9) * 0.9
    mix = voice + music + sfx
    fade = np.ones(N); k = int(1.5 * SR); fade[-k:] = np.linspace(1, 0, k) ** 2
    mix *= fade
    mix = np.tanh(mix / 1.1) * 1.1                          # мягкий лимит
    lufs_norm(mix, f'{ROOT}/mix.wav')
    if '--stems' in sys.argv:
        for n, x in (('music', music), ('sfx', sfx), ('voice', voice)):
            sf.write(f'{ROOT}/stem_{n}.wav', x.T.astype(np.float32), SR, subtype='FLOAT')
    print('→ audio/mix.wav')


if __name__ == '__main__':
    main()

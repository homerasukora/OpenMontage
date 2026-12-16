"""Ganesha Pay News #1 — 9:16 reel "Rupee vs dollar" for Instagram (CTA: Telegram channel, link in bio).
Siya hook (Wan 3.0, native 9:16) → 3D coin stacks → AD at ~10 s (video freezes, vertical talking banner) → "In May…"
→ three causes (3D) → Siya "simple version" with the $100 example → Siya CTA. Word captions, music bed.
usage: reel_rupee.py video OUT.mp4 [--range f0,f1] | preview OUTDIR t1,... | audio OUT.wav | info"""
import sys, os, math, json, subprocess, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import news_render_v2 as nr
from PIL import Image, ImageDraw

SP = "/tmp/claude-0/s/164325057938/scratchpad"; RD_ = f"{SP}/reel"; DG = nr.DG
W, H, FPS = 1080, 1920, 30
GOLD, WHITE, CHAMP, ONYX = nr.GOLD, nr.WHITE, nr.CHAMP, nr.ONYX
XB, SB, BD = nr.XB, nr.SB, nr.BD
AD = f"{SP}/banners/out/ganesha_talk_34_full.mp4"; AD_DUR = nr.adur(AD); POP = .4
RVO = f"{RD_}/reel_vo.wav"; VO = nr.VO
WD = json.load(open(f"{DG}/work/words.json"))
ELW = [("The", 0, .16), ("dollar", .2, .48), ("just", .64, .72), ("got", .8, .96), ("cheaper.", 1.04, 1.84), ("Here's", 1.92, 2.08), ("what", 2.16, 2.24),
       ("it", 2.28, 2.32), ("means", 2.4, 2.56), ("for", 2.64, 2.8), ("you.", 2.92, 3.6), ("Want", 3.68, 3.84), ("more", 3.92, 4.0), ("news", 4.08, 4.24),
       ("like", 4.32, 4.48), ("this?", 4.64, 5.12), ("Join", 5.24, 5.36), ("our", 5.44, 5.52), ("Telegram", 5.72, 5.92), ("channel.", 6.0, 6.64),
       ("The", 6.68, 6.72), ("link", 6.8, 7.04), ("is", 7.2, 7.28), ("in", 7.36, 7.44), ("my", 7.52, 7.6), ("bio!", 7.8, 8.32)]
# segments: kind, duration, audio (src, a, b), picture params
SEG = []; t = 0.0
def add(kind, dur, **kw):
    global t; SEG.append(dict(kind=kind, t0=t, t1=t + dur, **kw)); t += dur
add("siya", 3.6, clip=f"{RD_}/hook.mp4", lag=-.038, aud=(RVO, 0.0, 3.5), words=("el", 0.0, 3.5))
add("seq", 50.50 - 44.54, seq="coins_v", u0=0.0, aud=(VO, 44.54, 50.50), words=("vo", 44.54, 50.50))
add("ad", AD_DUR + 2 * POP)
add("seq", 53.66 - 50.60, seq="coins_v", u0=50.60 - 44.54, aud=(VO, 50.60, 53.66), words=("vo", 50.60, 53.66))
add("behind", 59.66 - 53.79, aud=(VO, 53.79, 59.66), words=("vo", 53.79, 59.66))
add("split", 71.10 - 59.66, aud=(VO, 59.66, 71.10), words=("vo", 59.66, 71.10))
add("siya", 4.69 + .45, clip=f"{RD_}/cta.mp4", lag=.056, aud=(RVO, 3.55, 8.24), words=("el", 3.55, 8.24), cta=True)
TOTAL = t; NF = int(round(TOTAL * FPS))
AD_T0 = next(s["t0"] for s in SEG if s["kind"] == "ad")

# ---------- captions ----------
def seg_words(s):
    kind, a, b = s["words"]; out = []
    if kind == "el":
        for w, ws, we in ELW:
            if a - .01 <= ws < b: out.append((w, s["t0"] + ws - a, s["t0"] + we - a))
    else:
        for w, ws, we in WD:
            if a - .05 <= ws < b - .05: out.append((w.strip(), s["t0"] + max(0, ws - a), s["t0"] + we - a))
    return out
WORDS = [w for s in SEG if "words" in s for w in seg_words(s)]
FIXW = {"1": "one", "%": "%", "Sia": "Siya"}
CHUNKS = []; cur = []
for w in WORDS:
    cur.append(w)
    if len(cur) >= 4 or w[0][-1:] in ".?!," and len(cur) >= 2: CHUNKS.append(cur); cur = []
if cur: CHUNKS.append(cur)
def cap_img(ci, active):
    words = [w[0] for w in CHUNKS[ci]]; f = nr.font(XB, 64); S = nr.S
    sp = nr.tl(f, " "); ws = [nr.tl(f, x) for x in words]; tw = sum(ws) + sp * (len(words) - 1); pad = 30; hh = 104
    im, d = nr.canvas(int(tw + 2 * pad), hh); d.rounded_rectangle([0, 0, int(tw + 2 * pad) * S - 1, hh * S - 1], radius=24 * S, fill=ONYX + (205,))
    x = pad
    for k, (wd, wl) in enumerate(zip(words, ws)):
        d.text((x * S, hh / 2 * S), wd, font=f, fill=(GOLD if k == active else WHITE), anchor="lm"); x += wl + sp
    return nr.arr(nr.down(im))
def captions(f, t, y):
    for ci, ch in enumerate(CHUNKS):
        if ch[0][1] - .05 <= t < (CHUNKS[ci + 1][0][1] - .05 if ci + 1 < len(CHUNKS) else ch[-1][2] + .4) and t < ch[-1][2] + .4:
            act = max([k for k, w in enumerate(ch) if t >= w[1] - .02] or [0])
            el = nr.cached(("cap", ci, act), lambda: cap_img(ci, act)); nr.over(f, el, (W - el.shape[1]) / 2, y); return

# ---------- picture ----------
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
_r = np.sqrt(((xx - W * .5) / (W * .8)) ** 2 + ((yy - H * .45) / (H * .75)) ** 2)
VIG = (1 - .35 * np.clip(_r - .45, 0, 1) ** 1.4)[..., None].astype(np.float32)
GL = np.clip(1 - _r, 0, 1) ** 1.6
BGV = np.array(ONYX, np.float32) + GL[..., None] * (np.array(nr.EMERALD, np.float32) * 1.6 - np.array(ONYX, np.float32))
def bug():
    return nr.cached("vbug", lambda: nr.BUG)
def seq_v(name, u): return nr.seq_frame(name, round(u * FPS))[..., :3]
def r_siya(s, t):
    u = t - s["t0"]; f = nr.reader(s["clip"], W, H, True).get(round((u + s["lag"]) * FPS)).astype(np.float32) * VIG
    if not s.get("cta"):
        nr.put(f, t, "hook_t", lambda: nr.pill("RUPEE vs DOLLAR", 34, h=68, padx=30), W / 2, 250, s["t0"] + .2, s["t1"] - .2, anim="scale", anchor="c")
    else:
        c0 = s["t0"] + (5.24 - 3.55)
        nr.put(f, t, "tg_v", lambda: tg_card_v(), W / 2, 1300, c0, 1e9, anim="scale", anchor="c")
        nr.put(f, t, "bio", lambda: nr.pill("LINK IN BIO", 48, h=96, padx=44, arrow=True), W / 2, 1500, s["t0"] + (6.8 - 3.55), 1e9, anim="scale", anchor="c")
    return f
def tg_card_v():
    im, d = nr.canvas(820, 150); S = nr.S; d.rounded_rectangle([0, 0, 820 * S - 1, 150 * S - 1], radius=28 * S, fill=ONYX + (225,), outline=GOLD + (255,), width=2 * S)
    p = 80 * S; x0, y0 = 40 * S, 35 * S; lw = 7 * S
    d.polygon([(x0 + p * .1, y0 + p * .48), (x0 + p * .9, y0 + p * .16), (x0 + p * .68, y0 + p * .86), (x0 + p * .46, y0 + p * .62)], outline=GOLD, width=lw); d.line([(x0 + p * .46, y0 + p * .62), (x0 + p * .9, y0 + p * .16)], fill=GOLD, width=lw)
    d.text((150 * S, 75 * S), "Join our Telegram channel", font=nr.font(XB, 50), fill=WHITE, anchor="lm"); return nr.arr(nr.down(im))
def r_seq(s, t): return seq_v(s["seq"], s["u0"] + t - s["t0"]) * 1.0
def r_behind(s, t):
    u = t - s["t0"]; f = nr.reader(nr.vid("936cd6df"), W, H, True).get(round((2.0 + u) * FPS)).astype(np.float32)
    f = cv2.GaussianBlur(f, (0, 0), 7) * .4 + BGV * .3; f *= VIG
    o = nr.seq_frame("behind_v", round(u * FPS)); a = o[..., 3:] / 255; f = f * (1 - a) + o[..., :3] * a
    return f
def r_split(s, t):
    u = t - s["t0"]; fr = nr.reader(f"{DG}/cam/seg7.mp4").get(round((u + .046) * FPS)).astype(np.float32)
    top = fr[:, 375:1455] * nr.VIG[:, 420:1500] + nr.EMGLOW[:, 420:1500]
    f = BGV.copy(); f[:1080] = top; f[1060:1080] = f[1060:1080] * np.linspace(1, .4, 20, dtype=np.float32)[:, None, None]
    tv = nr.tv_content("s7", u); tv = cv2.resize(tv, (960, 840), interpolation=cv2.INTER_LINEAR)
    m = nr.cached("tvmask", lambda: tv_mask())
    y0 = 1070; f[y0:y0 + 840, 60:1020] = f[y0:y0 + 840, 60:1020] * (1 - m) + tv * m
    g = nr.GOLD; f[y0:y0 + 3, 60:1020] = np.array(g, np.float32)
    return f
def tv_mask():
    mm = Image.new("L", (1920, 1680), 0); ImageDraw.Draw(mm).rounded_rectangle([0, 0, 1919, 1679], radius=56, fill=255)
    return np.asarray(mm.resize((960, 840), Image.LANCZOS), np.float32)[..., None] / 255
FROZEN = {}
def r_ad(s, t):
    if "f" not in FROZEN:
        prev = SEG[SEG.index(s) - 1]; fr = render_raw(prev, prev["t1"] - 1 / FPS)
        FROZEN["f"] = cv2.GaussianBlur(fr, (0, 0), 16) * .38 + BGV * .25
    f = FROZEN["f"].copy(); u = t - s["t0"]; d = s["t1"] - s["t0"]
    vi = round(min(max(0, u - POP), d - 2 * POP) * FPS); raw = nr.reader(AD, 1080, 1440, False).get(vi).astype(np.float32)
    cw, ch = 980, int(980 * 1440 / 1080)
    sc = nr.eback(u / POP) if u < POP else (1 - nr.ease((u - (d - POP)) / POP) if u > d - POP else 1.0)
    if sc > .01:
        card = nr.card_of(raw, cw, ch); cs = cv2.resize(card, (max(2, int(cw * sc)), max(2, int(ch * sc))), interpolation=cv2.INTER_AREA)
        nr.over(f, cs, (W - cs.shape[1]) / 2, (H - cs.shape[0]) / 2 - 40, min(1, sc * 1.5))
    return f
R = dict(siya=r_siya, seq=r_seq, behind=r_behind, split=r_split, ad=r_ad)
def render_raw(s, t): return R[s["kind"]](s, t)
def render(t):
    k = next((i for i, x in enumerate(SEG) if x["t0"] <= t < x["t1"]), len(SEG) - 1); s = SEG[k]; f = render_raw(s, t)
    if s["kind"] != "ad":
        if s["kind"] not in ("seq", "behind"): nr.over(f, bug(), (W - bug().shape[1]) / 2, 120)
        captions(f, t, 1010 if s["kind"] == "split" else 1470 if s["kind"] == "seq" else 140 if s["kind"] == "behind" else 1150)
    for c in [x["t0"] for x in SEG[1:]]:
        if abs(t - c) < .18 and "ad" not in (s["kind"],): f *= 1 + .35 * math.exp(-((t - c) / .05) ** 2)
    return np.clip(f, 0, 255).astype(np.uint8)

def build_audio(out):
    import soundfile as sf
    SR = 48000; n = int(TOTAL * SR) + SR; vo = np.zeros(n, np.float32)
    def load(f, ch=1): return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    cache = {}
    for s in SEG:
        if "aud" in s:
            src, a, b = s["aud"]; x = cache.setdefault(src, load(src)); seg = x[int(a * SR):int(b * SR)].copy(); m = int(.008 * SR); seg[:m] *= np.linspace(0, 1, m); seg[-m:] *= np.linspace(1, 0, m)
            A = int(s["t0"] * SR); vo[A:A + len(seg)] += seg
    vo /= np.abs(vo).max() / .7
    adx = load(AD); lv = nr.loud(vo[vo != 0][:SR * 20], SR); g = 10 ** ((lv - nr.loud(adx, SR)) / 20); A = int((AD_T0 + POP) * SR); vo[A:A + len(adx)] += adx * g
    # music only under the main content (paused during the ad), tail ends with the reel
    content = TOTAL - (AD_DUR + 2 * POP); off = max(0, 37.2 - (content - .3))
    mus = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{off:.3f}", "-i", f"{SP}/teaser/music.wav", "-af", "dynaudnorm=f=400:g=21:p=.9", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    m = np.zeros(n, np.float32); A0 = int(AD_T0 * SR); A1 = int((AD_T0 + AD_DUR + 2 * POP) * SR)
    m[:A0] = mus[:A0]; rest = mus[A0:]; m[A1:A1 + len(rest)] = rest[:n - A1]
    f_ = int(.15 * SR); m[A0 - f_:A0] *= np.linspace(1, 0, f_); m[A1:A1 + f_] *= np.linspace(0, 1, f_)
    win = int(.05 * SR); env = np.sqrt(np.convolve(vo ** 2, np.ones(win) / win, "same")); env = np.convolve(env, np.ones(int(.25 * SR)) / int(.25 * SR), "same")
    mix = vo + m * .28 * (1 - .62 * np.clip(env / .05, 0, 1))
    sfx = {k: sf.read(f"{DG}/work/sfx/{k}.wav", dtype="float32")[0] for k in ("whoosh", "whoosh_down")}
    for c in [x["t0"] for x in SEG[1:]]:
        x = sfx["whoosh"]; A = int((c - .3) * SR); mix[A:A + len(x)] += x * .2
    mix = mix[:int(TOTAL * SR)]; tl = int(.4 * SR); mix[-tl:] *= np.linspace(1, 0, tl)
    pk = np.abs(mix).max(); sf.write(out, mix / max(1.0, pk / .89), SR, subtype="FLOAT"); print("peak", pk, "music offset", round(off, 2))

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "info":
        for s in SEG: print(s["kind"], round(s["t0"], 2), round(s["t1"], 2))
        print("TOTAL", round(TOTAL, 2), "AD at", round(AD_T0, 2), "chunks", len(CHUNKS)); sys.exit()
    if cmd == "audio": build_audio(sys.argv[2]); sys.exit()
    nr.init_static()
    if cmd == "preview":
        od = sys.argv[2]; os.makedirs(od, exist_ok=True)
        for x in sys.argv[3].split(","): Image.fromarray(render(float(x))).save(f"{od}/p_{float(x):06.2f}.jpg", quality=88)
        sys.exit()
    out = sys.argv[2]; f0, f1 = 0, NF
    if "--range" in sys.argv: f0, f1 = [int(v) for v in sys.argv[sys.argv.index("--range") + 1].split(",")]
    enc = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-g", "60", out], stdin=subprocess.PIPE)
    for i in range(f0, f1): enc.stdin.write(render(i / FPS).tobytes())
    enc.stdin.close(); enc.wait()

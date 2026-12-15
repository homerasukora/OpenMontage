"""Ganesha Pay News #1 (16.12.2026) v2 — news montage without numbered "stories", no music.
Three news items, two ad breaks (main video freezes while a banner plays), three.js 3D graphics (PNG/JPG sequences),
studio TV inserts on camera A, CTA ticker at the bottom, headline straps, logo bug only.
usage: news_render_v2.py video OUT.mp4 [--range f0,f1] | preview OUTDIR t1,t2,... | audio OUT.wav | info"""
import sys, os, json, math, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SP = "/tmp/claude-0/s/164325057938/scratchpad"
DG = f"{SP}/digest"; FD = f"{SP}/fonts"; T3 = f"{SP}/three/out"; BN = f"{SP}/banners/out"; MAT = f"{DG}/mat"
LOGO = "/home/user/OpenMontage/assets/ganesha_pay_wordmark_noir.png"
W, H, FPS = 1920, 1080, 30
ONYX = (10, 11, 10); EMERALD = (15, 61, 46); GOLD = (207, 165, 74); CHAMP = (230, 214, 168); WHITE = (246, 244, 236); MUTED = (168, 162, 146); MINT = (95, 240, 192)

# ======================= edit decision list =======================
WD = json.load(open(f"{DG}/work/words.json"))
VO = f"{DG}/voice_full.wav"; NEW = f"{DG}/v2/asha_new.wav"
def adur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
AD1, AD2 = f"{BN}/ganesha_talk_21_full.mp4", f"{BN}/ganesha_banner_169_full.mp4"
POP = .4                                                            # ad card pop-in / pop-out
PIECES = [  # (name, kind, audio src, a, b)
    ("cold", "vo", VO, 0.0, 5.54), ("sting", "gap", None, 0, 2.2), ("intro", "vo", NEW, 0.0, 7.45),
    ("s2", "vo", VO, 14.98, 21.74), ("s3", "vo", VO, 21.74, 34.10), ("ad1", "ad", AD1, 0, adur(AD1)),
    ("s4", "vo", VO, 34.10, 43.30), ("s5", "vo", VO, 44.54, 53.79), ("s6", "vo", VO, 53.79, 59.66), ("s7", "vo", VO, 59.66, 71.10),
    ("s8", "vo", VO, 72.30, 76.62), ("s9", "vo", VO, 76.62, 87.09), ("s10", "vo", VO, 87.09, 95.14), ("ad2", "ad", AD2, 0, adur(AD2)),
    ("s11", "vo", VO, 95.14, 101.58), ("outro", "vo", NEW, 7.55, 16.24), ("end", "gap", None, 0, 4.2)]
P = {}; t = 0.0
for name, kind, src, a, b in PIECES:
    d = (b - a) + (2 * POP if kind == "ad" else 0); P[name] = dict(t0=t, t1=t + d, kind=kind, src=src, a=a, b=b); t += d
TOTAL = t; NF = int(round(TOTAL * FPS))
def at(name, src_t): p = P[name]; return p["t0"] + (src_t - p["a"])
def wv(i, name):                                                    # whisper word i of the original VO, placed in piece `name`
    return at(name, WD[i][1])
NW = {"here's": 3.88, "top": 4.56}                                  # new intro words (ElevenLabs timestamps)

SH = []
def shot(t0, t1, kind, **kw): SH.append(dict(t0=t0, t1=t1, kind=kind, **kw))
img = lambda n: f"{MAT}/img_{n}.jpg"; vid = lambda n: f"{MAT}/vid_{n}.mp4"
shot(0, wv(9, "cold"), "seq", seq="open")
shot(wv(9, "cold"), P["cold"]["t1"], "video", src=vid("39761a03"), off=1.0, ov="rupee_mini")
shot(*[P["sting"][k] for k in ("t0", "t1")], "sting")
shot(P["intro"]["t0"], P["intro"]["t1"], "cam", clip=f"{DG}/v2/intro.mp4", off=0, lag=0, tv="intro")
shot(P["s2"]["t0"], wv(47, "s2"), "photo", src=img("8468d5f8"), z=(1.0, 1.07), c0=(.55, .3), c1=(.6, .3))
shot(wv(47, "s2"), P["s2"]["t1"], "photo", src=img("be50e8d1"), z=(1.0, 1.08), c0=(.45, .5), c1=(.55, .5))
shot(P["s3"]["t0"], P["s3"]["t1"], "seq", seq="trade")
shot(P["ad1"]["t0"], P["ad1"]["t1"], "ad", src=AD1)
shot(P["s4"]["t0"], P["s4"]["t1"], "cam", clip=f"{DG}/cam/seg4.mp4", off=0, lag=.046, ov="factory")
shot(P["s5"]["t0"], P["s5"]["t1"], "seq", seq="coins")
shot(P["s6"]["t0"], P["s6"]["t1"], "video", src=vid("936cd6df"), off=2.0, dim=.42, blur=6, ov="behind")
shot(P["s7"]["t0"], P["s7"]["t1"], "cam", clip=f"{DG}/cam/seg7.mp4", off=0, lag=.046, tv="s7")
shot(P["s8"]["t0"], P["s8"]["t1"], "cam", clip=f"{DG}/cam/seg8.mp4", off=72.30 - 71.10, lag=.046, ov="chip")
DON = at("s9", 79.9)
shot(P["s9"]["t0"], DON, "video", src=vid("a898ce28"), off=.3)
shot(DON, P["s9"]["t1"], "seq", seq="donut")
VZ = at("s10", 91.0)
shot(P["s10"]["t0"], wv(225, "s10"), "frame", src=img("d7b300ee"), box=(700, 800), cx=.5)
shot(wv(225, "s10"), VZ, "frame", src=img("0e0a2dcf"), box=(1100, 800), cx=.5)
shot(VZ, P["s10"]["t1"], "seq", seq="vizag")
shot(P["ad2"]["t0"], P["ad2"]["t1"], "ad", src=AD2)
shot(P["s11"]["t0"], P["s11"]["t1"], "cam", clip=f"{DG}/cam/seg11.mp4", off=0, lag=0, tv="s11")
shot(P["outro"]["t0"], P["outro"]["t1"], "cam", clip=f"{DG}/v2/outro.mp4", off=0, lag=.046, ov="comment")
shot(P["end"]["t0"], TOTAL, "end")
WIPES = [P["s2"]["t0"], P["s5"]["t0"], P["s8"]["t0"]]               # news-to-news logo wipes
GLINT = [P["sting"]["t0"], P["sting"]["t1"], P["end"]["t0"]]
XF = .2
STRAPS = [  # (t0, t1, tag, headline)
    (P["s2"]["t0"] + .5, P["s2"]["t1"] - .1, "TRADE", "INDIA, US ANNOUNCE INTERIM TRADE DEAL"),
    (P["s4"]["t0"] + .3, P["s4"]["t1"] - .2, "TRADE", "INDIA, US ANNOUNCE INTERIM TRADE DEAL"),
    (P["s7"]["t0"] + .3, P["s7"]["t1"] - .2, "MARKETS", "RUPEE CLOSES BELOW 92 PER DOLLAR"),
    (P["s8"]["t0"] + .5, P["s8"]["t1"] - .1, "TECH", "BIG TECH BETS ON INDIA'S AI"),
    (P["s9"]["t0"] + .3, DON - .1, "TECH", "NVIDIA BUYS 14% OF L&T'S AI UNIT"),
    (P["s10"]["t0"] + .3, VZ - .1, "TECH", "SUNDAR PICHAI MEETS PM MODI IN MIAMI"),
    (P["s11"]["t0"] + .3, P["s11"]["t1"] - .2, "TECH", "BIG TECH BETS ON INDIA'S AI")]
TV_RECT = {"intro": (1302, 68, 612), "s7": (1350, 62, 606), "s11": (1330, 58, 617)}   # screen x0, y0, y1 (right edge is off-frame)

# ======================= primitives =======================
S = 2; _FC = {}
def font(name, px):
    k = (name, px)
    if k not in _FC: _FC[k] = ImageFont.truetype(f"{FD}/{name}.ttf", px * S)
    return _FC[k]
XB, BD, SB, CG = "Manrope-ExtraBold", "Manrope-Bold", "Manrope-SemiBold", "Cormorant-SemiBold"
def tl(f, s): return f.getlength(s) / S
def down(im): return im.resize((im.width // S, im.height // S), Image.LANCZOS)
def arr(im): return np.asarray(im, np.float32)
def ease(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def eout(x): x = min(max(x, 0.0), 1.0); return 1 - (1 - x) ** 3
def eback(x): x = min(max(x, 0.0), 1.0); c = 1.70158 * 1.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def over(dst, src, x, y, alpha=1.0):
    if alpha <= 0.003: return
    x, y = int(round(x)), int(round(y)); h, w_ = src.shape[:2]; Hd, Wd = dst.shape[:2]
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(Wd, x + w_), min(Hd, y + h)
    if x1 <= x0 or y1 <= y0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; a = s[..., 3:] / 255 * alpha
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a
def canvas(w_, h_): im = Image.new("RGBA", (int(w_ * S), int(h_ * S)), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
CACHE = {}
def cached(key, fn):
    if key not in CACHE: CACHE[key] = fn()
    return CACHE[key]
def put(dst, t, key, fn, x, y, t_in, t_out, anim="up", dist=30, fin=.35, fout=.3, anchor=None):
    if not (t_in - .01 <= t < t_out + fout): return
    el = cached(key, fn); a = ease((t - t_in) / fin) * (1 - ease((t - t_out) / fout)); p = eout((t - t_in) / (fin + .1))
    if anchor == "c": x -= el.shape[1] / 2
    if anim == "up": y += dist * (1 - p)
    elif anim == "left": x -= dist * (1 - p)
    if anim == "scale" and p < .999:
        sc = .88 + .12 * eback((t - t_in) / (fin + .1)); h0, w0 = el.shape[:2]
        el = cv2.resize(el, (max(1, int(w0 * sc)), max(1, int(h0 * sc))), interpolation=cv2.INTER_AREA); x += (w0 - el.shape[1]) / 2; y += (h0 - el.shape[0]) / 2
    over(dst, el, x, y, a)
def text_el(lines, pad=0, bg=None, border=None, r=18, align="l"):
    ws = [tl(font(f, s), tx) for f, s, tx, c, lh in lines]; wd = int(max(ws)) + 2 * pad + 4; hh = int(sum(l[4] for l in lines)) + 2 * pad
    im, d = canvas(wd, hh)
    if bg: d.rounded_rectangle([0, 0, wd * S - 1, hh * S - 1], radius=r * S, fill=bg, outline=border or (0, 0, 0, 0), width=2 * S)
    y = pad
    for (f, s, tx, c, lh), tw in zip(lines, ws):
        x = pad if align == "l" else (wd - tw) / 2; d.text((x * S, (y + lh / 2) * S), tx, font=font(f, s), fill=c, anchor="lm"); y += lh
    return arr(down(im))
def pill(text, size=24, fill=GOLD, fg=ONYX, h=44, padx=20, f=XB, arrow=False):
    ft = font(f, size); tw = tl(ft, text); aw = h * .5 if arrow else 0; wd = int(tw + 2 * padx + aw)
    im, d = canvas(wd, h); d.rounded_rectangle([0, 0, wd * S - 1, h * S - 1], radius=h // 2 * S, fill=fill + (255,) if len(fill) == 3 else fill)
    d.text((padx * S, (h / 2 + 1) * S), text, font=ft, fill=fg, anchor="lm")
    if arrow:
        cx, cy, r = (padx + tw + aw * .7) * S, h / 2 * S, h * .2 * S; lw = max(3, int(h * .07)) * S
        d.line([(cx, cy - r), (cx, cy + r)], fill=fg, width=lw); d.line([(cx - r * .75, cy + r * .1), (cx, cy + r), (cx + r * .75, cy + r * .1)], fill=fg, width=lw, joint="curve")
    return arr(down(im))
_logo = Image.open(LOGO).convert("RGBA")
def logo(wpx): return _logo.resize((wpx, round(_logo.height * wpx / _logo.width)), Image.LANCZOS)

# ======================= static layers =======================
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
_r = np.sqrt(((xx - W * .5) / (W * .62)) ** 2 + ((yy - H * .48) / (H * .78)) ** 2)
GLOW = np.clip(1 - _r, 0, 1) ** 1.7
BG = np.array(ONYX, np.float32) + GLOW[..., None] * (np.array(EMERALD, np.float32) * 1.6 - np.array(ONYX, np.float32))
_g = Image.new("L", (W, H), 0); _d = ImageDraw.Draw(_g)
for x in range(0, W, 80): _d.line([(x, 0), (x, H)], fill=7)
for y in range(20, H, 80): _d.line([(0, y), (W, y)], fill=7)
BG = BG + np.asarray(_g, np.float32)[..., None] / 255 * np.array(GOLD, np.float32) * .9 * (.4 + GLOW[..., None])
VIG = (1 - .38 * np.clip(_r - .45, 0, 1) ** 1.4)[..., None].astype(np.float32)
EMGLOW = (np.clip(_r - .55, 0, 1) ** 1.6 * 70)[..., None] * (np.array(EMERALD, np.float32) / 61)
DIAG = (xx + .42 * yy).astype(np.float32)

TICK_H = 58; TICK_LAB = 250; TICK_SPEED = 110
TICK_MSG = ["WANT TO EARN ONLINE?  BECOME A P2P TRADER WITH GANESHA PAY.  LINK IN THE DESCRIPTION",
            "LOOKING FOR ONLINE WORK?  START WITH GANESHA PAY.  LINK IN THE DESCRIPTION"]
def make_bug():
    lg = logo(200); pw, ph = 16 + 200 + 14 + 92 + 10, 56; im, d = canvas(pw, ph)
    d.rounded_rectangle([0, 0, pw * S - 1, ph * S - 1], radius=14 * S, fill=ONYX + (200,))
    im.alpha_composite(lg.resize((lg.width * S, lg.height * S)), (16 * S, (ph - lg.height) // 2 * S))
    x = 230; d.rounded_rectangle([x * S, 11 * S, (x + 92) * S, 45 * S], radius=8 * S, fill=GOLD + (255,))
    d.text(((x + 46) * S, 28 * S), "NEWS", font=font(XB, 21), fill=ONYX, anchor="mm"); return arr(down(im))
def make_ticker():
    f = font(BD, 25); sep = logo(150); gap = 70
    parts = []; x = 0
    for m in TICK_MSG * 2: parts.append(("t", m, x)); x += tl(f, m) + gap; parts.append(("l", None, x)); x += sep.width + gap
    L = int(x / 2); im, d = canvas(int(x) + 2, TICK_H)
    for k, m, px in parts:
        if k == "t": d.text((px * S, TICK_H // 2 * S), m, font=f, fill=CHAMP, anchor="lm")
        else: im.alpha_composite(sep.resize((sep.width * S, sep.height * S)), (int(px * S), (TICK_H - sep.height) // 2 * S))
    return arr(down(im)), L
def make_ticker_frame():
    im, d = canvas(W, TICK_H)
    d.rectangle([0, 0, W * S, TICK_H * S], fill=ONYX + (240,)); d.line([(0, S), (W * S, S)], fill=GOLD + (255,), width=2 * S)
    d.rectangle([0, 0, TICK_LAB * S, TICK_H * S], fill=GOLD + (255,))
    d.text((TICK_LAB // 2 * S, (TICK_H // 2 + 1) * S), "ONLINE WORK", font=font(XB, 23), fill=ONYX, anchor="mm"); return arr(down(im))
BUG = TSTRIP = TFRAME = None; TLEN = 0
def init_static():
    global BUG, TSTRIP, TLEN, TFRAME
    BUG = make_bug(); TSTRIP, TLEN = make_ticker(); TFRAME = make_ticker_frame()

def strap(tag, text):
    ft = font(XB, 40); fg = font(XB, 24); tw = tl(ft, text); gw = tl(fg, tag) + 44; hh = 74; wd = int(gw + tw + 64)
    im, d = canvas(wd, hh)
    d.rounded_rectangle([0, 0, wd * S - 1, hh * S - 1], radius=10 * S, fill=ONYX + (236,))
    d.rounded_rectangle([0, 0, int(gw) * S, hh * S - 1], radius=10 * S, fill=GOLD + (255,)); d.rectangle([(int(gw) - 12) * S, 0, int(gw) * S, hh * S - 1], fill=GOLD + (255,))
    d.text((gw / 2 * S, (hh / 2 + 1) * S), tag, font=fg, fill=ONYX, anchor="mm")
    d.text(((gw + 30) * S, (hh / 2 + 1) * S), text, font=ft, fill=WHITE, anchor="lm")
    d.line([(int(gw) * S, (hh - 3) * S), (wd * S, (hh - 3) * S)], fill=GOLD + (200,), width=3 * S)
    return arr(down(im))
def lower_third(name, role):
    im, d = canvas(720, 140)
    for x in range(720):
        a = int(225 * max(0, 1 - x / 720) ** .6); d.line([(x * S, 0), (x * S, 140 * S)], fill=ONYX + (a,), width=S + 1)
    d.rectangle([0, 0, 8 * S, 140 * S], fill=GOLD)
    d.text((34 * S, 50 * S), name, font=font(XB, 64), fill=WHITE, anchor="lm"); d.text((36 * S, 106 * S), role, font=font(SB, 30), fill=GOLD, anchor="lm")
    return arr(down(im))

# ======================= readers =======================
class Reader:
    def __init__(s, path, ow=W, oh=H, crop=True):
        s.path, s.ow, s.oh, s.crop = path, ow, oh, crop; s.p = None; s.idx = -10; s.frame = None; s.nf = int(adur(path) * FPS) - 2
    def open(s, i):
        if s.p: s.p.kill(); s.p.wait()
        vf = (f"scale={s.ow}:{s.oh}:force_original_aspect_ratio=increase:flags=bicubic,crop={s.ow}:{s.oh},fps={FPS}" if s.crop else f"scale={s.ow}:{s.oh}:flags=bicubic,fps={FPS}")
        s.p = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{i / FPS:.4f}", "-i", s.path, "-an", "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                               stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=s.ow * s.oh * 3 * 2); s.idx = i - 1
    def get(s, i):
        i = int(min(max(0, i), s.nf)); n = s.ow * s.oh * 3
        if s.frame is not None and i == s.idx: return s.frame
        if s.p is None or i < s.idx or i > s.idx + 45: s.open(i)
        while s.idx < i:
            b = s.p.stdout.read(n)
            if len(b) < n:
                if s.frame is None: s.open(max(0, i - 20)); continue
                break
            s.frame = np.frombuffer(b, np.uint8).reshape(s.oh, s.ow, 3); s.idx += 1
        return s.frame
RD = {}
def reader(path, ow=W, oh=H, crop=True):
    k = (path, ow, oh, crop)
    if k not in RD: RD[k] = Reader(path, ow, oh, crop)
    return RD[k]
def seq_frame(name, k):
    d = f"{T3}/{name}"; fs = cached(("seqlist", name), lambda: sorted(os.listdir(d))); k = int(min(max(0, k), len(fs) - 1))
    im = cv2.imread(f"{d}/{fs[k]}", cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 4: return cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA).astype(np.float32)
    return cv2.cvtColor(im, cv2.COLOR_BGR2RGB).astype(np.float32)

# ======================= shots =======================
def cover_canvas(path, k=1.2):
    im = Image.open(path).convert("RGB"); cw, ch = int(W * k), int(H * k); sc = max(cw / im.width, ch / im.height)
    im = im.resize((max(cw, int(im.width * sc + .5)), max(ch, int(im.height * sc + .5))), Image.LANCZOS)
    l, t_ = (im.width - cw) // 2, (im.height - ch) // 2; return np.asarray(im.crop((l, t_, l + cw, t_ + ch)), np.uint8)
def kb(canv, z, cx, cy, k=1.2):
    ch, cw = canv.shape[:2]; s = z / k; hw, hh = W / 2 / s, H / 2 / s
    cx = min(max(cx * cw, hw), cw - hw); cy = min(max(cy * ch, hh), ch - hh)
    M = np.float32([[s, 0, W / 2 - s * cx], [0, s, H / 2 - s * cy]])
    return cv2.warpAffine(canv, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
def r_photo(sh, t):
    c = cached(("cov", sh["src"]), lambda: cover_canvas(sh["src"])); u = ease((t - sh["t0"]) / max(.1, sh["t1"] - sh["t0"]))
    f = kb(c, sh["z"][0] + (sh["z"][1] - sh["z"][0]) * u, sh["c0"][0] + (sh["c1"][0] - sh["c0"][0]) * u, sh["c0"][1] + (sh["c1"][1] - sh["c0"][1]) * u)
    return f * VIG
def r_video(sh, t):
    f = reader(sh["src"]).get(round((sh["off"] + t - sh["t0"]) * FPS)).astype(np.float32)
    if sh.get("blur"): f = cv2.GaussianBlur(f, (0, 0), sh["blur"])
    if sh.get("dim"): f = f * sh["dim"] + BG * (1 - sh["dim"]) * .5
    f = f * VIG
    if sh.get("ov"): ov_seq(f, sh["ov"], t - sh["t0"])
    return f
def ov_seq(f, name, u):
    o = seq_frame(name, round(u * FPS)); a = o[..., 3:] / 255; f[:] = f * (1 - a) + o[..., :3] * a
def r_seq(sh, t): return seq_frame(sh["seq"], round((t - sh["t0"]) * FPS))[..., :3]
def r_cam(sh, t):
    u = t - sh["t0"]; f = reader(sh["clip"]).get(round((u + sh["off"] + sh["lag"]) * FPS)).astype(np.float32)
    if sh.get("tv"): tv_insert(f, sh["tv"], u)
    f = f * VIG + EMGLOW
    if sh.get("ov"): ov_seq(f, sh["ov"], u)
    return f
def frame_assets(sh):
    def mk():
        im = Image.open(sh["src"]).convert("RGB"); bw, bh = sh["box"]; sc = min(bw / im.width, bh / im.height)
        fg = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
        b = 4; card = Image.new("RGBA", (fg.width + 2 * b, fg.height + 2 * b), GOLD + (255,)); card.paste(fg, (b, b))
        sh_ = Image.new("RGBA", (card.width + 80, card.height + 80), (0, 0, 0, 0)); ImageDraw.Draw(sh_).rectangle([40, 52, 40 + card.width, 52 + card.height], fill=(0, 0, 0, 170))
        sh_ = sh_.filter(ImageFilter.GaussianBlur(18)); sh_.alpha_composite(card, (40, 40))
        bgc = cover_canvas(sh["src"], 1.0).astype(np.float32); bgc = cv2.GaussianBlur(bgc, (0, 0), 40) * .32 + BG * .55
        return arr(sh_), bgc
    return cached(("frame", sh["src"]), mk)
def r_frame(sh, t):
    card, bgc = frame_assets(sh); u = (t - sh["t0"]) / max(.1, sh["t1"] - sh["t0"]); sc = 1.0 + .05 * u
    c = cv2.resize(card, (int(card.shape[1] * sc), int(card.shape[0] * sc)), interpolation=cv2.INTER_LINEAR)
    f = bgc.copy(); over(f, c, W * sh["cx"] - c.shape[1] / 2, H * .45 - c.shape[0] / 2); return f * VIG
def r_sting(sh, t):
    f = BG.copy(); u = t - sh["t0"]
    for k, y0 in enumerate((360, 720)):
        p = eout((u - .1 * k) / .9); x1 = int(W * p)
        if x1 > 0: f[y0:y0 + 2, :x1] = np.array(GOLD, np.float32) * .9
    put(f, t, "st_logo", lambda: arr(logo(1000)), W / 2, 440, sh["t0"] + 1.0, 1e9, anim="scale", fin=.35, anchor="c")
    put(f, t, "st_news", lambda: pill("NEWS", 44, h=76, padx=34), W / 2, 640, sh["t0"] + 1.3, 1e9, anim="up", anchor="c")
    put(f, t, "st_date", lambda: text_el([(SB, 30, "16 DECEMBER 2026", CHAMP, 44)]), W / 2, 770, sh["t0"] + 1.45, 1e9, anim="up", anchor="c")
    p = (u - 1.3) / .7
    if 0 < p < 1: glint(f, p, .5)
    return f * VIG
def r_end(sh, t):
    f = BG.copy()
    put(f, t, "en_logo", lambda: arr(logo(900)), W / 2, 330, sh["t0"] + .1, 1e9, anim="scale", anchor="c")
    put(f, t, "en_news", lambda: pill("NEWS", 40, h=70, padx=32), W / 2, 505, sh["t0"] + .3, 1e9, anchor="c")
    put(f, t, "en_cta", lambda: text_el([(XB, 50, "Join our Telegram channel", WHITE, 66)]), W / 2, 640, sh["t0"] + .5, 1e9, anchor="c")
    put(f, t, "en_cta2", lambda: pill("LINK IN THE DESCRIPTION", 28, h=60, padx=28, arrow=True), W / 2, 735, sh["t0"] + .7, 1e9, anchor="c")
    return f * VIG * ease((TOTAL - t) / .6)

# --- ad break: frozen previous frame, banner card ---
AD_FROZEN = {}
def r_ad(sh, t):
    k = SH.index(sh); prev = SH[k - 1]
    if k not in AD_FROZEN:
        fr = R[prev["kind"]](prev, prev["t1"] - 1 / FPS); fr = cv2.GaussianBlur(fr, (0, 0), 14) * .38 + BG * .25; AD_FROZEN[k] = fr
    f = AD_FROZEN[k].copy(); u = t - sh["t0"]; d = sh["t1"] - sh["t0"]
    vi = round(min(max(0, u - POP), d - 2 * POP) * FPS)
    raw = (reader(sh["src"], 1920, 960, False) if "talk_21" in sh["src"] else reader(sh["src"])).get(vi).astype(np.float32)
    cw = 1560; chh = int(cw * raw.shape[0] / raw.shape[1])
    sc = eback(u / POP) if u < POP else (1 - ease((u - (d - POP)) / POP) if u > d - POP else 1.0)
    if sc > .01:
        card = card_of(raw, cw, chh); cs = cv2.resize(card, (max(2, int(cw * sc)), max(2, int(card.shape[0] * sc))), interpolation=cv2.INTER_AREA)
        over(f, cs, (W - cs.shape[1]) / 2, (H - cs.shape[0]) / 2 - 10, min(1, sc * 1.5))
    return f
AD_RD = {}
def ad_frame_contain(path, i):
    if path not in AD_RD:
        cap = cv2.VideoCapture(path); fr = []
        while True:
            ok, x = cap.read()
            if not ok: break
            fr.append(cv2.cvtColor(x, cv2.COLOR_BGR2RGB))
        AD_RD[path] = fr
    fr = AD_RD[path]; return fr[int(min(max(0, i), len(fr) - 1))].astype(np.float32)
def card_of(raw, cw, ch):
    key = ("cardmask", cw, ch)
    def mk():
        m = Image.new("L", (cw * 2, ch * 2), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, cw * 2 - 1, ch * 2 - 1], radius=56, fill=255)
        b = Image.new("L", (cw * 2, ch * 2), 0); ImageDraw.Draw(b).rounded_rectangle([1, 1, cw * 2 - 2, ch * 2 - 2], radius=56, outline=255, width=7)
        return np.asarray(m.resize((cw, ch), Image.LANCZOS), np.float32)[..., None] / 255, np.asarray(b.resize((cw, ch), Image.LANCZOS), np.float32)[..., None] / 255
    mask, border = cached(key, mk)
    c = cv2.resize(raw, (cw, ch), interpolation=cv2.INTER_AREA); c = c * (1 - border) + np.array(GOLD, np.float32) * border
    return np.concatenate([c, mask * 255], -1)

R = dict(photo=r_photo, video=r_video, seq=r_seq, cam=r_cam, frame=r_frame, sting=r_sting, end=r_end, ad=r_ad)
def glint(f, p, strength=.6):
    x0 = -500 + p * (W + .42 * H + 1000); d = (DIAG - x0) / 110
    f += (np.exp(-d * d) * math.sin(math.pi * min(max(p, 0), 1)) * strength)[..., None] * np.array((255, 238, 196), np.float32)

# ======================= studio TV content =======================
TVW, TVH = 640, 560
def tv_bg():
    g = np.zeros((TVH, TVW, 3), np.float32); yy_, xx_ = np.mgrid[0:TVH, 0:TVW].astype(np.float32)
    r = np.sqrt(((xx_ - TVW * .45) / TVW) ** 2 + ((yy_ - TVH * .45) / TVH) ** 2); gl = np.clip(1 - r * 1.4, 0, 1) ** 1.5
    return np.array(ONYX, np.float32) + gl[..., None] * (np.array(EMERALD, np.float32) * 1.8 - np.array(ONYX, np.float32))
def tv_cover(path, z=1.0, video_frame=None):
    im = Image.open(path).convert("RGB") if video_frame is None else Image.fromarray(video_frame.astype(np.uint8))
    sc = max(TVW / im.width, TVH / im.height) * z; im = im.resize((int(im.width * sc) + 1, int(im.height * sc) + 1), Image.LANCZOS)
    l, t_ = (im.width - TVW) // 2, (im.height - TVH) // 2; return np.asarray(im.crop((l, t_, l + TVW, t_ + TVH)), np.float32)
def tv_label(text, size=40, kick=None):
    rows = ([(XB, 20, kick, GOLD, 30)] if kick else []) + [(XB, size, text, WHITE, int(size * 1.3))]
    return text_el(rows, pad=18, bg=ONYX + (225,), border=GOLD + (230,), r=14)
def ic(kind, px, col=GOLD):
    im, d = canvas(px, px); p = px * S; lw = max(3, p // 12)
    if kind == "fuel":
        d.rounded_rectangle([p * .18, p * .12, p * .62, p * .9], radius=p * .05, outline=col, width=lw); d.rectangle([p * .26, p * .2, p * .54, p * .4], outline=col, width=lw)
        d.line([(p * .62, p * .35), (p * .78, p * .45), (p * .78, p * .75), (p * .86, p * .75), (p * .86, p * .3)], fill=col, width=lw, joint="curve")
    elif kind == "phone":
        d.rounded_rectangle([p * .28, p * .06, p * .72, p * .94], radius=p * .08, outline=col, width=lw); d.line([(p * .43, p * .84), (p * .57, p * .84)], fill=col, width=lw)
    elif kind == "down":
        d.line([(p * .5, p * .12), (p * .5, p * .82)], fill=col, width=lw * 2); d.line([(p * .22, p * .55), (p * .5, p * .86), (p * .78, p * .55)], fill=col, width=lw * 2, joint="curve")
    return arr(down(im))
LANGS = [("नमस्ते", "NotoSansDevanagari-Bold"), ("నమస్తే", "NotoSansTelugu-Bold"), ("வணக்கம்", "NotoSansTamil-Bold"), ("নমস্কার", "NotoSansBengali-Bold")]
def tv_content(kind, u):
    f = cached(("tvbg",), tv_bg).copy()
    if kind == "intro":
        if u < NW["here's"] - .1:
            put(f, u, "tv_logo", lambda: arr(logo(440)), TVW / 2, 210, .2, 1e9, anim="scale", anchor="c")
            put(f, u, "tv_news", lambda: pill("NEWS", 30, h=54, padx=26), TVW / 2, 300, .5, 1e9, anchor="c")
        else:
            items = [(img("eb5af5de"), "Trade deal"), (f"{MAT}/vid_39761a03_f.jpg", "Rupee"), (f"{MAT}/vid_a898ce28_f.jpg", "AI")]
            k = min(2, max(0, int((u - NW["here's"]) / 1.15))); uu = max(0.0, u - NW["here's"] - k * 1.15)
            ph = cached(("tvph", k), lambda: tv_cover(items[k][0], 1.05)); s = 1.0 + .04 * uu
            phs = cv2.resize(ph, (int(TVW * s), int(TVH * s))); ox, oy = (phs.shape[1] - TVW) // 2, (phs.shape[0] - TVH) // 2
            a = ease(uu / .25); f = f * (1 - a) + phs[oy:oy + TVH, ox:ox + TVW] * a * .9
            put(f, uu, ("tvl", k), lambda: tv_label(items[k][1], 44), 26, TVH - 120, .15, 1e9, anim="left")
    elif kind == "s7":
        if u < 5.45:
            for j, (k_, cue) in enumerate((("fuel", 2.6), ("phone", 3.3))):
                put(f, u, ("ic", k_), lambda k_=k_: ic(k_, 170), 90 + j * 230, 140, cue, 5.3, anim="scale")
                put(f, u, ("icd", k_), lambda: ic("down", 90, MINT), 190 + j * 230, 270, cue + .25, 5.3, anim="up")
            put(f, u, "imp", lambda: tv_label("Imports a bit cheaper", 38), 26, TVH - 120, 1.4, 5.3)
        else:
            put(f, u, "rem_t", lambda: text_el([(XB, 22, "$100 SENT HOME", GOLD, 34)]), 40, 40, 5.6, 1e9)
            bars = [("May", 9683, MUTED, 6.0), ("Now", 9199, GOLD, 8.2)]
            for j, (lab, v, col, cue) in enumerate(bars):
                p = eout((u - cue) / .7); hpx = int(330 * v / 9683 * p); x0 = 90 + j * 250
                if hpx > 2: f[470 - hpx:470, x0:x0 + 150] = f[470 - hpx:470, x0:x0 + 150] * .15 + np.array(col, np.float32) * .85
                put(f, u, ("bl", j), lambda lab=lab: text_el([(SB, 28, lab, CHAMP, 36)]), x0 + 40, 480, cue, 1e9, anim="none")
                put(f, u, ("bv", j), lambda v=v: text_el([(XB, 40, f"₹{v:,}", WHITE, 50)]), x0 - 4, 470 - int(330 * v / 9683) - 60, cue + .5, 1e9)
    elif kind == "s11":
        if u < 2.55:
            f = f * .1 + reader_tv(vid("a898ce28"), u + 4.0) * .9; put(f, u, "dc", lambda: tv_label("More data centres", 38), 26, TVH - 120, 1.1, 1e9, anim="left")
        elif u < 3.65:
            ph = cached(("tvph", "dcw"), lambda: tv_cover(img("b061b34d"), 1.05)); a = ease((u - 2.55) / .25); f = f * (1 - a) + ph * a * .9
            put(f, u, "jobs", lambda: tv_label("More tech jobs", 38), 26, TVH - 120, 2.7, 1e9, anim="left")
        else:
            for j, (w_, fn) in enumerate(LANGS):
                put(f, u, ("lang", j), lambda w_=w_, fn=fn, j=j: text_el([(fn, 46, w_, WHITE if j % 2 == 0 else GOLD, 76)]), 40 + (j % 2) * 320, 70 + (j // 2) * 120, 3.8 + j * .35, 1e9, anim="up")
            put(f, u, "lang_l", lambda: tv_label("AI in Indian languages", 36), 26, TVH - 120, 4.0, 1e9, anim="left")
    return f
TVR = {}
def reader_tv(path, ts):
    if path not in TVR:
        cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS); fr = []
        while True:
            ok, x = cap.read()
            if not ok: break
            fr.append(cv2.resize(cv2.cvtColor(x, cv2.COLOR_BGR2RGB), (int(TVH * 16 / 9), TVH), interpolation=cv2.INTER_AREA))
        TVR[path] = (fr, fps)
    fr, fps = TVR[path]; x = fr[int(min(len(fr) - 1, max(0, ts * fps)))]; ox = (x.shape[1] - TVW) // 2
    return x[:, ox:ox + TVW].astype(np.float32)
def tv_insert(f, kind, u):
    x0, y0, y1 = TV_RECT[kind]; hh = y1 - y0; ww = W - x0
    c = tv_content(kind, u); c = cv2.resize(c, (int(TVW * hh / TVH), hh), interpolation=cv2.INTER_AREA)[:, :ww]
    c = cv2.GaussianBlur(c, (0, 0), .6); gh, gw = c.shape[:2]
    gl = cached(("gloss", kind), lambda: tv_gloss(gw, gh))
    a = ease(u / .5) * (1 - ease((u - (SHOT_DUR[kind] - .4)) / .4))
    orig = f[y0:y0 + gh, x0:x0 + gw]
    scr = c * .93 + orig * .1 + gl
    f[y0:y0 + gh, x0:x0 + gw] = orig * (1 - a) + scr * a
def tv_gloss(w_, h_):
    yy_, xx_ = np.mgrid[0:h_, 0:w_].astype(np.float32); d = (xx_ * .8 + yy_ - h_ * .35) / (h_ * .18)
    g = np.exp(-d * d) * 14 + (1 - yy_ / h_) * 6; e = np.minimum(np.minimum(xx_, yy_), h_ - 1 - yy_)
    g -= np.clip(1 - e / 18, 0, 1) * 25
    return g[..., None]
SHOT_DUR = {"intro": P["intro"]["t1"] - P["intro"]["t0"], "s7": P["s7"]["t1"] - P["s7"]["t0"], "s11": P["s11"]["t1"] - P["s11"]["t0"]}

# ======================= overlays =======================
def in_ad(t): return any(s["kind"] == "ad" and s["t0"] <= t < s["t1"] for s in SH)
def full_gfx(t): return any(s["t0"] <= t < s["t1"] and s["kind"] in ("sting", "end", "ad") for s in SH)
def overlays(f, t):
    c0 = P["intro"]["t0"]
    if t < P["cold"]["t1"]:
        f[H - 330:] *= np.linspace(1, .3, 330, dtype=np.float32)[:, None, None]
        put(f, t, "co_h1", lambda: text_el([(XB, 92, "INDIA–US TRADE DEAL", WHITE, 112)]), 104, H - 230, .3, wv(9, "cold") - .15)
        put(f, t, "co_h2", lambda: text_el([(XB, 92, "THE RUPEE REACTS", WHITE, 112)]), 104, H - 230, wv(9, "cold") + .05, P["cold"]["t1"] - .15)
        ln = int(640 * eout(t / .6)); f[H - 112:H - 106, 110:110 + ln] = np.array(GOLD, np.float32)
    chrome = c0 - .2 <= t < P["end"]["t0"] and not in_ad(t)
    if chrome:
        a = ease((t - c0 + .2) / .4) * (1 - ease((t - P["end"]["t0"] + .4) / .4))
        for s in SH:
            if s["kind"] == "ad": a *= 1 - ease(1 - abs(t - s["t0"]) / .25) if abs(t - s["t0"]) < .25 else 1; a *= 1 - ease(1 - abs(t - s["t1"]) / .25) if abs(t - s["t1"]) < .25 else 1
        over(f, BUG, 40, 34, a); over(f, TFRAME, 0, H - TICK_H, a)
        off = int((t - c0) * TICK_SPEED) % TLEN; vis = W - TICK_LAB - 20
        over(f, TSTRIP[:, off:off + vis], TICK_LAB + 20, H - TICK_H, a)
        for t0, t1, tag, txt in STRAPS:
            if t0 - .01 <= t < t1 + .3:
                el = cached(("strap", tag, txt), lambda tag=tag, txt=txt: strap(tag, txt)); p = eout((t - t0) / .45); o = 1 - ease((t - t1) / .3)
                w_ = int(el.shape[1] * p)
                if w_ > 4: over(f, el[:, :w_], 40, H - TICK_H - 96, o)
    put(f, t, "lt_siya", lambda: lower_third("SIYA", "Ganesha Pay News"), 90, H - TICK_H - 190, c0 + .35, c0 + 3.6, anim="left")
    # outro CTA
    o0 = P["outro"]["t0"]
    put(f, t, "q", lambda: text_el([(XB, 54, "What surprised you", WHITE, 66), (XB, 54, "the most?", WHITE, 66)], pad=30, bg=ONYX + (222,), border=GOLD + (235,), r=24), 90, 190, o0 + 1.5, P["outro"]["t1"] - .2)
    put(f, t, "q2", lambda: pill("TELL ME IN THE COMMENTS", 26, h=58, padx=26), 90, 390, o0 + 3.1, P["outro"]["t1"] - .2)
    put(f, t, "q3", lambda: tg_card(), 90, 500, o0 + 4.45, P["outro"]["t1"] - .2, anim="scale")
def tg_card():
    im, d = canvas(760, 200); d.rounded_rectangle([0, 0, 760 * S - 1, 200 * S - 1], radius=26 * S, fill=ONYX + (225,), outline=GOLD + (255,), width=2 * S)
    p = 70 * S; x0, y0 = 34 * S, 30 * S; lw = 6 * S
    d.polygon([(x0 + p * .1, y0 + p * .48), (x0 + p * .9, y0 + p * .16), (x0 + p * .68, y0 + p * .86), (x0 + p * .46, y0 + p * .62)], outline=GOLD, width=lw); d.line([(x0 + p * .46, y0 + p * .62), (x0 + p * .9, y0 + p * .16)], fill=GOLD, width=lw)
    d.text((130 * S, 66 * S), "Join our Telegram channel", font=font(XB, 44), fill=WHITE, anchor="lm")
    card = down(im); pl = Image.fromarray(np.clip(pill("LINK IN THE DESCRIPTION", 26, h=56, padx=26, arrow=True), 0, 255).astype(np.uint8), "RGBA")
    card.alpha_composite(pl, (34, 120)); return arr(card)
def wipe(f, t):
    for b in WIPES:
        u = (t - b + .35) / .7
        if 0 < u < 1:
            x0 = -700 + u * (W + 1400); d = (DIAG - x0) / 260; band = np.clip(1 - np.abs(d), 0, 1) ** 1.5
            f[:] = f * (1 - band[..., None] * .92) + band[..., None] * np.array(GOLD, np.float32) * .92
            if abs(u - .5) < .35:
                lg = cached("wipe_logo", lambda: arr(logo(520))); over(f, lg, W / 2 - 260, H / 2 - 42, 1 - abs(u - .5) / .35)

# ======================= frame assembly =======================
def shot_at(t):
    for k, s in enumerate(SH):
        if s["t0"] <= t < s["t1"]: return k
    return len(SH) - 1
def render(t):
    k = shot_at(t); s = SH[k]; f = R[s["kind"]](s, t)
    for j in (k - 1, k + 1):
        if 0 <= j < len(SH):
            b = s["t0"] if j < k else s["t1"]; o = SH[j]
            hard = (s["kind"] == "cam" and o["kind"] == "cam") or "ad" in (s["kind"], o["kind"]) or any(abs(b - g) < .05 for g in GLINT + WIPES)
            if abs(t - b) < XF / 2 and not hard:
                m = .5 + (t - b) / XF if j < k else .5 - (t - b) / XF
                if m < 1: f = f * m + R[o["kind"]](o, o["t1"] - 1e-3 if j < k else o["t0"]) * (1 - m)
    for g in GLINT:
        if abs(t - g) < .22: glint(f, (t - g + .22) / .44, .55); f *= 1 + .25 * math.exp(-((t - g) / .05) ** 2)
    overlays(f, t); wipe(f, t)
    return np.clip(f, 0, 255).astype(np.uint8)

# ======================= audio (voice + banners + light SFX, no music) =======================
def build_audio(out):
    import soundfile as sf
    SR = 48000; mix = np.zeros(int(TOTAL * SR) + SR, np.float32)
    def load(f):
        raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
        return np.frombuffer(raw, np.float32)
    cache = {}
    for name, kind, src, a, b in PIECES:
        p = P[name]
        if kind == "vo":
            x = cache.setdefault(src, load(src)); seg = x[int(a * SR):int(b * SR)].copy(); n = min(len(seg), int(.006 * SR)); seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
            A = int(p["t0"] * SR); mix[A:A + len(seg)] += seg
        elif kind == "ad":
            x = load(src); lv = cache.setdefault("LVO", loud(cache.setdefault(VO, load(VO)), SR)); g = 10 ** ((lv - loud(x, SR)) / 20); A = int((p["t0"] + POP) * SR); mix[A:A + len(x)] += x * g
    sfx = {k: sf.read(f"{DG}/work/sfx/{k}.wav", dtype="float32")[0] for k in ("whoosh", "whoosh_down", "hit", "sting", "tick")}
    def add(name, t, v): s = sfx[name]; A = int(max(0, t) * SR); mix[A:A + len(s)] += s[:len(mix) - A] * v
    add("sting", P["sting"]["t0"] - .05, .5)
    for b in WIPES: add("whoosh", b - .3, .3)
    for s in SH:
        if s["kind"] == "ad": add("whoosh", s["t0"] - .1, .22); add("whoosh_down", s["t1"] - .35, .2)
    add("whoosh_down", P["end"]["t0"] - .2, .28)
    mix = mix[:int(TOTAL * SR)]; pk = np.abs(mix).max(); print("peak", pk)
    sf.write(out, mix / max(1.0, pk / .89), SR, subtype="FLOAT")
def loud(x, SR):
    import soundfile as sf, tempfile
    with tempfile.NamedTemporaryFile(suffix=".wav") as tf:
        sf.write(tf.name, x, SR); o = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", tf.name, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    import re; v = re.findall(r"I:\s+(-?[\d.]+) LUFS", o); return float(v[-1]) if v else -16.0

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "info":
        for n, p in P.items(): print(f"{n:6s} {p['t0']:7.2f} {p['t1']:7.2f} {p['kind']}")
        for s in SH: print(f"   {s['t0']:7.2f} {s['t1']:7.2f} {s['kind']:6s} {os.path.basename(s.get('src', s.get('clip', s.get('seq', ''))))}")
        print("TOTAL", round(TOTAL, 2), "NF", NF, "ad1 at", round(P['ad1']['t0'], 2), "ad2 at", round(P['ad2']['t0'], 2)); sys.exit()
    if cmd == "audio": build_audio(sys.argv[2]); sys.exit()
    init_static()
    if cmd == "preview":
        od = sys.argv[2]; os.makedirs(od, exist_ok=True)
        for x in sys.argv[3].split(","):
            t = float(x); Image.fromarray(render(t)).save(f"{od}/p_{t:07.2f}.jpg", quality=88)
        sys.exit()
    if cmd == "video":
        out = sys.argv[2]; f0, f1 = 0, NF
        if "--range" in sys.argv: f0, f1 = [int(v) for v in sys.argv[sys.argv.index("--range") + 1].split(",")]
        enc = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-g", "60", out], stdin=subprocess.PIPE)
        for i in range(f0, f1):
            enc.stdin.write(render(i / FPS).tobytes())
            if (i - f0) % 150 == 0: print(f"{out}: {i - f0}/{f1 - f0}", flush=True)
        enc.stdin.close(); enc.wait()

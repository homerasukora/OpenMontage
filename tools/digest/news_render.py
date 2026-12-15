"""Ganesha Pay News #1 (16.12.2026) — 16:9 news montage.
Siya (Wan 3.0 lip-sync, cams A/B) + photos / stock video / graphics, timed to the ElevenLabs VO word by word.
usage: news_render.py video OUT.mp4 [--range f0,f1]      render frames (chunk) to a video-only file
       news_render.py preview OUTDIR t1,t2,...           write JPG stills at times (s)
       news_render.py audio OUT.wav                      build the mix (VO + music bed + SFX), unnormalised
       news_render.py info                               print timeline"""
import sys, os, json, math, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

DG = "/tmp/claude-0/s/164325057938/scratchpad/digest"
FD = "/tmp/claude-0/s/164325057938/scratchpad/fonts"
LOGO = "/home/user/OpenMontage/assets/ganesha_pay_wordmark_noir.png"
MAT = f"{DG}/mat"
W, H, FPS = 1920, 1080, 30
ONYX = (10, 11, 10); EMERALD = (15, 61, 46); GOLD = (207, 165, 74); CHAMP = (230, 214, 168)
WHITE = (246, 244, 236); MUTED = (168, 162, 146); RED = (226, 74, 60)

# ======================= timeline =======================
WD = json.load(open(f"{DG}/work/words.json")); SG = json.load(open(f"{DG}/work/segments.json"))
STING_AT = SG[1]["a"]; STING = 2.2; VO_LEN = 149.52; END_HOLD = 4.2
def TT(t): return t if t < STING_AT else t + STING
FIX = {333: 131.52}
def w(i): return TT(FIX.get(i, WD[i][1]))
def sa(k): return TT(SG[k]["a"]) if k else 0.0
def sb(k): return sa(k + 1) if k < 16 else TT(VO_LEN)
OUTRO_END = TT(VO_LEN); TOTAL = OUTRO_END + END_HOLD; NF = int(round(TOTAL * FPS))
CAM = {s["i"]: s["kind"][-1] for s in SG if s["kind"] != "vo"}
LAG = {4: .046, 7: .046, 8: .046, 12: -.039, 15: .046, 16: .046}      # Wan clip audio offset vs our VO (s)

SH = []
def shot(t0, t1, kind, **kw): SH.append(dict(t0=t0, t1=t1, kind=kind, **kw))
img = lambda n: f"{MAT}/img_{n}.jpg"; vid = lambda n: f"{MAT}/vid_{n}.mp4"
shot(0, w(9), "photo", src=img("eb5af5de"), z=(1.0, 1.10), c0=(.5, .45), c1=(.5, .55))          # Modi–Trump handshake
shot(w(9), STING_AT, "video", src=vid("39761a03"), off=1.0)                                  # rupee notes
shot(STING_AT, sa(1), "sting")
shot(sa(1), sb(1), "cam", k=1)
shot(sb(1), w(39), "bumper", num="01", kick="STORY ONE", title="India–US trade deal", sub="Announced at the G20 in Miami")
shot(w(39), w(47), "photo", src=img("8468d5f8"), z=(1.02, 1.12), c0=(.55, .4), c1=(.6, .35))
shot(w(47), sb(2), "photo", src=img("be50e8d1"), z=(1.0, 1.08), c0=(.45, .5), c1=(.55, .5))
shot(sa(3), sb(3), "photo", src=img("eb5af5de"), z=(1.06, 1.14), c0=(.45, .5), c1=(.4, .5), dim=.42)
shot(sa(4), sb(4), "cam", k=4)
shot(sa(5), w(111), "bumper", num="02", kick="STORY TWO", title="The rupee gets stronger", sub="Closed below 92 per US dollar")
shot(w(111), sb(5), "rupee")
shot(sa(6), sb(6), "video", src=vid("936cd6df"), off=2.0, dim=.38, blur=5)
shot(sa(7), sb(7), "cam", k=7)
shot(sa(8), sb(8), "cam", k=8)
shot(sa(9), w(204) - .3, "video", src=vid("a898ce28"), off=.3)
shot(w(204) - .3, sb(9), "doc")
shot(sa(10), w(225), "frame", src=img("d7b300ee"), box=(700, 800), cx=.5)
shot(w(225), w(231) - .2, "frame", src=img("0e0a2dcf"), box=(1100, 800), cx=.5)
shot(w(231) - .2, sb(10), "photo", src=img("b061b34d"), z=(1.0, 1.08), c0=(.5, .5), c1=(.58, .5), dim=.55, rep=True)
shot(sa(11), sb(11), "cam", k=11)
shot(sa(12), sb(12), "cam", k=12)
shot(sa(13), sb(13), "video", src=vid("59e93b5c"), off=3.0, dim=.30, blur=7)
shot(sa(14), sb(14), "frame", src=img("9d254244"), box=(640, 380), cx=.27, blurfg=True)
shot(sa(15), sb(15), "cam", k=15)
shot(sa(16), sb(16), "cam", k=16)
shot(OUTRO_END, TOTAL, "end")
GLINT = [STING_AT, sa(1), sb(1), sa(5), sa(8), sa(12), OUTRO_END]
XF = .2                                   # crossfade on non-cam→cam boundaries

# ======================= drawing primitives =======================
S = 2
_FC = {}
def font(name, px):
    k = (name, px)
    if k not in _FC:
        p = f"/usr/share/fonts/opentype/inter/{name}.otf" if name.startswith("Inter") else f"{FD}/{name}.ttf"
        _FC[k] = ImageFont.truetype(p, px * S)
    return _FC[k]
XB, BD, SB, CG = "Manrope-ExtraBold", "Manrope-Bold", "Manrope-SemiBold", "Cormorant-SemiBold"
def tl(f, s): return f.getlength(s) / S
def down(im): return im.resize((im.width // S, im.height // S), Image.LANCZOS)
def arr(im): return np.asarray(im, np.float32)
def ease(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def eout(x): x = min(max(x, 0.0), 1.0); return 1 - (1 - x) ** 3
def over(dst, src, x, y, alpha=1.0):
    if alpha <= 0.003: return
    x, y = int(round(x)), int(round(y)); h, w_ = src.shape[:2]
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w_), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; a = s[..., 3:] / 255 * alpha
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a
def wrap(text, f, maxw):
    out, cur = [], ""
    for wd in text.split():
        t = (cur + " " + wd).strip()
        if tl(f, t) <= maxw or not cur: cur = t
        else: out.append(cur); cur = wd
    return out + ([cur] if cur else [])
def canvas(w_, h_): im = Image.new("RGBA", (w_ * S, h_ * S), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def plate(d, w_, h_, r=24, fill=ONYX + (222,), border=GOLD + (235,), bw=2, x=0, y=0):
    d.rounded_rectangle([x * S, y * S, (x + w_) * S - 1, (y + h_) * S - 1], radius=r * S, fill=fill, outline=border, width=bw * S)

def icon(kind, px, col=GOLD):
    im, d = canvas(px, px); p = px * S; lw = max(3, p // 11)
    L = lambda pts: d.line([(p * a, p * b) for a, b in pts], fill=col, width=lw, joint="curve")
    if kind == "ok": d.ellipse([lw, lw, p - lw, p - lw], outline=col, width=lw); L([(.3, .52), (.45, .67), (.72, .36)])
    elif kind == "up": L([(.5, .82), (.5, .2)]); L([(.27, .44), (.5, .2), (.73, .44)])
    elif kind == "down": L([(.5, .18), (.5, .8)]); L([(.27, .56), (.5, .8), (.73, .56)])
    elif kind == "arrow": L([(.2, .5), (.78, .5)]); L([(.55, .27), (.8, .5), (.55, .73)])
    elif kind == "clock": d.ellipse([lw, lw, p - lw, p - lw], outline=col, width=lw); L([(.5, .25), (.5, .52), (.68, .64)])
    elif kind == "people":
        for cx in (.32, .68):
            d.ellipse([p * (cx - .12), p * .16, p * (cx + .12), p * .40], outline=col, width=lw)
            d.arc([p * (cx - .22), p * .48, p * (cx + .22), p * 1.05], 180, 360, fill=col, width=lw)
    elif kind == "factory":
        d.polygon([(p * .1, p * .86), (p * .1, p * .45), (p * .35, p * .6), (p * .35, p * .45), (p * .6, p * .6), (p * .6, p * .2), (p * .78, p * .2), (p * .78, p * .6), (p * .9, p * .6), (p * .9, p * .86)], outline=col, width=lw)
    elif kind == "warn":
        d.polygon([(p * .5, p * .1), (p * .93, p * .88), (p * .07, p * .88)], outline=col, width=lw); L([(.5, .38), (.5, .62)]); d.ellipse([p * .46, p * .7, p * .54, p * .78], fill=col)
    elif kind == "chat":
        d.rounded_rectangle([p * .1, p * .16, p * .9, p * .7], radius=p * .14, outline=col, width=lw); d.polygon([(p * .28, p * .7), (p * .26, p * .9), (p * .46, p * .7)], fill=col)
    elif kind == "plane":
        d.polygon([(p * .1, p * .48), (p * .9, p * .16), (p * .68, p * .86), (p * .46, p * .62)], outline=col, width=lw); L([(.46, .62), (.9, .16)])
    elif kind == "chip":
        d.rounded_rectangle([p * .24, p * .24, p * .76, p * .76], radius=p * .06, outline=col, width=lw)
        for k in (.36, .5, .64): L([(k, .08), (k, .24)]); L([(k, .76), (k, .92)]); L([(.08, k), (.24, k)]); L([(.76, k), (.92, k)])
    elif kind == "lang":
        d.rounded_rectangle([p * .08, p * .14, p * .92, p * .72], radius=p * .14, outline=col, width=lw); d.polygon([(p * .3, p * .72), (p * .28, p * .92), (p * .5, p * .72)], fill=col)
        d.text((p * .5, p * .44), "Aa", font=font(XB, int(px * .36)), fill=col, anchor="mm")
    elif kind in ("rupee", "dollar", "fuel"):
        d.ellipse([lw, lw, p - lw, p - lw], outline=col, width=lw)
        d.text((p * .5, p * .53), {"rupee": "₹", "dollar": "$", "fuel": "⛽"}[kind] if kind != "fuel" else "", font=font(XB, int(px * .52)), fill=col, anchor="mm")
        if kind == "fuel":
            d.rounded_rectangle([p * .3, p * .28, p * .58, p * .74], radius=p * .04, outline=col, width=lw); L([(.58, .4), (.7, .48), (.7, .66)])
    elif kind == "phone":
        d.rounded_rectangle([p * .28, p * .08, p * .72, p * .92], radius=p * .1, outline=col, width=lw); L([(.44, .8), (.56, .8)])
    elif kind == "link":
        d.rounded_rectangle([p * .06, p * .36, p * .56, p * .64], radius=p * .14, outline=col, width=lw); d.rounded_rectangle([p * .44, p * .36, p * .94, p * .64], radius=p * .14, outline=col, width=lw)
    elif kind == "cross": d.ellipse([lw, lw, p - lw, p - lw], outline=col, width=lw); L([(.33, .33), (.67, .67)]); L([(.67, .33), (.33, .67)])
    elif kind == "gold":
        d.polygon([(p * .2, p * .72), (p * .32, p * .42), (p * .68, p * .42), (p * .8, p * .72)], outline=col, width=lw); L([(.5, .12), (.5, .26)]); L([(.3, .2), (.37, .3)]); L([(.7, .2), (.63, .3)])
    return down(im)

# ======================= static layers =======================
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
_r = np.sqrt(((xx - W * .5) / (W * .62)) ** 2 + ((yy - H * .48) / (H * .78)) ** 2)
GLOW = np.clip(1 - _r, 0, 1) ** 1.7
BG = np.array(ONYX, np.float32) + GLOW[..., None] * (np.array(EMERALD, np.float32) * 1.6 - np.array(ONYX, np.float32))
_g = Image.new("L", (W, H), 0); _d = ImageDraw.Draw(_g)
for x in range(0, W, 80): _d.line([(x, 0), (x, H)], fill=7)
for y in range(20, H, 80): _d.line([(0, y), (W, y)], fill=7)
BG = BG + np.asarray(_g, np.float32)[..., None] / 255 * np.array(GOLD, np.float32) * .9 * (.4 + GLOW[..., None])
for y0 in (150, 930):
    BG[y0:y0 + 1] = BG[y0:y0 + 1] * .4 + np.array(GOLD, np.float32) * .6 * np.clip(1 - np.abs(np.arange(W) - W / 2) / (W * .5), 0, 1)[None, :, None]
VIG = (1 - .38 * np.clip(_r - .45, 0, 1) ** 1.4)[..., None].astype(np.float32)
EMGLOW = (np.clip(_r - .55, 0, 1) ** 1.6 * 70)[..., None] * (np.array(EMERALD, np.float32) / 61)
DIAG = (xx + .42 * yy).astype(np.float32)
_logo = Image.open(LOGO).convert("RGBA")
def logo(wpx): return _logo.resize((wpx, round(_logo.height * wpx / _logo.width)), Image.LANCZOS)

def make_bug():
    lg = logo(200); pw, ph = 16 + 200 + 14 + 92 + 10, 56; im, d = canvas(pw, ph)
    d.rounded_rectangle([0, 0, pw * S - 1, ph * S - 1], radius=14 * S, fill=ONYX + (200,))
    im.alpha_composite(lg.resize((lg.width * S, lg.height * S)), (16 * S, (ph - lg.height) // 2 * S))
    x = 230; d.rounded_rectangle([x * S, 11 * S, (x + 92) * S, 45 * S], radius=8 * S, fill=GOLD + (255,))
    d.text(((x + 46) * S, 28 * S), "NEWS", font=font(XB, 21), fill=ONYX, anchor="mm")
    return arr(down(im))
def make_date():
    t = "WED · 16 DEC 2026"; f = font(SB, 22); pw = int(tl(f, t)) + 52; im, d = canvas(pw, 56)
    d.rounded_rectangle([0, 0, pw * S - 1, 56 * S - 1], radius=14 * S, fill=ONYX + (200,))
    d.ellipse([16 * S, 23 * S, 26 * S, 33 * S], fill=GOLD); d.text((36 * S, 28 * S), t, font=f, fill=CHAMP, anchor="lm"); return arr(down(im))
TICK_H = 58; TICK_LAB = 230; TICK_SPEED = 115
TICK_TXT = ("INDIA–US INTERIM TRADE DEAL ANNOUNCED AT G20 MIAMI   •   RUPEE CLOSES BELOW 92 PER US DOLLAR, STRONGEST SINCE MARCH   •   "
            "NVIDIA TAKES 14% OF L&T'S AI COMPUTE UNIT FOR ₹218.6 CRORE   •   SUNDAR PICHAI MEETS PM MODI ON GOOGLE'S $15 BN VIZAG AI HUB   •   "
            "₹12 CRORE FAKE GOLD TRADING SCAM: 7 ARRESTED   •   CYBER FRAUD? CALL 1930   •   ")
def make_ticker():
    f = font(BD, 25); L = int(tl(f, TICK_TXT)) + 1; im, d = canvas(2 * L, TICK_H)
    for k in range(2): d.text((k * L * S, TICK_H // 2 * S), TICK_TXT, font=f, fill=CHAMP, anchor="lm")
    strip = arr(down(im)); return strip, L
def make_ticker_frame():
    im, d = canvas(W, TICK_H)
    d.rectangle([0, 0, W * S, TICK_H * S], fill=ONYX + (238,)); d.line([(0, S), (W * S, S)], fill=GOLD + (255,), width=2 * S)
    d.rectangle([0, 0, TICK_LAB * S, TICK_H * S], fill=GOLD + (255,))
    d.text((TICK_LAB // 2 * S, (TICK_H // 2 + 1) * S), "HEADLINES", font=font(XB, 23), fill=ONYX, anchor="mm")
    return arr(down(im))
BUG = DATE = TSTRIP = TFRAME = None; TLEN = 0
def init_static():
    global BUG, DATE, TSTRIP, TLEN, TFRAME
    BUG = make_bug(); DATE = make_date(); TSTRIP, TLEN = make_ticker(); TFRAME = make_ticker_frame()

# ======================= cached element makers =======================
CACHE = {}
def cached(key, fn):
    if key not in CACHE: CACHE[key] = fn()
    return CACHE[key]

def list_panel(title, items, n, width=700, kick=None, accent=GOLD, tsize=44):
    """glass plate, title, rows (icon, text); first n rows visible. Height fixed for all n."""
    pad, gap = 30, 12; fi = font(SB, 31); ft = font(XB, tsize)
    tlines = wrap(title, ft, width - 2 * pad); rows = []
    for ic, tx in items:
        ln = wrap(tx, fi, width - 2 * pad - 92); rows.append((ic, ln, 40 + 40 * len(ln)))
    th = (34 if kick else 0) + len(tlines) * int(tsize * 1.18)
    hh = pad + th + 18 + sum(r[2] + gap for r in rows) - gap + pad
    im, d = canvas(width, hh); plate(d, width, hh, border=accent + (235,))
    y = pad
    if kick: d.text((pad * S, y * S), kick, font=font(XB, 22), fill=accent); y += 34
    for l in tlines: d.text((pad * S, y * S), l, font=ft, fill=WHITE); y += int(tsize * 1.18)
    y += 18
    for k, (ic, ln, rh) in enumerate(rows):
        if k < n:
            d.rounded_rectangle([pad * S, y * S, (width - pad) * S, (y + rh) * S], radius=16 * S, fill=EMERALD + (165,), outline=accent + (110,), width=S)
            q = 46; im.alpha_composite(icon(ic, q, accent).resize((q * S, q * S)), ((pad + 18) * S, (y + (rh - q) // 2) * S))
            for j, l in enumerate(ln): d.text(((pad + 82) * S, (y + rh / 2 + (j - (len(ln) - 1) / 2) * 40) * S), l, font=fi, fill=CHAMP, anchor="lm")
        y += rh + gap
    return arr(down(im))

def reveal(dst, t, key, items_fn, cues, x, y, t_in, t_out, slide=40):
    """draw a list panel whose rows pop in at cue times (crossfade between states)."""
    if not (t_in - .01 <= t < t_out + .35): return
    a = ease((t - t_in) / .35) * (1 - ease((t - t_out) / .35))
    n = sum(1 for c in cues if t >= c); dx = slide * (1 - eout((t - t_in) / .45))
    st = lambda m: cached((key, m), lambda: items_fn(m))
    if n > 0 and t - cues[n - 1] < .22:
        f = ease((t - cues[n - 1]) / .22); over(dst, st(n - 1), x + dx, y, a * (1 - f)); over(dst, st(n), x + dx, y, a * f)
    else: over(dst, st(n), x + dx, y, a)

def put(dst, t, key, fn, x, y, t_in, t_out, anim="up", dist=30, fin=.35, fout=.3, anchor=None):
    if not (t_in - .01 <= t < t_out + fout): return
    el = cached(key, fn); a = ease((t - t_in) / fin) * (1 - ease((t - t_out) / fout)); p = eout((t - t_in) / (fin + .1))
    if anchor == "c": x -= el.shape[1] / 2
    if anchor == "r": x -= el.shape[1]
    if anim == "up": y += dist * (1 - p)
    elif anim == "left": x -= dist * (1 - p)
    elif anim == "right": x += dist * (1 - p)
    if anim == "scale" and p < .999:
        sc = .9 + .1 * p; h0, w0 = el.shape[:2]
        el = cv2.resize(el, (max(1, int(w0 * sc)), max(1, int(h0 * sc))), interpolation=cv2.INTER_AREA); x += (w0 - el.shape[1]) / 2; y += (h0 - el.shape[0]) / 2
    over(dst, el, x, y, a)

def text_el(lines, pad=0, bg=None, border=None, r=18, align="l", minw=0):
    """lines: [(font, size, text, color, line_h)]"""
    ws = [tl(font(f, s), tx) for f, s, tx, c, lh in lines]; wd = int(max(ws + [minw])) + 2 * pad + 4; hh = int(sum(l[4] for l in lines)) + 2 * pad
    im, d = canvas(wd, hh)
    if bg: plate(d, wd, hh, r=r, fill=bg, border=border or (0, 0, 0, 0))
    y = pad
    for (f, s, tx, c, lh), tw in zip(lines, ws):
        x = pad if align == "l" else (wd - tw) / 2
        d.text((x * S, (y + lh / 2) * S), tx, font=font(f, s), fill=c, anchor="lm"); y += lh
    return arr(down(im))

def pill(text, size=24, fill=GOLD, fg=ONYX, h=44, padx=20, ic=None, f=XB):
    ft = font(f, size); tw = tl(ft, text); icw = h - 10 if ic else 0; wd = int(tw + 2 * padx + icw)
    im, d = canvas(wd, h); d.rounded_rectangle([0, 0, wd * S - 1, h * S - 1], radius=h // 2 * S, fill=fill + (255,) if len(fill) == 3 else fill)
    if ic: q = h - 18; im.alpha_composite(icon(ic, q, fg).resize((q * S, q * S)), (padx * S, 9 * S))
    d.text(((padx + icw) * S, (h / 2 + 1) * S), text, font=ft, fill=fg, anchor="lm"); return arr(down(im))

def source_tag(txt): return text_el([(SB, 19, txt, MUTED, 30)], pad=10, bg=ONYX + (170,), r=10)

# ======================= video readers =======================
def probe_dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
class Reader:
    def __init__(s, path):
        s.path = path; s.p = None; s.idx = -10; s.frame = None; s.nf = int(probe_dur(path) * FPS) - 2
    def open(s, i):
        if s.p: s.p.kill(); s.p.wait()
        s.p = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{i / FPS:.4f}", "-i", s.path, "-an", "-vf",
                                f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=bicubic,crop={W}:{H},fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                               stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=W * H * 3 * 2)
        s.idx = i - 1
    def get(s, i):
        i = int(min(max(0, i), s.nf))
        if s.frame is not None and i == s.idx: return s.frame
        if s.p is None or i < s.idx or i > s.idx + 45: s.open(i)
        while s.idx < i:
            b = s.p.stdout.read(W * H * 3)
            if len(b) < W * H * 3:
                if s.frame is None: s.open(max(0, i - 20)); continue
                break
            s.frame = np.frombuffer(b, np.uint8).reshape(H, W, 3); s.idx += 1
        return s.frame
RD = {}
def reader(path):
    if path not in RD: RD[path] = Reader(path)
    return RD[path]

# ======================= shot renderers =======================
def cover_canvas(path, k=1.2):
    im = Image.open(path).convert("RGB"); cw, ch = int(W * k), int(H * k); sc = max(cw / im.width, ch / im.height)
    im = im.resize((max(cw, int(im.width * sc + .5)), max(ch, int(im.height * sc + .5))), Image.LANCZOS)
    l, t = (im.width - cw) // 2, (im.height - ch) // 2; return np.asarray(im.crop((l, t, l + cw, t + ch)), np.uint8)
def kb(canv, z, cx, cy, k=1.2):
    """view of a k-oversized canvas: z=1 → full cover; centre (cx, cy) as canvas fractions (clamped)."""
    ch, cw = canv.shape[:2]; s = z / k; hw, hh = W / 2 / s, H / 2 / s
    cx = min(max(cx * cw, hw), cw - hw); cy = min(max(cy * ch, hh), ch - hh)
    M = np.float32([[s, 0, W / 2 - s * cx], [0, s, H / 2 - s * cy]])
    return cv2.warpAffine(canv, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32)

def r_photo(sh, t):
    c = cached(("cov", sh["src"]), lambda: cover_canvas(sh["src"]))
    u = ease((t - sh["t0"]) / max(.1, sh["t1"] - sh["t0"]))
    z = sh["z"][0] + (sh["z"][1] - sh["z"][0]) * u
    f = kb(c, z, sh["c0"][0] + (sh["c1"][0] - sh["c0"][0]) * u, sh["c0"][1] + (sh["c1"][1] - sh["c0"][1]) * u)
    if sh.get("dim"): f = f * sh["dim"] + BG * (1 - sh["dim"]) * .5
    return f * VIG

def r_video(sh, t):
    f = reader(sh["src"]).get(round((sh["off"] + t - sh["t0"]) * FPS)).astype(np.float32)
    if sh.get("blur"): f = cv2.GaussianBlur(f, (0, 0), sh["blur"])
    if sh.get("dim"): f = f * sh["dim"] + BG * (1 - sh["dim"]) * .5
    return f * VIG

def r_cam(sh, t):
    k = sh["k"]; f = reader(f"{DG}/cam/seg{k}.mp4").get(round((t - sh["t0"] + LAG.get(k, 0)) * FPS)).astype(np.float32)
    return f * VIG + EMGLOW

def frame_assets(sh):
    def mk():
        im = Image.open(sh["src"]).convert("RGB"); bw, bh = sh["box"]; sc = min(bw / im.width, bh / im.height)
        fg = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
        if sh.get("blurfg"):
            fg = fg.filter(ImageFilter.GaussianBlur(fg.width / 22))
        b = 4; card = Image.new("RGBA", (fg.width + 2 * b, fg.height + 2 * b), GOLD + (255,)); card.paste(fg, (b, b))
        sh_ = Image.new("RGBA", (card.width + 80, card.height + 80), (0, 0, 0, 0)); ImageDraw.Draw(sh_).rectangle([40, 52, 40 + card.width, 52 + card.height], fill=(0, 0, 0, 170))
        sh_ = sh_.filter(ImageFilter.GaussianBlur(18)); sh_.alpha_composite(card, (40, 40))
        bgc = cover_canvas(sh["src"], 1.0).astype(np.float32); bgc = cv2.GaussianBlur(bgc, (0, 0), 40) * .32 + BG * .55
        return arr(sh_), bgc
    return cached(("frame", sh["src"]), mk)
def r_frame(sh, t):
    card, bgc = frame_assets(sh); u = (t - sh["t0"]) / max(.1, sh["t1"] - sh["t0"]); sc = 1.0 + .05 * u
    c = cv2.resize(card, (int(card.shape[1] * sc), int(card.shape[0] * sc)), interpolation=cv2.INTER_LINEAR)
    f = bgc.copy(); over(f, c, W * sh["cx"] - c.shape[1] / 2, H * .47 - c.shape[0] / 2); return f * VIG

# --- document (L&T annexure) ---
DOC_CROP = (180, 772, 1170, 1284); DOC_W = 1180; DOC_X = 650
def doc_assets():
    im = Image.open(img("dc556bef")).convert("RGB").crop(DOC_CROP); sc = DOC_W / im.width
    im = im.resize((DOC_W, int(im.height * sc)), Image.LANCZOS); x0, y0 = DOC_X, (H - im.height) // 2 + 10
    base = BG.copy(); shadow = np.zeros((H, W), np.float32); shadow[y0 + 14:y0 + im.height + 14, x0 + 8:x0 + im.width + 8] = 1
    shadow = cv2.GaussianBlur(shadow, (0, 0), 16)[..., None]; base = base * (1 - .7 * shadow)
    base[y0:y0 + im.height, x0:x0 + im.width] = np.asarray(im, np.float32) * .97
    m = lambda x, y: (x0 + (x - DOC_CROP[0]) * sc, y0 + (y - DOC_CROP[1]) * sc)
    hl = [(*m(594, 830), *m(1152, 864)), (*m(594, 1219), *m(1152, 1253))]
    return base, hl
def r_doc(sh, t):
    base, hl = cached("doc", doc_assets); f = base.copy()
    for (x0, y0, x1, y1), c in zip(hl, (w(204), w(215))):
        p = eout((t - c) / .45)
        if p > 0:
            xa, ya, xb, yb = int(x0), int(y0), int(x0 + (x1 - x0) * p), int(y1)
            f[ya:yb, xa:xb] = f[ya:yb, xa:xb] * .62 + np.array(GOLD, np.float32) * .38
    u = ease((t - sh["t0"]) / (sh["t1"] - sh["t0"])); s = 1.0 + .06 * u; px, py = DOC_X + DOC_W * .55, H * .52
    M = np.float32([[s, 0, px - s * px], [0, s, py - s * py]])
    return cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) * VIG

# --- full-screen graphics ---
def r_bumper(sh, t):
    f = BG.copy(); u = t - sh["t0"]
    put(f, t, ("bnum", sh["num"]), lambda: text_el([(XB, 300, sh["num"], GOLD, 330)]), 300, 330, sh["t0"], 1e9, anim="left", dist=80, fin=.4)
    put(f, t, ("bkick", sh["num"]), lambda: text_el([(XB, 30, sh["kick"], GOLD, 40)]), 760, 380, sh["t0"] + .08, 1e9, anim="up", fin=.3)
    put(f, t, ("btitle", sh["num"]), lambda: text_el([(XB, 92, sh["title"], WHITE, 110)]), 760, 425, sh["t0"] + .14, 1e9, anim="up", fin=.35)
    put(f, t, ("bsub", sh["num"]), lambda: text_el([(SB, 38, sh["sub"], CHAMP, 50)]), 760, 545, sh["t0"] + .24, 1e9, anim="up", fin=.35)
    ln = int(900 * eout(u / .5)); f[620:623, 760:760 + ln] = np.array(GOLD, np.float32)
    return f * VIG

def r_rupee(sh, t):
    f = BG.copy()
    put(f, t, "rp_k", lambda: text_el([(XB, 26, "RUPEE vs US DOLLAR", GOLD, 36), (XB, 64, "₹ per 1 US dollar", WHITE, 80)]), 130, 190, sh["t0"], 1e9)
    def card(lab, val, sub, col, accent):
        im, d = canvas(700, 400); plate(d, 700, 400, r=28, border=accent + (235,))
        d.text((44 * S, 60 * S), lab, font=font(XB, 26), fill=accent, anchor="lm")
        d.text((40 * S, 200 * S), val, font=font(XB, 150), fill=col, anchor="lm")
        d.text((44 * S, 330 * S), sub, font=font(SB, 30), fill=CHAMP, anchor="lm"); return arr(down(im))
    put(f, t, "rp_may", lambda: card("MAY 2026 · RECORD LOW", "₹96.83", "Rupee at its weakest", MUTED, MUTED), 130, 380, w(125), 1e9, anim="scale")
    put(f, t, "rp_dec", lambda: card("TUESDAY, 15 DEC · CLOSE", "₹91.99", "Closed below 92 per dollar", WHITE, GOLD), 1090, 380, w(116), 1e9, anim="scale")
    put(f, t, "rp_chip", lambda: pill("STRONGEST SINCE MARCH", 24, ic="up"), 1090, 800, w(120), 1e9)
    put(f, t, "rp_arrow", lambda: arr(icon("arrow", 120)), 900, 520, w(132) + .1, 1e9, anim="left")
    put(f, t, "rp_diff", lambda: text_el([(XB, 34, "1 dollar now costs ₹4.84 less than in May", GOLD, 50)]), 130, 800, w(132) + .25, 1e9)
    return f * VIG

def r_sting(sh, t):
    f = BG.copy(); u = t - sh["t0"]
    for k, y0 in enumerate((360, 720)):
        p = eout((u - .1 * k) / .9); x1 = int(W * p)
        if x1 > 0: f[y0:y0 + 2, :x1] = np.array(GOLD, np.float32) * .9
    put(f, t, "st_logo", lambda: arr(logo(1000)), W / 2, 440, sh["t0"] + 1.0, 1e9, anim="scale", fin=.35, anchor="c")
    put(f, t, "st_news", lambda: pill("NEWS", 44, h=76, padx=34), W / 2, 640, sh["t0"] + 1.3, 1e9, anim="up", anchor="c")
    put(f, t, "st_date", lambda: text_el([(SB, 30, "WEDNESDAY · 16 DECEMBER 2026", CHAMP, 44)]), W / 2, 770, sh["t0"] + 1.45, 1e9, anim="up", anchor="c")
    p = (u - 1.3) / .7
    if 0 < p < 1: glint(f, p, .5)
    return f * VIG

def r_end(sh, t):
    f = BG.copy()
    put(f, t, "en_logo", lambda: arr(logo(900)), W / 2, 330, sh["t0"] + .1, 1e9, anim="scale", anchor="c")
    put(f, t, "en_news", lambda: pill("NEWS", 40, h=70, padx=32), W / 2, 505, sh["t0"] + .3, 1e9, anchor="c")
    put(f, t, "en_cta", lambda: text_el([(XB, 50, "Join our Telegram channel", WHITE, 66)]), W / 2, 640, sh["t0"] + .5, 1e9, anchor="c")
    put(f, t, "en_cta2", lambda: pill("LINK IN THE DESCRIPTION", 28, h=60, padx=28, ic="down"), W / 2, 735, sh["t0"] + .7, 1e9, anchor="c")
    a = ease((TOTAL - t) / .6); return f * VIG * a

R = dict(photo=r_photo, video=r_video, cam=r_cam, frame=r_frame, doc=r_doc, bumper=r_bumper, rupee=r_rupee, sting=r_sting, end=r_end)

def glint(f, p, strength=.6):
    x0 = -500 + p * (W + .42 * H + 1000); d = (DIAG - x0) / 110
    band = np.exp(-d * d) * math.sin(math.pi * min(max(p, 0), 1)) * strength
    f += band[..., None] * np.array((255, 238, 196), np.float32)

# ======================= overlays =======================
CAM_A_X = 1310; CAM_A_W = 570; CAM_B_X = 90; PY = 150
STORIES = [(w(37), sb(4), "1", "INDIA–US TRADE DEAL"), (w(109), sb(7), "2", "RUPEE BELOW 92"),
           (w(180), sb(11), "3", "BIG TECH BETS ON INDIA'S AI"), (w(255), sb(15), "4", "SCAM ALERT")]
SOURCES = [(w(39), sb(3), "Source: PIB, U.S. Embassy in India"), (w(111), sb(6), "Source: Reuters, Business Standard, PTI"),
           (w(204) - .3, sb(9), "Source: L&T filing to stock exchanges, 14 Dec"), (sa(10), sb(10), "Source: Times of India, Economic Times"),
           (sa(13), sb(14), "Source: Times of India, 15 Dec")]
def full_gfx(t): return any(s["t0"] <= t < s["t1"] and s["kind"] in ("bumper", "sting", "end") for s in SH)

def overlays(f, t):
    show_chrome = sa(1) - .2 <= t < OUTRO_END
    # ---- cold open headlines ----
    if t < STING_AT:
        f[H - 330:] *= np.linspace(1, .25, 330, dtype=np.float32)[:, None, None]
        put(f, t, "co_pill", lambda: pill("TODAY", 24), 110, H - 300, .15, STING_AT - .2)
        put(f, t, "co_h1", lambda: text_el([(XB, 96, "INDIA–US TRADE DEAL", WHITE, 116)]), 104, H - 240, .3, w(9) - .15)
        put(f, t, "co_h2", lambda: text_el([(XB, 96, "THE RUPEE REACTS", WHITE, 116)]), 104, H - 240, w(9) + .05, STING_AT - .15)
        ln = int(700 * eout(t / .6)); f[H - 112:H - 106, 110:110 + ln] = np.array(GOLD, np.float32)
    # ---- chrome: logo bug, date, ticker, story pill, sources ----
    if show_chrome:
        a = ease((t - sa(1) + .2) / .4) * (1 - ease((t - OUTRO_END + .4) / .4))
        over(f, BUG, 40, 34, a); over(f, DATE, W - 40 - DATE.shape[1], 34, a)
        over(f, TFRAME, 0, H - TICK_H, a)
        off = int((t - sa(1)) * TICK_SPEED) % TLEN; vis = W - TICK_LAB - 20
        over(f, TSTRIP[:, off:off + vis], TICK_LAB + 20, H - TICK_H, a)
        if not full_gfx(t):
            for t0, t1, n, title in STORIES:
                put(f, t, ("sp", n), lambda n=n, title=title: pill(f"STORY {n}  ·  {title}", 21, fill=ONYX + (225,), fg=GOLD, h=40), 40, 102, t0, t1, anim="left", dist=20)
            for t0, t1, s in SOURCES:
                put(f, t, ("src", s), lambda s=s: source_tag(s), W - 54, H - TICK_H - 54, t0 + .3, t1 - .1, anchor="r", anim="none")
    # ---- S1 cam A: host lower third + today's stories ----
    put(f, t, "lt_siya", lambda: lower_third("SIYA", "Host · Ganesha Pay News"), 90, H - TICK_H - 190, sa(1) + .35, w(24) + 1.4, anim="left")
    reveal(f, t, "today", lambda n: list_panel("Four stories today", [("arrow", "India–US trade deal"), ("rupee", "Rupee below 92 per dollar"), ("chip", "Big tech bets on India's AI"), ("warn", "₹12 crore gold app scam")], n, width=620, kick="GANESHA PAY NEWS"),
           [w(24) + .1 + .22 * k for k in range(4)], 1240, PY, w(24) - .1, sb(1) - .25)
    # ---- S3 exports + $500 bn ----
    reveal(f, t, "exports", lambda n: list_panel("Lower US tariffs on Indian exports", [("factory", "Textiles"), ("gold", "Gems & jewellery"), ("factory", "Leather"), ("ok", "Toys"), ("ok", "Seafood")], n, width=660, kick="INTERIM TRADE DEAL"),
           [w(60), w(61), w(64), w(65), w(67)], 1180, 150, sa(3) + .1, w(72) - .1)
    put(f, t, "goal", lambda: goal_card(), W / 2, 300, w(72) + .1, sb(3) - .2, anim="scale", anchor="c")
    # ---- S4 cam B: what it means ----
    reveal(f, t, "means", lambda n: list_panel("What it means for you", [("factory", "More orders for Indian factories"), ("people", "More jobs in these sectors"), ("clock", "Final signatures still pending")], n, width=760),
           [w(88), w(94), w(99)], CAM_B_X, PY + 40, sa(4) + .15, sb(4) - .25)
    # ---- S6 behind the move ----
    reveal(f, t, "behind", lambda n: list_panel("Why the rupee got stronger", [("arrow", "The India–US trade deal"), ("up", "Foreign money back in Indian stocks"), ("down", "Cheaper oil")], n, width=820, kick="BEHIND THE MOVE"),
           [w(136), w(139), w(147)], W / 2 - 410, 260, sa(6) + .1, sb(6) - .2)
    # ---- S7 cam A: simple version ----
    reveal(f, t, "simple", lambda n: list_panel("Simple version", [("down", "Imports like fuel and phones: a bit cheaper"), ("dollar", "Dollars sent home from abroad: fewer rupees")], n, width=CAM_A_W),
           [w(151), w(164)], CAM_A_X, PY, sa(7) + .15, sb(7) - .25)
    put(f, t, "remit", lambda: remit_card(), CAM_A_X, 640, w(173), sb(7) - .25, anim="up")
    # ---- S8 / S12 cam B story bumpers ----
    put(f, t, "b3", lambda: side_bumper("03", "STORY THREE", ["Big tech bets", "on India's AI"]), CAM_B_X, 250, sa(8) + .1, sb(8) - .2, anim="left", dist=60)
    put(f, t, "b4", lambda: side_bumper("04", "STORY FOUR · SCAM ALERT", ["₹12 crore lost", "to a fake gold", "trading website"], accent=RED), CAM_B_X, 230, sa(12) + .1, sb(12) - .2, anim="left", dist=60)
    # ---- S9 Nvidia ----
    put(f, t, "nv1", lambda: caption_card("NVIDIA", "Makes the chips that power AI"), 110, H - TICK_H - 250, sa(9) + .2, w(204) - .4, anim="left")
    put(f, t, "nv2", lambda: caption_card("NVIDIA → L&T's AI UNIT", "14.04% stake", "₹218.60 crore"), 80, 330, w(204), sb(9) - .15, anim="left")
    put(f, t, "nv3", lambda: text_el([(SB, 26, "in LTN Compute,", CHAMP, 36), (SB, 26, "L&T's AI computing unit", CHAMP, 36)]), 110, 620, w(204) + .3, sb(9) - .15, anim="left")
    # ---- S10 Google ----
    put(f, t, "gg1", lambda: caption_card("G20 · MIAMI", "Sundar Pichai (Google) meets PM Narendra Modi"), 110, H - TICK_H - 250, sa(10) + .3, w(231) - .35, anim="left")
    put(f, t, "gg2", lambda: caption_card("GOOGLE", "$15 billion AI hub", "Visakhapatnam, Andhra Pradesh"), 110, H - TICK_H - 300, w(231) - .1, sb(10) - .15, anim="left")
    put(f, t, "rep", lambda: text_el([(SB, 18, "Representational image", MUTED, 28)], pad=8, bg=ONYX + (160,), r=8), W - 54, 100, w(231), sb(10) - .1, anim="none", anchor="r")
    # ---- S11 cam A: for India ----
    reveal(f, t, "india", lambda n: list_panel("What it means for India", [("chip", "More data centres"), ("people", "More tech jobs"), ("lang", "AI that works in Indian languages")], n, width=CAM_A_W),
           [w(242), w(245), w(249)], CAM_A_X, PY, sa(11) + .15, sb(11) - .2)
    # ---- S13 scam steps ----
    if sa(13) - .01 <= t < sb(13) + .3:
        put(f, t, "sc_t", lambda: text_el([(XB, 26, "SCAM ALERT", RED, 36), (XB, 60, "How the fake gold app worked", WHITE, 76)]), 110, 175, sa(13) + .05, sb(13) - .1)
        steps = [("link", "WhatsApp link", "To a 'gold trading' website", w(273)), ("phone", "Fake profits", "Balance shown: ₹9.42 crore", w(279)),
                 ("rupee", "Pay to withdraw", "'Income tax' and fees first", w(295)), ("cross", "Money gone", "He never got it back", w(301))]
        for k, (ic, a1, a2, c) in enumerate(steps):
            put(f, t, ("step", k), lambda k=k, ic=ic, a1=a1, a2=a2: step_card(k + 1, ic, a1, a2, RED if k == 3 else GOLD), 110 + k * 430, 400, c, sb(13) - .1, anim="up", dist=40)
            if k: put(f, t, ("sarr", k), lambda: arr(icon("arrow", 44)), 110 + k * 430 - 42, 543, c, sb(13) - .1, anim="left")
    # ---- S14 arrest ----
    put(f, t, "toi", lambda: text_el([(SB, 20, "Accused (face blurred) · Photo: Times of India", MUTED, 30)], pad=8, bg=ONYX + (170,), r=8), W * .27, 742, sa(14) + .2, sb(14) - .1, anchor="c", anim="none")
    reveal(f, t, "arrest", lambda n: list_panel("Arrest in the ₹12 crore scam", [("people", "Company director from Vadodara arrested"), ("rupee", "His firm's account allegedly received the money"), ("warn", "7 people arrested so far")], n, width=820, kick="RAJASTHAN POLICE · SOG"),
           [w(313), w(322), w(326)], 1010, 190, sa(14) + .1, sb(14) - .15)
    # ---- S15 cam A: warning + 1930 ----
    put(f, t, "warn1", lambda: warn_card(), 1200, PY, w(333), sb(15) - .25, anim="left")
    put(f, t, "warn2", lambda: text_el([(XB, 58, "It's a scam.", RED, 70)], pad=22, bg=ONYX + (230,), border=RED + (255,)), 1200, PY + 250, w(345), sb(15) - .25)
    put(f, t, "call", lambda: call_card(), 1200, PY + 400, w(348), sb(15) - .25, anim="scale")
    # ---- S16 cam B: CTA ----
    put(f, t, "q", lambda: text_el([(XB, 26, "YOUR TURN", GOLD, 38), (XB, 54, "Which story surprised", WHITE, 66), (XB, 54, "you most?", WHITE, 66)], pad=30, bg=ONYX + (222,), border=GOLD + (235,), r=24), CAM_B_X, PY + 40, w(361), sb(16) - .2)
    put(f, t, "q2", lambda: pill("TELL ME IN THE COMMENTS", 26, h=58, padx=26, ic="chat"), CAM_B_X, PY + 300, w(366), sb(16) - .2)
    put(f, t, "q3", lambda: tg_card(), CAM_B_X, PY + 410, w(372), sb(16) - .2, anim="scale")

def lower_third(name, role):
    im, d = canvas(720, 140)
    for x in range(720):
        a = int(225 * max(0, 1 - x / 720) ** .6); d.line([(x * S, 0), (x * S, 140 * S)], fill=ONYX + (a,), width=S + 1)
    d.rectangle([0, 0, 8 * S, 140 * S], fill=GOLD)
    d.text((34 * S, 50 * S), name, font=font(XB, 64), fill=WHITE, anchor="lm"); d.text((36 * S, 106 * S), role, font=font(SB, 30), fill=GOLD, anchor="lm")
    return arr(down(im))
def goal_card():
    im, d = canvas(1100, 420); plate(d, 1100, 420, r=30)
    d.text((550 * S, 70 * S), "THE GOAL", font=font(XB, 28), fill=GOLD, anchor="mm")
    d.text((550 * S, 200 * S), "$500 billion", font=font(XB, 140), fill=WHITE, anchor="mm")
    d.text((550 * S, 330 * S), "of India–US trade a year by 2030", font=font(SB, 40), fill=CHAMP, anchor="mm"); return arr(down(im))
def remit_card():
    im, d = canvas(570, 230); plate(d, 570, 230, border=GOLD + (200,))
    d.text((30 * S, 46 * S), "EXAMPLE · $100 SENT HOME", font=font(XB, 22), fill=GOLD, anchor="lm")
    d.text((30 * S, 112 * S), "May:", font=font(SB, 30), fill=MUTED, anchor="lm"); d.text((140 * S, 112 * S), "₹9,683", font=font(XB, 48), fill=MUTED, anchor="lm")
    d.text((30 * S, 176 * S), "Now:", font=font(SB, 30), fill=CHAMP, anchor="lm"); d.text((140 * S, 176 * S), "₹9,199", font=font(XB, 48), fill=WHITE, anchor="lm")
    d.text((540 * S, 176 * S), "market rate", font=font(SB, 22), fill=MUTED, anchor="rm"); return arr(down(im))
def side_bumper(num, kick, lines, accent=GOLD):
    hh = 196 + 80 * len(lines) + 30; im, d = canvas(760, hh); plate(d, 760, hh, r=28, border=accent + (235,))
    d.text((36 * S, 104 * S), num, font=font(XB, 140), fill=accent, anchor="lm"); d.text((250 * S, 104 * S), kick, font=font(XB, 26), fill=accent, anchor="lm")
    d.line([(40 * S, 186 * S), (720 * S, 186 * S)], fill=accent + (120,), width=S)
    for k, l in enumerate(lines): d.text((40 * S, (240 + 80 * k) * S), l, font=font(XB, 62), fill=WHITE, anchor="lm")
    return arr(down(im))
def caption_card(kick, line, big=None):
    rows = [(XB, 24, kick, GOLD, 40), (XB, 44, line, WHITE, 60)] + ([(XB, 64, big, GOLD, 84)] if big else [])
    return text_el(rows, pad=30, bg=ONYX + (226,), border=GOLD + (235,), r=22)
def step_card(n, ic, a1, a2, accent):
    im, d = canvas(390, 330); plate(d, 390, 330, r=24, border=accent + (235,))
    d.ellipse([26 * S, 26 * S, 86 * S, 86 * S], fill=accent); d.text((56 * S, 57 * S), str(n), font=font(XB, 34), fill=ONYX, anchor="mm")
    im.alpha_composite(icon(ic, 78, accent).resize((156, 156)), (286 * S - 156, 20 * S))
    d.text((28 * S, 160 * S), a1, font=font(XB, 40), fill=WHITE, anchor="lm")
    for k, l in enumerate(wrap(a2, font(SB, 28), 334)): d.text((28 * S, (222 + 40 * k) * S), l, font=font(SB, 28), fill=CHAMP, anchor="lm")
    return arr(down(im))
def warn_card():
    im, d = canvas(660, 230); plate(d, 660, 230, r=24, border=RED + (255,))
    im.alpha_composite(icon("warn", 56, RED).resize((112, 112)), (30 * S, 26 * S)); d.text((104 * S, 56 * S), "REMEMBER", font=font(XB, 26), fill=RED, anchor="lm")
    d.text((32 * S, 130 * S), "App asks you to pay", font=font(XB, 48), fill=WHITE, anchor="lm"); d.text((32 * S, 188 * S), "before you can withdraw?", font=font(XB, 48), fill=WHITE, anchor="lm")
    return arr(down(im))
def call_card():
    im, d = canvas(660, 290); plate(d, 660, 290, r=26, fill=GOLD + (250,), border=GOLD + (255,))
    d.text((34 * S, 54 * S), "CYBER CRIME HELPLINE", font=font(XB, 28), fill=ONYX, anchor="lm")
    d.text((30 * S, 150 * S), "Call 1930", font=font(XB, 120), fill=ONYX, anchor="lm")
    d.text((34 * S, 246 * S), "Report within the first hour", font=font(SB, 34), fill=ONYX, anchor="lm"); return arr(down(im))
def tg_card():
    im, d = canvas(760, 200); plate(d, 760, 200, r=26, border=GOLD + (255,))
    im.alpha_composite(icon("plane", 70).resize((140, 140)), (34 * S, 30 * S)); d.text((130 * S, 66 * S), "Join our Telegram channel", font=font(XB, 44), fill=WHITE, anchor="lm")
    d.rounded_rectangle([34 * S, 120 * S, 520 * S, 176 * S], radius=28 * S, fill=GOLD)
    im.alpha_composite(icon("down", 36, ONYX).resize((72, 72)), (52 * S, 130 * S)); d.text((100 * S, 149 * S), "LINK IN THE DESCRIPTION", font=font(XB, 26), fill=ONYX, anchor="lm")
    return arr(down(im))

# ======================= frame assembly =======================
def shot_at(t):
    for k, s in enumerate(SH):
        if s["t0"] <= t < s["t1"]: return k
    return len(SH) - 1
def render(t):
    k = shot_at(t); s = SH[k]; f = R[s["kind"]](s, t)
    # crossfades at boundaries (not cam→cam, not into/out of hard graphics with glint)
    for j in (k - 1, k + 1):
        if 0 <= j < len(SH):
            b = s["t0"] if j < k else s["t1"]; o = SH[j]
            if abs(t - b) < XF / 2 and not (s["kind"] == "cam" and o["kind"] == "cam") and not any(abs(b - g) < .05 for g in GLINT):
                m = .5 + (t - b) / XF if j < k else .5 - (t - b) / XF   # weight of current shot
                if m < 1: f = f * m + R[o["kind"]](o, t if o["t0"] <= t < o["t1"] else (o["t1"] - 1e-3 if j < k else o["t0"])) * (1 - m)
    for g in GLINT:
        if abs(t - g) < .22:
            p = (t - g + .22) / .44; glint(f, p, .55); f *= 1 + .25 * math.exp(-((t - g) / .05) ** 2)
    overlays(f, t)
    return np.clip(f, 0, 255).astype(np.uint8)

# ======================= audio =======================
def build_audio(out):
    import soundfile as sf; sys.path.insert(0, os.path.dirname(__file__)); import news_audio as NA
    SR = 48000; n = int(TOTAL * SR) + SR; mix = np.zeros(n, np.float32)
    vo, sr = sf.read(f"{DG}/voice_full.wav", dtype="float32"); assert sr == SR
    cut = int(STING_AT * SR); mix[:cut] += vo[:cut]; o = int(TT(STING_AT) * SR); mix[o:o + len(vo) - cut] += vo[cut:]
    bed = NA.bed(TOTAL); g = np.full(len(bed), .13, np.float32)
    for a, b, lv in ((STING_AT, sa(1), .42), (OUTRO_END, TOTAL, .40)):
        A, B = int(a * SR), int(b * SR); g[A:B] = lv
    g = np.convolve(g, np.ones(int(.35 * SR)) / int(.35 * SR), "same").astype(np.float32)
    mix[:len(bed)] += bed * g[:len(bed)]
    sfx = {k: sf.read(f"{DG}/work/sfx/{k}.wav", dtype="float32")[0] for k in ("whoosh", "whoosh_down", "hit", "sting", "tick")}
    def add(name, t, v):
        s = sfx[name]; A = int(max(0, t) * SR); mix[A:A + len(s)] += s[:len(mix) - A] * v
    add("sting", STING_AT - .05, .55)
    for gt in GLINT[1:]: add("whoosh", gt - .28, .28)
    add("whoosh_down", OUTRO_END - .2, .3)
    for c in [w(60), w(61), w(64), w(65), w(67), w(88), w(94), w(99), w(136), w(139), w(147), w(151), w(164), w(242), w(245), w(249), w(273), w(279), w(295), w(301), w(313), w(322), w(326)]: add("tick", c, .16)
    for c in [w(116), w(125), w(204), w(215), w(231), w(72) + .1]: add("tick", c, .22)
    add("hit", sa(12) + .05, .3); add("hit", w(348), .22)
    mix = mix[:int(TOTAL * SR)]; pk = np.abs(mix).max(); print("peak", pk)
    sf.write(out, mix / max(1.0, pk / .89), SR, subtype="FLOAT")

# ======================= main =======================
if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "info":
        for s in SH: print(f"{s['t0']:7.2f} {s['t1']:7.2f} {s['kind']:7s} {s.get('k', '')} {os.path.basename(s.get('src', ''))}")
        print("TOTAL", TOTAL, "NF", NF); sys.exit()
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

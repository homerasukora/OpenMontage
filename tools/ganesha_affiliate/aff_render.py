"""YouTube «Ganesha Pay Agent Program» — Noir montage (same look as «Who we are»).
16 voice parts (ElevenLabs, Raj) · Wan 3.0 lip-sync clips (front angle ~70 %, side angle ~30 %) aligned to the clean voice word by word ·
glass panels, Arnold in a circle on full-screen graphic scenes, word subtitles with gold key words, end card.
usage: aff_render.py out.mp4 [--preview t1,t2,... outdir]"""
import sys, json, re, math, subprocess, difflib, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

D = "/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad"
A = f"{D}/aff"
OUT = sys.argv[1]
PREVIEW = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 and sys.argv[2] == "--preview" else None
W, H, FPS = 1920, 1080, 30
SIDE = {"03", "06", "09", "12", "15"}

ns = {}; exec(open("/home/user/OpenMontage/projects/affiliate_videos/agents_jan.py").read().split("t = 0.0")[0], ns)
SCRIPT = [f[0] for f in ns["F"]]

# ---------------- timeline ----------------
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
GAP = 0.12
OFF, CLIPS, RAW = {}, [], []
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
def script_words(i, asr):
    """script spelling with ASR timings (unmatched words interpolated)."""
    sw = SCRIPT[i - 1].replace("—", " ").split()
    aw = asr
    sm = difflib.SequenceMatcher(None, [norm(x) for x in sw], [norm(x["w"]) for x in aw], autojunk=False)
    t = [None] * len(sw)
    for b in sm.get_matching_blocks():
        for k in range(b.size): t[b.a + k] = (aw[b.b + k]["s"], aw[b.b + k]["e"])
    known = [k for k, v in enumerate(t) if v]
    for k in range(len(sw)):
        if t[k] is None:
            lo = max([j for j in known if j < k], default=None); hi = min([j for j in known if j > k], default=None)
            s0 = t[lo][1] if lo is not None else 0.0; s1 = t[hi][0] if hi is not None else aw[-1]["e"]
            n0 = lo if lo is not None else -1; n1 = hi if hi is not None else len(sw)
            f0 = (k - n0) / (n1 - n0); f1 = (k + 1 - n0) / (n1 - n0)
            t[k] = (s0 + (s1 - s0) * f0, s0 + (s1 - s0) * f1)
    return [dict(w=w, s=a, e=b) for w, (a, b) in zip(sw, t)]
tt = 0.0
for i in range(1, 17):
    p = f"{i:02d}"; OFF[p] = tt; d = dur(f"{A}/vo/p{p}.wav")
    mp = json.load(open(f"{A}/maps/p{p}.json"))
    CLIPS.append(dict(f=f"{A}/wan/p{p}.mp4", t0=tt, sec=p, mt=[q[0] for q in mp], mv=[q[1] for q in mp], vd=dur(f"{A}/wan/p{p}.mp4")))
    for w in script_words(i, json.load(open(f"{A}/asr/p{p}.json"))):
        RAW.append(dict(w=w["w"], s=round(tt + w["s"], 3), e=round(tt + w["e"], 3), sec=p))
    tt += d + GAP
SPEECH_END = tt - GAP
for i, c in enumerate(CLIPS): c["t1"] = CLIPS[i + 1]["t0"] if i + 1 < len(CLIPS) else 1e9
HOLD = 3.2
TOTAL = SPEECH_END + HOLD
NF = int(round(TOTAL * FPS))
def END(p): return OFF[f"{int(p) + 1:02d}"] if int(p) < 16 else SPEECH_END

def cue(sec, word, n=1):
    k = 0
    for w in RAW:
        if w["sec"] == sec and re.sub(r"[^\w$%₹]", "", w["w"].lower()).startswith(word.lower()):
            k += 1
            if k == n: return w["s"]
    raise KeyError((sec, word, n))

# ---------------- brand ----------------
ONYX = (10, 11, 10); EMERALD = (15, 61, 46); GOLD = (207, 165, 74); CHAMP = (230, 214, 168); MUTED = (200, 190, 160)
def font(name, size, weight):
    f = ImageFont.truetype(f"{D}/fonts/{name}.ttf", size); f.set_variation_by_name(weight); return f
S = 2
def rgba(img): return np.asarray(img, np.float32)
def over(dst, src, x, y, alpha=1.0):
    if alpha <= 0: return
    h, w = src.shape[:2]
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; a = s[..., 3:] / 255 * alpha
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a
def down(img): return img.resize((img.width // S, img.height // S), Image.LANCZOS)
def ease(x): x = min(max(x, 0.0), 1.0); return x * x * (3 - 2 * x)
def fS(name, size, weight="Bold"): return font(name, size * S, weight.encode())

def icon(kind, px, GOLD=GOLD):
    im = Image.new("RGBA", (px * S, px * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = px * S; lw = max(3, p // 11)
    if kind == "ok":
        d.ellipse([lw, lw, p - lw, p - lw], outline=GOLD, width=lw)
        d.line([(p * .3, p * .52), (p * .45, p * .67), (p * .72, p * .36)], fill=GOLD, width=lw, joint="curve")
    elif kind == "dot": d.ellipse([p * .3, p * .3, p * .7, p * .7], fill=GOLD)
    elif kind == "arrow":
        d.line([(p * .2, p * .5), (p * .78, p * .5)], fill=GOLD, width=lw); d.line([(p * .55, p * .27), (p * .8, p * .5), (p * .55, p * .73)], fill=GOLD, width=lw, joint="curve")
    elif kind == "down":
        d.line([(p * .5, p * .18), (p * .5, p * .8)], fill=GOLD, width=lw); d.line([(p * .27, p * .56), (p * .5, p * .8), (p * .73, p * .56)], fill=GOLD, width=lw, joint="curve")
    elif kind == "up":
        d.line([(p * .5, p * .82), (p * .5, p * .2)], fill=GOLD, width=lw); d.line([(p * .27, p * .44), (p * .5, p * .2), (p * .73, p * .44)], fill=GOLD, width=lw, joint="curve")
    elif kind == "plane":
        d.polygon([(p * .12, p * .48), (p * .88, p * .18), (p * .66, p * .86), (p * .46, p * .62)], outline=GOLD, width=lw)
        d.line([(p * .46, p * .62), (p * .88, p * .18)], fill=GOLD, width=lw)
    elif kind == "cap":
        d.polygon([(p * .08, p * .40), (p * .5, p * .2), (p * .92, p * .40), (p * .5, p * .6)], outline=GOLD, width=lw)
        d.line([(p * .26, p * .5), (p * .26, p * .72)], fill=GOLD, width=lw); d.line([(p * .74, p * .5), (p * .74, p * .72)], fill=GOLD, width=lw)
        d.arc([p * .26, p * .56, p * .74, p * .86], 0, 180, fill=GOLD, width=lw)
    elif kind == "people":
        for cx in (.32, .68):
            d.ellipse([p * (cx - .12), p * .16, p * (cx + .12), p * .40], outline=GOLD, width=lw)
            d.arc([p * (cx - .22), p * .48, p * (cx + .22), p * 1.05], 180, 360, fill=GOLD, width=lw)
    elif kind == "link":
        d.rounded_rectangle([p * .08, p * .36, p * .56, p * .64], radius=p * .14, outline=GOLD, width=lw)
        d.rounded_rectangle([p * .44, p * .36, p * .92, p * .64], radius=p * .14, outline=GOLD, width=lw)
    elif kind == "mail":
        d.rounded_rectangle([p * .1, p * .24, p * .9, p * .76], radius=p * .06, outline=GOLD, width=lw)
        d.line([(p * .12, p * .28), (p * .5, p * .56), (p * .88, p * .28)], fill=GOLD, width=lw, joint="curve")
    elif kind == "chat":
        d.rounded_rectangle([p * .1, p * .16, p * .9, p * .7], radius=p * .14, outline=GOLD, width=lw)
        d.polygon([(p * .28, p * .7), (p * .26, p * .9), (p * .46, p * .7)], fill=GOLD)
    return down(im)

def panel(title, items, n, width=720, title_icon=None, sub=None):
    pad, row_h, gap, th = 34, 88, 14, 76 + (40 if sub else 0)
    hgt = pad + th + 10 + max(n, 0) * (row_h + gap) + pad - (gap if n else 10)
    im = Image.new("RGBA", (width * S, hgt * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, width * S - 1, hgt * S - 1], radius=28 * S, fill=ONYX + (214,), outline=GOLD + (230,), width=2 * S)
    x = pad
    if title_icon:
        im.alpha_composite(icon(title_icon, 54).resize((54 * S, 54 * S)), (pad * S, (pad + 8) * S)); x += 70
    d.text((x * S, (pad + 4) * S), title, font=fS("Cormorant", 54, "SemiBold"), fill=CHAMP)
    if sub: d.text((pad * S, (pad + 74) * S), sub, font=fS("Manrope", 28, "Medium"), fill=GOLD)
    fi = fS("Manrope", 37, "SemiBold"); y = pad + th + 10
    for i, (ic, t) in enumerate(items):
        if i < n:
            d.rounded_rectangle([pad * S, y * S, (width - pad) * S, (y + row_h) * S], radius=18 * S, fill=EMERALD + (150,), outline=GOLD + (90,), width=S)
            im.alpha_composite(icon(ic, 46).resize((46 * S, 46 * S)), ((pad + 20) * S, (y + 21) * S))
            d.text(((pad + 84) * S, (y + 44) * S), t, font=fi, fill=CHAMP, anchor="lm")
        y += row_h + gap
    return rgba(down(im))
PANEL_CACHE = {}
def draw_panel(img, t, spec, x=None, y=150):
    width = spec.get("width", 720)
    if x is None: x = W - width - 60
    t_in, t_out = spec["t_in"], spec["t_out"]
    if not (t_in - .01 <= t < t_out + .3): return
    a = ease((t - t_in) / .3) * (1 - ease((t - t_out) / .3))
    n = sum(1 for c in spec["cues"] if t >= c)
    kw = {k: v for k, v in spec.items() if k in ("width", "title_icon", "sub")}
    def st(n):
        k = (spec["key"], n)
        if k not in PANEL_CACHE: PANEL_CACHE[k] = panel(spec["title"], spec["items"], n, **kw)
        return PANEL_CACHE[k]
    dx = int(40 * (1 - ease((t - t_in) / .35)))
    if n > 0 and t - spec["cues"][n - 1] < .25:
        f = ease((t - spec["cues"][n - 1]) / .25)
        over(img, st(n - 1), x + dx, y, a * (1 - f)); over(img, st(n), x + dx, y, a * f)
    else: over(img, st(n), x + dx, y, a)

def pill(text, ic=None, fill=ONYX + (220,), border=GOLD, fg=CHAMP, size=34, padx=30, h=76, weight="Bold"):
    fs = fS("Manrope", size, weight)
    tw = int(fs.getlength(text) / S); icw = int(h * .68) if ic else 0
    w = tw + 2 * padx + icw
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, h * S - 1], radius=h * S // 2, fill=fill, outline=border + (240,), width=2 * S)
    if ic:
        q = int(h * .53); im.alpha_composite(icon(ic, q, GOLD=fg if fill[:3] == GOLD else GOLD).resize((q * S, q * S)), (padx * S, (h - q) // 2 * S))
    d.text(((padx + icw) * S, (h // 2) * S), text, font=fs, fill=fg, anchor="lm")
    return rgba(down(im))
PILL_CACHE = {}
def draw_pill(img, t, key, text, x, y, t_in, t_out, ic=None, center=False, **kw):
    if not (t_in - .01 <= t < t_out + .3): return
    if key not in PILL_CACHE: PILL_CACHE[key] = pill(text, ic, **kw)
    p = PILL_CACHE[key]; a = ease((t - t_in) / .3) * (1 - ease((t - t_out) / .3))
    if center: x = x - p.shape[1] // 2
    over(img, p, x, y + int(16 * (1 - ease((t - t_in) / .3))), a)

def card(lines, w, h, border=GOLD, fill=EMERALD + (235,), icons=()):
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, h * S - 1], radius=26 * S, fill=fill, outline=border + (240,), width=2 * S)
    for fn, sz, wt, txt, col, fy in lines:
        d.text((w * S // 2, int(h * S * fy)), txt, font=fS(fn, sz, wt), fill=col, anchor="mm", features=["lnum"] if fn == "Cormorant" else None)
    for kind, px, ix, iy in icons: im.alpha_composite(icon(kind, px).resize((px * S, px * S)), (ix * S, iy * S))
    return rgba(down(im))
CARD_CACHE = {}
def draw_card(img, t, key, lines, x, y, w, h, t_in, t_out, **kw):
    if not (t_in - .01 <= t < t_out + .3): return
    if key not in CARD_CACHE: CARD_CACHE[key] = card(lines, w, h, **kw)
    a = ease((t - t_in) / .35) * (1 - ease((t - t_out) / .3)); sc = .92 + .08 * ease((t - t_in) / .35)
    c = CARD_CACHE[key]
    if sc < .999:
        c = cv2.resize(c, (int(w * sc), int(h * sc)), interpolation=cv2.INTER_AREA); x += (w - c.shape[1]) // 2; y += (h - c.shape[0]) // 2
    over(img, c, x, y, a)
def fade_in(img, layer, x, y, t, t_in, t_out, slide=30):
    if not (t_in - .01 <= t < t_out + .3): return
    a = ease((t - t_in) / .4) * (1 - ease((t - t_out) / .3))
    over(img, layer, x, y + int(slide * (1 - ease((t - t_in) / .4))), a)

# ---------------- background, logo ----------------
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r = np.sqrt(((xx - W * .55) / (W * .62)) ** 2 + ((yy - H * .45) / (H * .8)) ** 2)
GLOW = np.clip(1 - r, 0, 1) ** 1.8
FS_BG = (np.array(ONYX, np.float32) + GLOW[..., None] * (np.array(EMERALD, np.float32) * 1.5 - np.array(ONYX, np.float32)))
_lines = Image.new("L", (W, H), 0); _d = ImageDraw.Draw(_lines)
for i in range(9): _d.line([(0, 160 + i * 100), (W, 160 + i * 100)], fill=10)
FS_BG = FS_BG + np.asarray(_lines, np.float32)[..., None] / 255 * np.array(GOLD, np.float32) * .5
DITHER = np.random.default_rng(3).uniform(-1, 1, (H, W, 1)).astype(np.float32)
_wm = Image.open(f"{D}/ganesha_wordmark_noir.png").convert("RGBA")
_wm = _wm.resize((250, round(_wm.height * 250 / _wm.width)), Image.LANCZOS)
LOGO = rgba(_wm)
_pl = Image.new("RGBA", ((250 + 48) * S, (_wm.height + 36) * S), (0, 0, 0, 0))
ImageDraw.Draw(_pl).rounded_rectangle([0, 0, _pl.width - 1, _pl.height - 1], radius=20 * S, fill=ONYX + (205,))
LOGO_PLATE = rgba(down(_pl))
def draw_logo(img, fullscreen):
    if not fullscreen: over(img, LOGO_PLATE, 40, 36)
    over(img, LOGO, 64, 54)
GRAD = np.clip((yy[..., None] - H * .68) / (H * .32), 0, 1) ** 1.4 * .62

# ---------------- subtitles ----------------
NUM = {"five": "5", "twelve": "12", "two": "2"}
def merge(ws):
    out, i = [], 0
    def take(n, txt):
        nonlocal i
        out.append(dict(w=txt, s=ws[i]["s"], e=ws[i + n - 1]["e"])); i += n
    while i < len(ws):
        w = [x["w"] for x in ws[i:i + 3]] + [""] * 3
        low = [re.sub(r"[.,?:]+$", "", x.lower()) for x in w]
        tail = lambda k: re.search(r"[.,?:]*$", w[k]).group(0)
        if low[0] == "five" and low[1] == "percent": take(2, "5%" + tail(1)); continue
        if low[0] == "three" and low[1] == "thousand": take(2, "3,000" + tail(1)); continue
        if low[0] == "twenty-four" and low[1] == "seven": take(2, "24/7" + tail(1)); continue
        x = w[0]; base = re.sub(r"[.,?:]+$", "", x)
        if base.lower() in NUM and base.lower() != "two": x = NUM[base.lower()] + x[len(base):]
        take(1, x)
    return out
WORDS = merge(RAW)
SMALL = {"a", "an", "the", "to", "of", "and", "with", "by", "on", "in", "it", "is", "you", "your", "for", "who", "can", "are", "as", "from", "at", "do", "our"}
def chunks(ws):
    cl = lambda w: re.sub(r"[.,:;?]+$", "", w["w"]).lower()
    out, cur = [], []
    for i, w in enumerate(ws):
        cur.append(w); nxt = ws[i + 1] if i + 1 < len(ws) else None
        hard = nxt is None or re.search(r"[.,:;?]$", w["w"]) or nxt["s"] - w["e"] > .25
        content = sum(cl(c) not in SMALL for c in cur)
        soft = content >= 2 or len(cur) >= 4 or (nxt and sum(len(c["w"]) + 1 for c in cur) + len(nxt["w"]) > 24)
        if hard: out.append(cur); cur = []
        elif soft:
            carry = []
            while len(cur) > 1 and cl(cur[-1]) in SMALL: carry.insert(0, cur.pop())
            out.append(cur); cur = carry
    res = []
    for i, c in enumerate(out):
        s0 = c[0]["s"]; nx = out[i + 1][0]["s"] if i + 1 < len(out) else 1e9
        e0 = min(max(min(c[-1]["e"], c[-1]["s"] + .9), s0 + .35), nx)
        res.append((s0, e0, [re.sub(r"[.,:;]+$", "", x["w"]) for x in c]))
    return res
SUBS = chunks(WORDS)
KEY = re.compile(r"^(\d+%|\d[\d,/]*|P2P\??|PayIns?|PayOuts?|UPI|commission|dashboard|manager|Academy|merchant|agent|team|traders?|link|"
                 r"Ganesha|Pay|income|exam|Telegram|WhatsApp|description|support)$", re.I)
_sub_cache = {}
def sub_layer(ws):
    key = " ".join(ws)
    if key not in _sub_cache:
        f = fS("Manrope", 54, "Bold")
        sp = f.getlength(" "); widths = [f.getlength(w) for w in ws]; tw = int(sum(widths) + sp * (len(ws) - 1))
        pad = 30 * S; hh = 54 * S + 2 * pad + 20 * S
        m = Image.new("L", (tw + 2 * pad, hh), 0); col = Image.new("RGB", m.size, CHAMP)
        dm = ImageDraw.Draw(m); dc = ImageDraw.Draw(col); x = pad
        for w, wd in zip(ws, widths):
            dm.text((x, pad), w, font=f, fill=255); dc.text((x, pad), w, font=f, fill=GOLD if KEY.match(w.rstrip("?")) else CHAMP); x += wd + sp
        mm = np.asarray(m, np.float32) / 255
        sh = np.roll(np.asarray(m.filter(ImageFilter.GaussianBlur(9 * S)), np.float32) / 255, 3 * S, axis=0)
        a = np.clip(mm + sh * (1 - mm), 0, 1)
        rgb = np.asarray(col, np.float32) * (mm / np.maximum(a, 1e-4))[..., None]
        _sub_cache[key] = rgba(down(Image.fromarray(np.dstack([rgb.clip(0, 255), a * 255]).astype(np.uint8), "RGBA")))
    return _sub_cache[key]
def draw_subs(img, t):
    for s0, e0, ws in SUBS:
        if s0 <= t < e0:
            L = sub_layer(ws); h, w = L.shape[:2]
            over(img, L, (W - w) // 2, 1000 - h // 2 - 8, min(1, (t - s0) / .1 + .35)); return

# ---------------- video ----------------
class Reader:
    def __init__(self, src, w, h, t0=0.0):
        self.w, self.h = w, h
        self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{t0:.3f}", "-i", src, "-vf", f"fps={FPS},scale={w}:{h}:flags=lanczos",
                                   "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        self.last = np.zeros((h, w, 3), np.uint8)
    def next(self):
        b = self.p.stdout.read(self.w * self.h * 3)
        if len(b) == self.w * self.h * 3: self.last = np.frombuffer(b, np.uint8).reshape(self.h, self.w, 3)
        return self.last
class SeqReader(Reader):
    def __init__(self, src):
        super().__init__(src, W, H); self.i = -1; self.a = self.b = None
    def get(self, fi):
        need = int(math.floor(fi)) + 1
        while self.i < need:
            nf = self.next().astype(np.float32); self.a = nf if self.b is None else self.b; self.b = nf; self.i += 1
        fr = fi - (self.i - 1)
        if fr <= 0.02 or self.a is None: return self.a if self.a is not None else self.b
        if fr >= .98: return self.b
        return self.a * (1 - fr) + self.b * fr
def clip_time(c, tl):
    mt, mv = c["mt"], c["mv"]
    if tl <= mt[0]: v = mv[0] - (mt[0] - tl)
    elif tl >= mt[-1]: v = mv[-1] + (tl - mt[-1])
    else: v = float(np.interp(tl, mt, mv))
    return min(max(v, 0.0), c["vd"] - 1.5 / FPS)
def cam_view(frame, mode):
    if mode == "full": return frame.astype(np.float32)
    if mode == "punch": x0, y0, cw = 150, 40, 1670
    else: x0, y0, cw = 384, 60, 1536
    ch = int(cw * 9 / 16)
    return cv2.resize(np.ascontiguousarray(frame[y0:y0 + ch, x0:x0 + cw]), (W, H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
CIRCLE_D = 400
_cm = Image.new("L", (CIRCLE_D * S, CIRCLE_D * S), 0); ImageDraw.Draw(_cm).ellipse([0, 0, CIRCLE_D * S - 1, CIRCLE_D * S - 1], fill=255)
CMASK = np.asarray(_cm.resize((CIRCLE_D, CIRCLE_D), Image.LANCZOS), np.float32)[..., None] / 255
_ring = Image.new("RGBA", ((CIRCLE_D + 16) * S, (CIRCLE_D + 16) * S), (0, 0, 0, 0))
ImageDraw.Draw(_ring).ellipse([2 * S, 2 * S, (CIRCLE_D + 14) * S, (CIRCLE_D + 14) * S], outline=GOLD, width=4 * S)
RING = rgba(down(_ring))
HEAD = {"front": (960, 300), "side": (940, 260)}
def draw_circle(img, frame, cx, cy, side_angle=False, a=1.0):
    hx, hy = HEAD["side" if side_angle else "front"]; side = 680; x0, y0 = hx - side // 2, max(0, hy - 300)
    crop = cv2.resize(np.ascontiguousarray(frame[y0:y0 + side, x0:x0 + side]), (CIRCLE_D, CIRCLE_D), interpolation=cv2.INTER_AREA).astype(np.float32)
    x, y = cx - CIRCLE_D // 2, cy - CIRCLE_D // 2
    reg = img[y:y + CIRCLE_D, x:x + CIRCLE_D]; m = CMASK * a
    img[y:y + CIRCLE_D, x:x + CIRCLE_D] = reg * (1 - m) + crop * m
    over(img, RING, x - 8, y - 8, a)

# ---------------- custom graphics ----------------
def chat_card(n):
    msgs = ["How do I start with P2P?", "Bro, how do you earn with P2P?", "Which platform is safe?"]
    w, hgt = 640, 120 + 3 * 118
    im = Image.new("RGBA", (w * S, hgt * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, hgt * S - 1], radius=30 * S, fill=ONYX + (220,), outline=GOLD + (230,), width=2 * S)
    im.alpha_composite(icon("chat", 48).resize((48 * S, 48 * S)), (34 * S, 30 * S))
    d.text((100 * S, 54 * S), "Your Telegram group", font=fS("Manrope", 32, "Bold"), fill=CHAMP, anchor="lm")
    f = fS("Manrope", 32, "SemiBold"); y = 110
    for k, m in enumerate(msgs[:n]):
        tw = int(f.getlength(m) / S) + 56
        d.rounded_rectangle([34 * S, y * S, (34 + tw) * S, (y + 92) * S], radius=26 * S, fill=EMERALD + (200,), outline=GOLD + (90,), width=S)
        d.text((62 * S, (y + 46) * S), m, font=f, fill=CHAMP, anchor="lm"); y += 118
    return rgba(down(im))
CHAT = {}
def bars_img(n):
    w, hgt = 1080, 560
    im = Image.new("RGBA", (w * S, hgt * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, hgt * S - 1], radius=30 * S, fill=ONYX + (214,), outline=GOLD + (230,), width=2 * S)
    base, bw, gap, x = 470, 120, 50, 90
    for k in range(6):
        if k >= n: break
        bh = 60 + k * 62
        d.rounded_rectangle([x * S, (base - bh) * S, (x + bw) * S, base * S], radius=14 * S, fill=EMERALD + (230,), outline=GOLD + (200,), width=2 * S)
        for j in range(k + 1):
            cx, cy = x + bw // 2, base - bh - 30 - 0
        ppl = icon("people", 44); im.alpha_composite(ppl.resize((44 * S, 44 * S)), ((x + bw // 2 - 22) * S, (base - bh - 56) * S))
        x += bw + gap
    d.line([(70 * S, (base + 2) * S), ((w - 70) * S, (base + 2) * S)], fill=GOLD + (160,), width=2 * S)
    d.text((90 * S, (base + 44) * S), "More active traders", font=fS("Manrope", 30, "SemiBold"), fill=MUTED, anchor="lm")
    im.alpha_composite(icon("up", 56).resize((56 * S, 56 * S)), ((w - 330) * S, 40 * S))
    d.text(((w - 260) * S, 68 * S), "Your income", font=fS("Manrope", 34, "Bold"), fill=GOLD, anchor="lm")
    return rgba(down(im))
BARS = {}
def dash_img(rows_on):
    w, hgt = 1160, 620
    im = Image.new("RGBA", (w * S, hgt * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, hgt * S - 1], radius=30 * S, fill=ONYX + (232,), outline=GOLD + (230,), width=2 * S)
    d.text((40 * S, 56 * S), "Agent dashboard", font=fS("Cormorant", 52, "SemiBold"), fill=CHAMP, anchor="lm")
    d.line([(36 * S, 104 * S), ((w - 36) * S, 104 * S)], fill=GOLD + (120,), width=S)
    fh = fS("Manrope", 24, "Bold"); fr = fS("Manrope", 28, "SemiBold")
    for x, txt in ((40, "TRADER"), (300, "STATUS"), (480, "ACTIVITY")): d.text((x * S, 134 * S), txt, font=fh, fill=MUTED, anchor="lm")
    acts = [.82, .64, .91, .47, .73]
    for k in range(rows_on):
        y = 180 + k * 78
        d.rounded_rectangle([30 * S, (y - 30) * S, 760 * S, (y + 30) * S], radius=14 * S, fill=EMERALD + (120,))
        d.text((40 * S, y * S), f"Trader {k + 1:02d}", font=fr, fill=CHAMP, anchor="lm")
        d.ellipse([300 * S, (y - 9) * S, 318 * S, (y + 9) * S], fill=GOLD); d.text((330 * S, y * S), "Active", font=fr, fill=CHAMP, anchor="lm")
        d.rounded_rectangle([480 * S, (y - 10) * S, 730 * S, (y + 10) * S], radius=10 * S, fill=(40, 52, 45))
        d.rounded_rectangle([480 * S, (y - 10) * S, int((480 + 250 * acts[k]) * S), (y + 10) * S], radius=10 * S, fill=GOLD)
    if rows_on >= 5:
        d.rounded_rectangle([800 * S, 130 * S, (w - 30) * S, 560 * S], radius=22 * S, fill=EMERALD + (200,), outline=GOLD + (200,), width=2 * S)
        d.text((830 * S, 176 * S), "Your income", font=fS("Manrope", 30, "Bold"), fill=GOLD, anchor="lm")
        pts = [(840, 500), (880, 470), (920, 480), (960, 420), (1000, 430), (1040, 360), (1090, 330)]
        d.line([(x * S, y * S) for x, y in pts], fill=GOLD, width=5 * S, joint="curve")
        d.text((830 * S, 240 * S), "Grows with your team", font=fS("Manrope", 24, "SemiBold"), fill=MUTED, anchor="lm")
    return rgba(down(im))
DASH = {}

# ---------------- end card ----------------
_lb = Image.open(f"{D}/ganesha_wordmark_noir.png").convert("RGBA"); _lb = _lb.resize((440, round(_lb.height * 440 / _lb.width)), Image.LANCZOS)
END_LOGO = rgba(_lb)
END_B = card([("Manrope", 30, "Bold", "ASK ABOUT YOUR AGENT COMMISSION", GOLD, .30), ("Manrope", 52, "Bold", "Message our manager", CHAMP, .64)], 860, 190, icons=[("plane", 64, 44, 63)])
END_LINK = pill("Link in the description", ic="down", fill=GOLD + (255,), border=GOLD, fg=ONYX, size=44, h=100, padx=46)

# ---------------- scene plan ----------------
o = OFF; side = lambda p: p in SIDE
P09_FS = o["09"]
def mode_at(t):
    """(fullscreen?, camera mode) per part."""
    p = max(k for k in o if o[k] <= t + 1e-6)
    return {"01": (False, "left"), "02": (False, "punch"), "03": (False, "left"), "04": (True, None), "05": (True, None),
            "06": (False, "left"), "07": (True, None), "08": (False, "left"), "09": (True, None), "10": (True, None),
            "11": (False, "left"), "12": (True, None), "13": (True, None), "14": (False, "punch"), "15": (False, "full"),
            "16": (True, None)}[p]

def scene_fs(img, t, frame, p):
    sd = side(p)
    if p == "04":                                                    # merchant -> trader -> commission
        draw_circle(img, frame, 300, 560, sd); e = END("04") - .2
        draw_pill(img, t, "p4_t", "How the platform works", 1200, 130, o["04"] + .05, e, center=True, size=38, h=84)
        bx, by, bw, bh, gx = 600, 330, 360, 230, 60
        nodes = [("Merchant", "payment request", "verified merchant", cue("04", "merchant")),
                 ("Trader", "own business account", "UPI payments", cue("04", "business")),
                 ("Commission", "on every operation", "completed = paid", cue("04", "commission"))]
        for k, (a1, a2, a3, c) in enumerate(nodes):
            draw_card(img, t, f"p4n{k}", [("Cormorant", 60, "SemiBold", a1, GOLD, .30), ("Manrope", 32, "Bold", a2, CHAMP, .58), ("Manrope", 26, "Medium", a3, MUTED, .80)],
                      bx + k * (bw + gx), by, bw, bh, c, e)
            if k: fade_in(img, rgba(icon("arrow", 52)), bx + k * (bw + gx) - gx + 4, by + bh // 2 - 26, t, c, e, slide=0)
    elif p == "05":                                                  # where agents find traders
        draw_circle(img, frame, 300, 560, sd); e = END("05") - .2
        draw_pill(img, t, "p5_t", "Your job as an agent", 1200, 130, o["05"] + .05, e, center=True, ic="people", size=38, h=84)
        draw_panel(img, t, dict(key="p5", title="Find traders", title_icon="people", t_in=cue("05", "find") - .05, t_out=e, width=1100,
                                items=[("dot", "Friends and colleagues"), ("chat", "Telegram and WhatsApp groups"), ("ok", "Your own audience")],
                                cues=[cue("05", "friends"), cue("05", "telegram"), cue("05", "own")]), x=640, y=270)
    elif p == "07":                                                  # onboarding path
        draw_circle(img, frame, 300, 560, sd); e = END("07") - .2
        draw_pill(img, t, "p7_t", "Ganesha Pay Academy", 1210, 110, o["07"] + .05, e, center=True, ic="cap", size=44, h=100)
        draw_panel(img, t, dict(key="p7", title="Onboarding", title_icon="cap", t_in=o["07"] + .1, t_out=e, width=1140,
                                items=[("cap", "12 video modules"), ("ok", "A test after each one"), ("ok", "Final exam"), ("arrow", "Access to the working dashboard")],
                                cues=[cue("07", "twelve"), cue("07", "tests"), cue("07", "final"), cue("07", "access")]), x=640, y=250)
    elif p in ("09", "10"):                                          # agent commission up to 5 %
        draw_circle(img, frame, 300, 560, sd); e = END("10") - .2
        draw_pill(img, t, "p9_q", "What do you earn?", 1210, 110, P09_FS + .05, e, center=True, size=44, h=100)
        draw_card(img, t, "p9_c", [("Manrope", 40, "Bold", "Agent commission", CHAMP, .2), ("Manrope", 170, "Bold", "up to 5%*", GOLD, .56),
                                   ("Manrope", 30, "Medium", "on your traders' operations", MUTED, .88)],
                  720, 250, 980, 440, cue("09", "agent"), e)
        draw_card(img, t, "p10_n", [("Manrope", 32, "SemiBold", "*Exact rate depends on your format and team size.", CHAMP, .36),
                                    ("Manrope", 32, "SemiBold", "Your manager confirms it before you start.", GOLD, .68)],
                  720, 730, 980, 130, cue("10", "exact"), e, fill=ONYX + (232,))
    elif p == "12":                                                  # more traders -> higher income
        draw_circle(img, frame, 300, 560, sd); e = END("12") - .2
        draw_pill(img, t, "p12_t", "More active traders → higher income", 1200, 110, o["12"] + .05, e, center=True, size=38, h=84)
        n = min(6, 1 + int(max(0, t - o["12"] - .2) / ((END("12") - o["12"] - 1.2) / 5)))
        if n not in BARS: BARS[n] = bars_img(n)
        fade_in(img, BARS[n], 660, 230, t, o["12"] + .1, e, slide=20)
    elif p == "13":                                                  # agent dashboard mock-up
        draw_circle(img, frame, 300, 560, sd); e = END("13") - .2
        n = 0
        for k, c in enumerate([cue("13", "dashboard"), cue("13", "every"), cue("13", "trader"), cue("13", "activity"), cue("13", "income")]):
            if t >= c: n = k + 1
        n = max(1, n)
        if n not in DASH: DASH[n] = dash_img(n)
        fade_in(img, DASH[n], 640, 170, t, o["13"] + .05, e, slide=20)
    elif p == "16":                                                  # end card
        a = ease((t - o["16"]) / .4)
        if t < SPEECH_END + .3: draw_circle(img, frame, 300, 560, sd, a=a * (1 - ease((t - SPEECH_END) / .3)))
        gx = 1180
        over(img, END_LOGO, gx - END_LOGO.shape[1] // 2, 180, a)
        b = ease((t - cue("16", "message")) / .35)
        over(img, END_B, gx - END_B.shape[1] // 2, 370 + int(20 * (1 - b)), b)
        lk = ease((t - o["16"] - .1) / .35)
        over(img, END_LINK, gx - END_LINK.shape[1] // 2, 610, lk)

def cam_overlays(img, t, p):
    e = END(p) - .2
    if p == "01":
        n = sum(1 for c in (o["01"] + .3, cue("01", "asks"), cue("01", "earn")) if t >= c)
        wq = cue("01", "what")
        if n and t < wq + .3:
            if n not in CHAT: CHAT[n] = chat_card(n)
            fade_in(img, CHAT[n], 1220, 160, t, o["01"] + .2, wq, slide=20)
        draw_pill(img, t, "p1_team", "Your network → your team", 1240, 420, wq + .1, e, ic="people", size=40, h=92)
    elif p == "02":
        draw_card(img, t, "lt", [("Cormorant", 64, "SemiBold", "Arnold", GOLD, .38), ("Manrope", 30, "SemiBold", "Manager · Ganesha Pay", CHAMP, .74)],
                  80, 700, 480, 150, o["02"] + .2, cue("02", "minutes") + .6, fill=ONYX + (225,))
        draw_pill(img, t, "p2_prog", "Agent program", 1560, 640, cue("02", "agent"), e, ic="people", size=32, h=72)
    elif p == "03":
        draw_pill(img, t, "p3_t", "P2P processing in India", 1180, 230, cue("03", "p2p"), e, ic="ok", size=38, h=88)
        draw_card(img, t, "p3_y", [("Manrope", 96, "Bold", "5+", GOLD, .42), ("Manrope", 30, "SemiBold", "years on the market", CHAMP, .78)], 1180, 360, 330, 220, cue("03", "more"), e)
        draw_card(img, t, "p3_t2", [("Manrope", 96, "Bold", "3,000+", GOLD, .42), ("Manrope", 30, "SemiBold", "traders", CHAMP, .78)], 1530, 360, 330, 220, cue("03", "over"), e)
    elif p == "06":
        items = [("Your link", "link", cue("06", "share")), ("Sign up with email", "mail", cue("06", "email")), ("Ganesha Pay Academy", "cap", cue("06", "academy") - .4)]
        for k, (txt, ic, c) in enumerate(items):
            draw_pill(img, t, f"p6_{k}", txt, 1200, 250 + k * 130, c, e, ic=ic, size=40, h=96)
            if k: fade_in(img, rgba(icon("down", 40)), 1240, 250 + k * 130 - 40, t, c, e, slide=0)
    elif p == "08":
        draw_panel(img, t, dict(key="p8", title="On our side", title_icon="ok", t_in=o["08"] + .2, t_out=e, width=640,
                                items=[("cap", "Training"), ("ok", "Onboarding"), ("chat", "Support 24/7")],
                                cues=[cue("08", "training"), cue("08", "onboarding"), cue("08", "support")]), y=170)
    elif p == "11":
        draw_card(img, t, "p11_c", [("Cormorant", 64, "SemiBold", "Lifetime", GOLD, .34), ("Manrope", 32, "SemiBold", "while your traders stay active", CHAMP, .72)],
                  1200, 180, 640, 200, o["11"] + .1, e)
        mc = [cue("11", "month", 1), cue("11", "month", 2) - .3, cue("11", "month", 2) + .3]
        for k, c in enumerate(mc):
            draw_pill(img, t, f"p11_m{k}", f"Month {k + 1}", 1200 + k * 215, 420, c, e, ic="ok", size=30, h=70)
    elif p == "14":
        draw_pill(img, t, "p14_a", "Simple", 1520, 590, cue("14", "simple"), e, ic="ok", size=34, h=76)
        draw_pill(img, t, "p14_b", "Transparent", 1520, 686, cue("14", "transparent"), e, ic="ok", size=34, h=76)
    elif p == "15":
        draw_pill(img, t, "p15", "Build your own team", 1350, 300, cue("15", "own"), e, ic="people", size=42, h=100)

# ---------------- render ----------------
def frame_at(t, frame):
    p = max(k for k in o if o[k] <= t + 1e-6)
    fs, cm = mode_at(t)
    if fs:
        img = FS_BG.copy(); scene_fs(img, t, frame, p)
    else:
        img = cam_view(frame, cm) * (1 - GRAD)
        cam_overlays(img, t, p)
    draw_logo(img, fs)
    if t < SPEECH_END + .05 and p != "16": draw_subs(img, t)
    return img, (fs, cm, p if not fs else "fs")

def main():
    enc = None
    if not PREVIEW:
        enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", OUT], stdin=subprocess.PIPE)
    targets = sorted(int(round(x * FPS)) for x in PREVIEW) if PREVIEW else None
    ci, rd = -1, None; prev_img = prev_sig = fade_from = None; fade_t0 = -1
    for j in range(NF):
        t = j / FPS
        k = max(i for i, c in enumerate(CLIPS) if c["t0"] <= t + 1e-6)
        if targets is not None:
            if j not in targets:
                if j > max(targets): break
                continue
            c = CLIPS[k]; rr = Reader(c["f"], W, H, t0=clip_time(c, t - c["t0"])); frame = rr.next(); rr.p.kill()
        else:
            if k != ci: ci = k; rd = SeqReader(CLIPS[k]["f"])
            frame = rd.get(clip_time(CLIPS[k], t - CLIPS[k]["t0"]) * FPS)
        img, sig = frame_at(t, frame)
        if targets is None:
            if prev_sig is not None and sig != prev_sig: fade_from, fade_t0 = prev_img, t
            if fade_from is not None and t - fade_t0 < .24:
                q = ease((t - fade_t0) / .24); img = fade_from * (1 - q) + img * q
            prev_img, prev_sig = img, sig
        out = (img + DITHER).clip(0, 255).astype(np.uint8)
        if enc: enc.stdin.write(out.tobytes())
        else: Image.fromarray(out).save(f"{sys.argv[4] if len(sys.argv) > 4 else OUT}/f{t:07.2f}.png")
        if j % 300 == 0: print(j, NF, flush=True)
    if enc: enc.stdin.close(); enc.wait()

if __name__ == "__main__":
    print("parts", {k: round(v, 2) for k, v in OFF.items()}, "speech end", round(SPEECH_END, 2), "total", round(TOTAL, 2))
    main()

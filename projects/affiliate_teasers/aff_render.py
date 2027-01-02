"""YouTube «Ganesha Pay Agent Program» — Noir montage (same look as «Who we are»).
16 voice parts (ElevenLabs, Raj) · Wan 3.0 lip-sync clips (front angle ~70 %, side angle ~30 %) aligned to the clean voice word by word ·
glass panels, Arnold in a circle on full-screen graphic scenes, word subtitles with gold key words, end card.
usage: aff_render.py out.mp4 [--preview t1,t2,... outdir]"""
import sys, json, re, math, subprocess, difflib, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

D = "/tmp/claude-0/s/164325057938/scratchpad/ann"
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
    p = f"{i:02d}"; OFF[p] = tt
    sg = json.load(open(f"{A}/seg/p{p}.json"))
    CLIPS.append(dict(f=f"{A}/wan/p{p}.mp4", t0=tt, sec=p, segs=sg["segs"], L=sg["len"], jumps=sg.get("jumps", []), vd=dur(f"{A}/wan/p{p}.mp4")))
    for w in script_words(i, json.load(open(f"{A}/asr_w/p{p}.json"))):
        RAW.append(dict(w=w["w"], s=round(tt + w["s"], 3), e=round(tt + w["e"], 3), sec=p))
    tt += sg["len"]
SPEECH_END = tt - .15
for i, c in enumerate(CLIPS): c["t1"] = CLIPS[i + 1]["t0"] if i + 1 < len(CLIPS) else 1e9
HOLD = 3.4
TOTAL = tt + HOLD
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
    w = weight.decode() if isinstance(weight, bytes) else weight; import os as _o; p_ = f"{D}/fonts/{name}-{w}.ttf"; return ImageFont.truetype(p_ if _o.path.exists(p_) else f"{D}/fonts/{name}-{chr(83)}emiBold.ttf", size)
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
    """part time -> clip time: the clip plays 1:1 through its kept segments."""
    acc = 0.0
    for s0, s1 in c["segs"]:
        if tl < acc + (s1 - s0): return s0 + max(0.0, tl - acc)
        acc += s1 - s0
    return min(c["segs"][-1][1] + (tl - acc), c["vd"] - 1.5 / FPS)
def cam_view(frame, mode):
    if mode == "full": return frame.astype(np.float32)
    if mode == "punch": x0, y0, cw = 150, 40, 1670
    elif mode == "punch_z": x0, y0, cw = 250, 50, 1500                # tighter framing after a jump cut
    elif mode == "left_z": x0, y0, cw = 470, 90, 1400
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

# ---------------- motion helpers ----------------
def life(t, t_in, t_out, d_in=.5, d_out=.35): return ease((t - t_in) / d_in) * (1 - ease((t - t_out) / d_out))
def pop(t, t0, d=.45):
    """scale for a soft pop-in: .82 -> 1.04 -> 1."""
    x = min(max((t - t0) / d, 0.0), 1.0)
    return .82 + .22 * ease(min(1, x / .7)) - .04 * ease(max(0, (x - .7) / .3))
SPR = {}
def cached(key, fn):
    if key not in SPR: SPR[key] = fn()
    return SPR[key]
def put(img, spr, cx, cy, a=1.0, sc=1.0):
    if a <= .003: return
    if abs(sc - 1) > .004:
        h, w = spr.shape[:2]; spr = cv2.resize(spr, (max(1, int(w * sc)), max(1, int(h * sc))), interpolation=cv2.INTER_LINEAR)
    h, w = spr.shape[:2]; over(img, spr, int(round(cx - w / 2)), int(round(cy - h / 2)), a)
def put_l(img, spr, x, cy, a=1.0): over(img, spr, int(x), int(round(cy - spr.shape[0] / 2)), a)
def txt(s, size=34, wt="Bold", col=CHAMP, fn="Manrope"):
    def mk():
        f = fS(fn, size, wt); w = int(f.getlength(s)) + 12 * S; h = int(size * 1.6 * S)
        im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((6 * S, h // 2), s, font=f, fill=col, anchor="lm", features=["lnum"] if fn == "Cormorant" else None)
        return rgba(down(im))
    return cached(("t", s, size, wt, col, fn), mk)

def stroke(img, box, draw, col=GOLD, a=1.0, glow=.6, blur=6):
    """anti-aliased strokes drawn by draw(mask, x0, y0) inside box, with a soft neon glow."""
    if a <= .003: return
    x0, y0, x1, y1 = max(0, int(box[0])), max(0, int(box[1])), min(W, int(box[2])), min(H, int(box[3]))
    if x1 <= x0 or y1 <= y0: return
    m = np.zeros((y1 - y0, x1 - x0), np.uint8); draw(m, x0, y0)
    mf = m.astype(np.float32) / 255
    al = np.maximum(mf, cv2.GaussianBlur(mf, (0, 0), blur) * glow) if glow else mf
    al = (al * a)[..., None]
    reg = img[y0:y1, x0:x1]; reg[:] = reg * (1 - al) + np.array(col, np.float32) * al
def P(x, y): return (int(round(x * 16)), int(round(y * 16)))
def lines(img, segs, a=1.0, w=3, col=GOLD, glow=.6):
    segs = [s for s in segs if s]
    if not segs: return
    xs = [v for s in segs for v in (s[0], s[2])]; ys = [v for s in segs for v in (s[1], s[3])]
    box = (min(xs) - 24, min(ys) - 24, max(xs) + 24, max(ys) + 24)
    def d(m, x0, y0):
        for xa, ya, xb, yb in segs: cv2.line(m, P(xa - x0, ya - y0), P(xb - x0, yb - y0), 255, w, cv2.LINE_AA, shift=4)
    stroke(img, box, d, col, a, glow)
def part_seg(x0, y0, x1, y1, f):
    f = min(max(f, 0.0), 1.0)
    return (x0, y0, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f) if f > 0 else None
def edge(a, b, ra, rb):
    """segment between two circles (centres a, b; radii ra, rb)."""
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1
    return (a[0] + dx / L * ra, a[1] + dy / L * ra, b[0] - dx / L * rb, b[1] - dy / L * rb)
def along(s, f): return (s[0] + (s[2] - s[0]) * f, s[1] + (s[3] - s[1]) * f)

def _glow_dot(r):
    yy_, xx_ = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32); d = np.sqrt(xx_ ** 2 + yy_ ** 2)
    a = np.exp(-(d / (r * .42)) ** 2) * 255; core = np.clip(1 - d / (r * .28), 0, 1)
    col = np.array(GOLD, np.float32) * (1 - core[..., None]) + np.array((255, 244, 214), np.float32) * core[..., None]
    return np.dstack([col, a]).astype(np.float32)
DOT = _glow_dot(22); DOT_S = _glow_dot(14)

def node_spr(ic, d=150, fill=EMERALD + (235,), ring=GOLD, ic_scale=.5, ic_col=GOLD, width=3):
    def mk():
        im = Image.new("RGBA", (d * S, d * S), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
        dr.ellipse([width * S, width * S, (d - width) * S, (d - width) * S], fill=fill, outline=ring + (255,), width=width * S)
        q = int(d * ic_scale)
        if ic: im.alpha_composite(icon(ic, q, GOLD=ic_col).resize((q * S, q * S)), ((d - q) // 2 * S, (d - q) // 2 * S))
        return rgba(down(im))
    return cached(("node", ic, d, fill, ring, ic_scale, ic_col, width), mk)
def person_spr(px, col=GOLD):
    def mk():
        im = Image.new("RGBA", (px * S, px * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = px * S
        d.ellipse([p * .31, p * .06, p * .69, p * .44], fill=col)
        d.chord([p * .12, p * .52, p * .88, p * 1.28], 180, 360, fill=col)
        return rgba(down(im))
    return cached(("person", px, col), mk)
def coin_spr(px):
    def mk():
        im = Image.new("RGBA", (px * S, px * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = px * S
        d.ellipse([2 * S, 2 * S, p - 2 * S, p - 2 * S], fill=GOLD, outline=(255, 236, 190), width=max(2, p // 18))
        d.text((p // 2, p // 2 + S), "₹", font=fS("Manrope", int(px * .56), "Bold"), fill=ONYX, anchor="mm")
        return rgba(down(im))
    return cached(("coin", px), mk)
def glass(w, h, r=30, fill=ONYX + (205,), border=GOLD + (200,)):
    def mk():
        im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
        ImageDraw.Draw(im).rounded_rectangle([0, 0, w * S - 1, h * S - 1], radius=r * S, fill=fill, outline=border, width=2 * S)
        return rgba(down(im))
    return cached(("glass", w, h, r, fill, border), mk)
def pulse(img, cx, cy, r0, t, t0, d=.7, a=.8):
    """expanding ring."""
    x = (t - t0) / d
    if not 0 <= x < 1: return
    r = r0 + 40 * ease(x)
    stroke(img, (cx - r - 20, cy - r - 20, cx + r + 20, cy + r + 20),
           lambda m, x0, y0: cv2.circle(m, P(cx - x0, cy - y0), int(r * 16), 255, 3, cv2.LINE_AA, shift=4), GOLD, a * (1 - x))

# extra icons (drawn like the others)
_icon0 = icon
def icon(kind, px, GOLD=GOLD):
    if kind not in ("store", "bank", "play", "lock", "unlock", "star", "mega", "person"): return _icon0(kind, px, GOLD)
    im = Image.new("RGBA", (px * S, px * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = px * S; lw = max(3, p // 11)
    if kind == "store":
        d.polygon([(p * .1, p * .42), (p * .2, p * .18), (p * .8, p * .18), (p * .9, p * .42)], outline=GOLD, width=lw)
        d.rectangle([p * .17, p * .42, p * .83, p * .84], outline=GOLD, width=lw); d.rectangle([p * .42, p * .58, p * .58, p * .84], fill=GOLD)
    elif kind == "bank":
        d.polygon([(p * .1, p * .36), (p * .5, p * .12), (p * .9, p * .36)], outline=GOLD, width=lw)
        for x in (.24, .43, .57, .76)[::1]:
            if x in (.24, .5, .76) or True: d.line([(p * x, p * .44), (p * x, p * .74)], fill=GOLD, width=lw)
        d.line([(p * .1, p * .84), (p * .9, p * .84)], fill=GOLD, width=lw)
    elif kind == "play":
        d.polygon([(p * .34, p * .22), (p * .78, p * .5), (p * .34, p * .78)], fill=GOLD)
    elif kind in ("lock", "unlock"):
        d.rounded_rectangle([p * .2, p * .44, p * .8, p * .86], radius=p * .08, outline=GOLD, width=lw)
        if kind == "lock": d.arc([p * .3, p * .14, p * .7, p * .62], 180, 360, fill=GOLD, width=lw); d.line([(p * .3, p * .38), (p * .3, p * .46)], fill=GOLD, width=lw); d.line([(p * .7, p * .38), (p * .7, p * .46)], fill=GOLD, width=lw)
        else: d.arc([p * .42, p * .06, p * .82, p * .54], 180, 360, fill=GOLD, width=lw); d.line([(p * .82, p * .3), (p * .82, p * .36)], fill=GOLD, width=lw); d.line([(p * .42, p * .3), (p * .42, p * .46)], fill=GOLD, width=lw)
        d.ellipse([p * .45, p * .57, p * .55, p * .67], fill=GOLD)
    elif kind == "star":
        pts = [(p * (.5 + .4 * math.cos(math.radians(-90 + k * 36))) if k % 2 == 0 else p * (.5 + .17 * math.cos(math.radians(-90 + k * 36))),
                p * (.53 + .4 * math.sin(math.radians(-90 + k * 36))) if k % 2 == 0 else p * (.53 + .17 * math.sin(math.radians(-90 + k * 36)))) for k in range(10)]
        d.polygon(pts, outline=GOLD, width=lw)
    elif kind == "mega":
        d.polygon([(p * .16, p * .4), (p * .36, p * .4), (p * .74, p * .18), (p * .74, p * .82), (p * .36, p * .6), (p * .16, p * .6)], outline=GOLD, width=lw)
        d.line([(p * .3, p * .6), (p * .36, p * .84)], fill=GOLD, width=lw)
    elif kind == "person":
        d.ellipse([p * .33, p * .1, p * .67, p * .44], outline=GOLD, width=lw); d.arc([p * .14, p * .52, p * .86, p * 1.2], 180, 360, fill=GOLD, width=lw)
    return down(im)

# ---------------- smooth panel (p08) ----------------
def panel_bg(title, n_rows, width, title_icon=None):
    pad, row_h, gap, th = 34, 88, 14, 76
    hgt = pad + th + 10 + n_rows * (row_h + gap) + pad - gap
    im = Image.new("RGBA", (width * S, hgt * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, width * S - 1, hgt * S - 1], radius=28 * S, fill=ONYX + (214,), outline=GOLD + (230,), width=2 * S)
    x = pad
    if title_icon: im.alpha_composite(icon(title_icon, 54).resize((54 * S, 54 * S)), (pad * S, (pad + 8) * S)); x += 70
    d.text((x * S, (pad + 4) * S), title, font=fS("Cormorant", 54, "SemiBold"), fill=CHAMP)
    return rgba(down(im)), pad + th + 10
def panel_row(ic, text, width):
    pad, row_h = 34, 88
    im = Image.new("RGBA", ((width - 2 * pad) * S, row_h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, (width - 2 * pad) * S - 1, row_h * S - 1], radius=18 * S, fill=EMERALD + (150,), outline=GOLD + (90,), width=S)
    im.alpha_composite(icon(ic, 46).resize((46 * S, 46 * S)), (20 * S, 21 * S))
    d.text((84 * S, 44 * S), text, font=fS("Manrope", 37, "SemiBold"), fill=CHAMP, anchor="lm")
    return rgba(down(im))
def smooth_panel(img, t, key, title, items, cues, x, y, width, t_in, t_out, title_icon=None):
    if not (t_in - .01 <= t < t_out + .4): return
    bg, top = cached(("pbg", key), lambda: panel_bg(title, len(items), width, title_icon))
    a = life(t, t_in, t_out, .5, .4)
    dx = int(36 * (1 - ease((t - t_in) / .55)))
    over(img, bg, x + dx, y, a)
    for k, ((ic, tx), c) in enumerate(zip(items, cues)):
        r = cached(("prow", key, k), lambda: panel_row(ic, tx, width))
        q = ease((t - c) / .5)
        over(img, r, x + dx + 34 + int(40 * (1 - q)), y + top + k * 102, a * q)

# ---------------- end card ----------------
_lb = Image.open(f"{D}/ganesha_wordmark_noir.png").convert("RGBA"); _lb = _lb.resize((440, round(_lb.height * 440 / _lb.width)), Image.LANCZOS)
END_LOGO = rgba(_lb)
END_B = card([("Manrope", 30, "Bold", "ASK ABOUT YOUR AGENT COMMISSION", GOLD, .30), ("Manrope", 52, "Bold", "Message our manager", CHAMP, .64)], 860, 190, icons=[("plane", 64, 44, 63)])
END_LINK = pill("Link in the description", ic="down", fill=GOLD + (255,), border=GOLD, fg=ONYX, size=44, h=100, padx=46)

# ---------------- scene plan ----------------
o = OFF; side = lambda p: p in SIDE
CX = 1210                                                            # centre of the graphic area on full-screen scenes
def mode_at(t):
    """(fullscreen?, camera mode) per part."""
    p = max(k for k in o if o[k] <= t + 1e-6)
    return {"01": (False, "left"), "02": (False, "punch"), "03": (False, "left"), "04": (True, None), "05": (True, None),
            "06": (False, "left"), "07": (True, None), "08": (False, "left"), "09": (True, None), "10": (True, None),
            "11": (False, "left"), "12": (True, None), "13": (True, None), "14": (False, "punch"), "15": (True, None),
            "16": (True, None)}[p]

def mode_z(t):
    fs, cm = mode_at(t)
    if fs or cm not in ("left", "punch"): return fs, cm
    c = next(c for c in CLIPS if c["sec"] == max(k for k in o if o[k] <= t + 1e-6))
    n = sum(1 for j in c["jumps"] if t - c["t0"] >= j)
    return fs, cm + ("_z" if n % 2 else "")

def title_pill(img, t, key, text, t_in, t_out, ic=None, y=96, x=CX, size=36, h=82):
    draw_pill(img, t, key, text, x, y, t_in, t_out, ic=ic, center=True, size=size, h=h)

def flow_dots(img, seg, t, t0, period=.8, travel=1.1, spr=None, n=40, a=1.0):
    """objects travelling along a segment, one every `period` seconds from t0. returns arrival times."""
    arr = []
    for k in range(n):
        ts = t0 + k * period; x = (t - ts) / travel; arr.append(ts + travel)
        if 0 <= x < 1:
            px, py = along(seg, ease(x) * .15 + x * .85)
            put(img, spr if spr is not None else DOT, px, py, a * min(1, x * 6, (1 - x) * 6))
    return arr

# --- p01: chat questions -> your network becomes your team
TEAM1 = [(1480 + 230 * math.cos(math.radians(a)), 520 + 200 * math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]
def sc01(img, t):
    e = END("01") - .2; wq = cue("01", "what")
    msgs = ["How do I start with P2P?", "Bro, how do you earn with P2P?", "Which platform is safe?"]
    cu = [o["01"] + .35, cue("01", "asks"), cue("01", "earn")]
    a = life(t, o["01"] + .2, wq - .1)
    if a > 0:
        over(img, glass(640, 474), 1200, 150, a)
        put_l(img, rgba(icon("chat", 46)), 1232, 205, a); put_l(img, txt("Your Telegram group", 32), 1290, 205, a)
        for k, (m, c) in enumerate(zip(msgs, cu)):
            q = ease((t - c) / .45)
            b = cached(("bub", k), lambda: pill(m, fill=EMERALD + (215,), border=GOLD, size=31, h=86, padx=28, weight="SemiBold"))
            put_l(img, person_spr(40), 1232, 296 + k * 112, a * q)
            over(img, b, 1286 + int(30 * (1 - q)), 253 + k * 112, a * q)
    # network -> team
    if t >= wq - .05:
        ce = (1480, 520); c_you = wq
        ap = life(t, c_you, e + .1)
        over(img, glass(720, 700, 36, ONYX + (218,), GOLD + (120,)), 1120, 175, ap)
        cps = [cue("01", "every", 2) + .1 * k for k in range(2)] + [cue("01", "person") + .15 * k for k in range(2)] + [cue("01", "bring") + .15 * k for k in range(2)]
        segs = [part_seg(*edge(ce, p, 72, 44), ease((t - c) / .5)) for p, c in zip(TEAM1, cps)]
        lines(img, segs, ap * .9, 3)
        tm = cue("01", "team")
        if t >= tm:
            q = ease((t - tm) / .7)
            stroke(img, (ce[0] - 330, ce[1] - 300, ce[0] + 330, ce[1] + 300),
                   lambda m, x0, y0: cv2.ellipse(m, P(ce[0] - x0, ce[1] - y0), (int(300 * 16), int(268 * 16)), -90, 0, 360 * q, 255, 3, cv2.LINE_AA, shift=4), GOLD, ap * .85)
            put(img, txt("Your team", 36, "Bold", GOLD), ce[0], ce[1] + 329, ap * q)
        put(img, node_spr("person", 140, ic_scale=.56), ce[0], ce[1], ap, pop(t, c_you))
        for p, c in zip(TEAM1, cps): put(img, node_spr(None, 86), p[0], p[1], ap * ease((t - c) / .4), pop(t, c)); put(img, person_spr(46), p[0], p[1] + 2, ap * ease((t - c) / .4), pop(t, c))

# --- p03: P2P processing in India, counters
def counter(v, fmt): return fmt.format(v)
def sc03(img, t):
    e = END("03") - .2
    draw_pill(img, t, "p3_t", "P2P processing in India", 1180, 230, cue("03", "p2p"), e, ic="ok", size=38, h=88)
    for k, (c, val, fmt, lab, x) in enumerate([(cue("03", "more"), 5, "{}+", "years on the market", 1180), (cue("03", "over"), 3000, "{:,}+", "traders", 1530)]):
        a = life(t, c, e)
        if a <= 0: continue
        over(img, glass(330, 220, 26, EMERALD + (225,), GOLD + (240,)), x, 360 + int(20 * (1 - ease((t - c) / .5))), a)
        v = int(round(val * ease((t - c) / 1.0)))
        if val == 3000: v = int(round(v / 50) * 50)
        put(img, txt(counter(v, fmt), 92, "Bold", GOLD), x + 165, 450, a)
        put(img, txt(lab, 29, "SemiBold"), x + 165, 525, a)

# --- p04: merchant -> trader -> commission, payments flowing
N4 = {"m": (760, 450), "t": (CX, 450), "c": (1660, 450)}
def sc04(img, frame, t):
    e = END("04") - .2; R = 85
    title_pill(img, t, "p4_t", "How it works", o["04"] + .05, e)
    ct, cm, cb, ce_, cc = cue("04", "traders"), cue("04", "merchant"), cue("04", "business"), cue("04", "earn"), cue("04", "commission")
    a = life(t, o["04"], e)
    s1 = edge(N4["m"], N4["t"], R + 6, R + 6); s2 = edge(N4["t"], N4["c"], R + 6, R + 6)
    lines(img, [part_seg(*s1, ease((t - cm - .2) / .6))], a * .85)
    lines(img, [part_seg(*s2, ease((t - ce_) / .6))], a * .85)
    arr = flow_dots(img, s1, t, cm + .7, a=a) if t > cm + .7 else []
    if t > cc + .1:
        arr2 = flow_dots(img, s2, t, cc + .1, period=.8, travel=1.0, spr=cached("coin40", lambda: coin_spr(40)), a=a)
        for ta in arr2:
            if ta < t < ta + .7: pulse(img, *N4["c"], R, t, ta, a=.7 * a)
    for ta in arr:
        if ta < t < ta + .7: pulse(img, *N4["t"], R, t, ta, a=.6 * a)
    for k, ic, lab, c in (("t", "person", "Trader", ct), ("m", "store", "Merchant", cm), ("c", "coin", "Commission", cc)):
        q = ease((t - c) / .45)
        if k == "c": put(img, node_spr(None, 170), *N4[k], a * q, pop(t, c)); put(img, cached("coin84", lambda: coin_spr(84)), *N4[k], a * q, pop(t, c))
        else: put(img, node_spr(ic, 170), *N4[k], a * q, pop(t, c))
        put(img, txt(lab, 38, "Bold"), N4[k][0], N4[k][1] + 132, a * q)
    q = ease((t - cb) / .45)                                         # own business bank account
    put(img, node_spr("bank", 84, fill=ONYX + (240,)), N4["t"][0] + 70, N4["t"][1] - 70, a * q, pop(t, cb))
    put(img, txt("own business account", 27, "SemiBold", MUTED), N4["t"][0], N4["t"][1] + 180, a * q)
    if t > cue("04", "completed"):
        q = ease((t - cue("04", "completed")) / .45)
        put(img, txt("every completed operation", 27, "SemiBold", MUTED), N4["c"][0], N4["c"][1] + 180, a * q)

# --- p05: where an agent finds traders
YOU5 = (CX, 540)
SRC5 = [("people", "Friends", (790, 330), "friends"), ("person", "Colleagues", (1630, 330), "colleagues"),
        ("chat", "Telegram · WhatsApp", (790, 750), "telegram"), ("mega", "Your audience", (1630, 750), "audience")]
def sc05(img, frame, t):
    e = END("05") - .2; a = life(t, o["05"], e)
    title_pill(img, t, "p5_t", "Find traders", cue("05", "find"), e, ic="people")
    for ic, lab, pos, w in SRC5:
        c = cue("05", w); s = edge(pos, YOU5, 62, 88)
        lines(img, [part_seg(*s, ease((t - c - .15) / .5))], a * .8)
        if t > c + .6: flow_dots(img, s, t, c + .6, period=.9, travel=1.0, spr=cached("pp30", lambda: person_spr(30)), a=a)
    put(img, node_spr("person", 170, ic_scale=.56), *YOU5, a, pop(t, o["05"]))
    put(img, txt("You", 36, "Bold", GOLD), YOU5[0], YOU5[1] + 118, a)
    for ic, lab, pos, w in SRC5:
        c = cue("05", w); q = ease((t - c) / .45)
        put(img, node_spr(ic, 124), *pos, a * q, pop(t, c)); put(img, txt(lab, 32, "Bold"), pos[0], pos[1] + 96, a * q)

# --- p06: link -> sign up -> academy (step track)
ST6 = [("link", "Share your link", "share"), ("mail", "Sign up with email", "email"), ("cap", "Ganesha Pay Academy", "academy")]
def sc06(img, t):
    e = END("06") - .2; a = life(t, cue("06", "share") - .3, e)
    if a <= 0: return
    over(img, glass(660, 560), 1190, 170, a)
    ys = [270, 440, 610]; x = 1280
    cs = [cue("06", w) - (.35 if w == "academy" else 0) for _, _, w in ST6]
    for k in range(2):
        s = (x, ys[k] + 52, x, ys[k + 1] - 52); f = ease((t - cs[k + 1] + .45) / .45)
        lines(img, [part_seg(*s, f)], a * .8)
        if 0 < f < 1: put(img, DOT, *along(s, f), a)
    for k, (ic, lab, w) in enumerate(ST6):
        q = ease((t - cs[k]) / .45)
        put(img, node_spr(ic, 104), x, ys[k], a * q, pop(t, cs[k])); put_l(img, txt(lab, 38, "Bold"), x + 80, ys[k], a * q)
        if k < 2 and t > cs[k + 1]: put(img, node_spr("ok", 40, fill=GOLD + (255,), ic_col=ONYX, ic_scale=.8), x + 38, ys[k] - 38, a * ease((t - cs[k + 1]) / .3))

# --- p07: academy path: 12 modules -> tests -> exam -> dashboard
def tile_spr(on):
    def mk():
        w, h = 130, 84
        im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        d.rounded_rectangle([0, 0, w * S - 1, h * S - 1], radius=16 * S, fill=(EMERALD + (230,)) if on else (ONYX + (200,)), outline=GOLD + ((240,) if on else (90,)), width=2 * S)
        if on: im.alpha_composite(icon("play", 40).resize((40 * S, 40 * S)), ((w - 40) // 2 * S, (h - 40) // 2 * S))
        return rgba(down(im))
    return cached(("tile", on), mk)
def sc07(img, frame, t):
    e = END("07") - .2; a = life(t, o["07"], e)
    title_pill(img, t, "p7_t", "Ganesha Pay Academy", o["07"] + .05, e, ic="cap", size=40, h=92)
    c12, cts, cfi, cac = cue("07", "twelve"), cue("07", "tests"), cue("07", "final"), cue("07", "access")
    x0, y0, tw, th, g = 640, 300, 130, 84, 18
    st = max(.08, min(.2, (cts - c12 - .2) / 12)); sc = max(.05, min(.15, (cfi - cts - .2) / 12))
    for k in range(12):
        cx = x0 + (k % 4) * (tw + g) + tw / 2; cy = y0 + (k // 4) * (th + g) + th / 2
        f = ease((t - c12 - k * st) / .35)
        put(img, tile_spr(False), cx, cy, a * ease((t - o["07"] - .1) / .5) * (1 - f))
        put(img, tile_spr(True), cx, cy, a * f, pop(t, c12 + k * st, .35) if f < 1 else 1)
        q = ease((t - cts - k * sc) / .3)
        put(img, node_spr("ok", 34, fill=GOLD + (255,), ic_col=ONYX, ic_scale=.8), cx + tw / 2 - 8, cy - th / 2 + 8, a * q)
    put(img, txt("12 video modules", 32, "Bold"), x0 + 2 * (tw + g) - g / 2, y0 + 3 * (th + g) + 26, a * ease((t - c12) / .5))
    ex, dash = (1450, 444), (1720, 444)
    s1 = (x0 + 4 * (tw + g) - g + 14, 444, ex[0] - 80, 444); s2 = edge(ex, dash, 80, 80)
    lines(img, [part_seg(*s1, ease((t - cfi + .1) / .5))], a * .8)
    lines(img, [part_seg(*s2, ease((t - cac + .1) / .5))], a * .8)
    q = ease((t - cfi) / .45)
    put(img, node_spr("star", 150), *ex, a * q, pop(t, cfi)); put(img, txt("Final exam", 34, "Bold"), ex[0], ex[1] + 112, a * q)
    qd = ease((t - cfi - .3) / .45); qa = ease((t - cac) / .5)
    put(img, node_spr("lock", 150, fill=ONYX + (230,), ring=MUTED), *dash, a * qd * (1 - qa) * .8)
    put(img, node_spr("unlock", 150), *dash, a * qa, pop(t, cac))
    put(img, txt("Dashboard", 34, "Bold", GOLD if qa > .5 else CHAMP), dash[0], dash[1] + 112, a * qd)
    if t > cac: pulse(img, *dash, 75, t, cac + .2, .9)

# --- p09/10: agent commission gauge
G = (CX, 400); GR = 180
def sc09(img, frame, t):
    e = END("10") - .2; ca = cue("09", "agent"); a = life(t, o["09"], e)
    title_pill(img, t, "p9_q", "What do you earn?", o["09"] + .05, cue("09", "agent") + .2, size=40, h=92)
    q = ease((t - ca) / 1.3); ap = life(t, o["09"] + .15, e); an = life(t, ca - .1, e)
    stroke(img, (G[0] - GR - 30, G[1] - GR - 30, G[0] + GR + 30, G[1] + GR + 30),
           lambda m, x0, y0: cv2.circle(m, P(G[0] - x0, G[1] - y0), GR * 16, 255, 10, cv2.LINE_AA, shift=4), (40, 60, 50), ap, glow=0)
    if q > 0:
        stroke(img, (G[0] - GR - 30, G[1] - GR - 30, G[0] + GR + 30, G[1] + GR + 30),
               lambda m, x0, y0: cv2.ellipse(m, P(G[0] - x0, G[1] - y0), (GR * 16, GR * 16), -90, 0, 360 * q, 255, 10, cv2.LINE_AA, shift=4), GOLD, ap, glow=.8, blur=9)
        hx, hy = G[0] + GR * math.cos(math.radians(-90 + 360 * q)), G[1] + GR * math.sin(math.radians(-90 + 360 * q))
        put(img, DOT, hx, hy, ap * (1 - ease((t - ca - 1.3) / .4)))
    put(img, txt("up to", 36, "SemiBold", CHAMP), G[0], G[1] - 92, an)
    v = int(round(5 * q)); put(img, txt(f"{v}%", 150, "Bold", GOLD), G[0], G[1] + 14, an)
    put(img, txt("Agent commission", 44, "Bold"), G[0], G[1] + GR + 62, ap)
    if t > o["10"] - .1:                                             # rate depends on format + team size, manager confirms
        items = [("p10_f", "Your format", "people", cue("10", "format")), ("p10_s", "Team size", "up", cue("10", "size")),
                 ("p10_m", "Manager confirms", "ok", cue("10", "manager"))]
        ps = [cached(k, lambda: pill(s, ic=ic, size=32, h=78)) for k, s, ic, _ in items]
        gap = 70; tot = sum(p.shape[1] for p in ps) + gap * 2; x = CX - tot // 2
        for k, ((key, s, ic, c), p) in enumerate(zip(items, ps)):
            qq = ease((t - c) / .45)
            over(img, p, x, 742 + int(16 * (1 - qq)), a * qq)
            if k < 2: put(img, rgba(icon("plus" if k == 0 else "arrow", 40)) if k else txt("+", 44, "Bold", GOLD), x + p.shape[1] + gap / 2, 781, a * ease((t - items[k + 1][3]) / .4))
            x += p.shape[1] + gap

# --- p11: lifetime — months keep coming
def sc11(img, t):
    e = END("11") - .2; a = life(t, o["11"] + .05, e)
    if a <= 0: return
    over(img, glass(700, 430), 1160, 150, a)
    put_l(img, txt("Lifetime", 66, "SemiBold", GOLD, "Cormorant"), 1200, 222, a)
    put_l(img, txt("while your traders stay active", 30, "SemiBold"), 1204, 286, a * ease((t - cue("11", "active") + .3) / .5))
    x0, x1, y = 1210, 1800, 480
    t0, t1 = cue("11", "keep"), e - .3
    f = ease((t - t0) / max(.5, t1 - t0)) if t > t0 else 0
    lines(img, [part_seg(x0, y, x1, y, f)], a * .9)
    if 0 < f < 1: put(img, DOT, x0 + (x1 - x0) * f, y, a)
    for k in range(5):
        mx = x0 + 40 + k * 128; mf = (mx - x0) / (x1 - x0)
        if f < mf: continue
        tk = t0 + mf * max(.5, t1 - t0)
        q = ease((t - tk) / .35)
        put(img, node_spr(None, 22, fill=GOLD + (255,), width=1), mx, y, a * q)
        put(img, txt(f"Month {k + 1}", 22, "SemiBold", MUTED), mx, y + 34, a * q)
        for j in range(3):
            qj = ease((t - tk - .12 * j) / .3)
            put(img, cached("coin34", lambda: coin_spr(34)), mx, y - 34 - j * 22 - int(14 * (1 - qj)), a * qj)
    if f >= 1: put(img, txt("∞", 64, "Bold", GOLD), x1 + 28, y - 4, a * ease((t - t1) / .4))

# --- p12: more active traders -> higher income
def sc12(img, frame, t):
    e = END("12") - .2; a = life(t, o["12"], e)
    title_pill(img, t, "p12_t", "More traders → higher income", o["12"] + .05, e, ic="up")
    over(img, glass(1130, 600), 645, 190, a)
    base, bw = 700, 104; xs = [760 + k * 168 for k in range(6)]
    st = max(.25, (cue("12", "higher") - o["12"] - .3) / 6)
    tops = []
    for k, x in enumerate(xs):
        tk = o["12"] + .3 + k * st; q = ease((t - tk) / .7)
        hgt = (60 + k * 52) * q; tops.append((x + bw / 2, base - (60 + k * 52)))
        if q <= 0: continue
        y_top = int(base - hgt)
        bar = cached(("bar", k), lambda: glass(bw, 60 + k * 52, 14, EMERALD + (230,), GOLD + (220,)))
        hh = max(1, int(hgt)); over(img, bar[:hh], x, y_top, a)
        for j in range(k + 1):                                       # people on top of the bar
            col, row = j % 3, j // 3
            put(img, cached("pp26", lambda: person_spr(26)), x + 22 + col * 30, y_top - 22 - row * 30, a * ease((t - tk - .1 * j) / .3))
    lines(img, [(700, base + 2, 1720, base + 2)], a * .7, 2, glow=0)
    put_l(img, txt("Active traders in your team", 28, "SemiBold", MUTED), 700, base + 40, a)
    ch = cue("12", "higher"); seg = []
    pts = [(x + bw / 2, 520 - 262 * (k / 5) ** 1.2) for k, x in enumerate(xs)]
    f = ease((t - ch) / 1.6) * (len(pts) - 1)
    for k in range(len(pts) - 1):
        if f > k: seg.append(part_seg(*pts[k], *pts[k + 1], f - k))
    lines(img, seg, a, 4, glow=.8)
    if 0 < f < len(pts) - 1:
        k = int(f); put(img, DOT, *along((*pts[k], *pts[k + 1]), f - k), a)
    qi = ease((t - ch) / .5)
    put_l(img, rgba(icon("up", 46)), 690, 240, a * qi); put_l(img, txt("Your income", 34, "Bold", GOLD), 744, 240, a * qi)

# --- p13: agent dashboard
ACTS = [.82, .64, .91, .47, .73]
def dash_bg():
    w, hgt = 1160, 620
    im = Image.new("RGBA", (w * S, hgt * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, hgt * S - 1], radius=30 * S, fill=ONYX + (232,), outline=GOLD + (230,), width=2 * S)
    d.text((40 * S, 56 * S), "Agent dashboard", font=fS("Cormorant", 52, "SemiBold"), fill=CHAMP, anchor="lm")
    d.line([(36 * S, 104 * S), ((w - 36) * S, 104 * S)], fill=GOLD + (120,), width=S)
    for x, tx in ((40, "TRADER"), (300, "STATUS"), (480, "ACTIVITY")): d.text((x * S, 134 * S), tx, font=fS("Manrope", 24, "Bold"), fill=MUTED, anchor="lm")
    d.rounded_rectangle([800 * S, 130 * S, (w - 30) * S, 560 * S], radius=22 * S, fill=EMERALD + (110,), outline=GOLD + (120,), width=2 * S)
    return rgba(down(im))
def dash_row(k):
    im = Image.new("RGBA", (740 * S, 64 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, 730 * S, 60 * S], radius=14 * S, fill=EMERALD + (120,))
    fr = fS("Manrope", 28, "SemiBold")
    d.text((10 * S, 30 * S), f"Trader {k + 1:02d}", font=fr, fill=CHAMP, anchor="lm")
    d.ellipse([270 * S, 21 * S, 288 * S, 39 * S], fill=GOLD); d.text((300 * S, 30 * S), "Active", font=fr, fill=CHAMP, anchor="lm")
    d.rounded_rectangle([450 * S, 20 * S, 700 * S, 40 * S], radius=10 * S, fill=(40, 52, 45))
    return rgba(down(im))
BARFILL = None
def sc13(img, frame, t):
    global BARFILL
    e = END("13") - .2; a = life(t, o["13"], e)
    X, Y = 640, 170
    over(img, cached("dashbg", dash_bg), X, Y + int(24 * (1 - ease((t - o["13"]) / .5))), a)
    cs = [cue("13", "dashboard") + .1, cue("13", "every"), cue("13", "trader"), cue("13", "activity") - .2, cue("13", "activity") + .25]
    if BARFILL is None: BARFILL = glass(250, 20, 10, GOLD + (255,), GOLD + (255,))
    for k, c in enumerate(cs):
        q = ease((t - c) / .5)
        if q <= 0: continue
        y = Y + 150 + k * 78
        over(img, cached(("drow", k), lambda: dash_row(k)), X + 30 + int(40 * (1 - q)), y, a * q)
        fw = int(250 * ACTS[k] * ease((t - c - .25) / .8))
        if fw > 2: over(img, BARFILL[:, :fw], X + 30 + 450 + int(40 * (1 - q)), y + 20, a * q)
    ci = cue("13", "income"); qi = ease((t - ci) / .45)
    put_l(img, txt("Your income", 30, "Bold", GOLD), X + 826, Y + 176, a * qi)
    pts = [(840, 500), (880, 470), (920, 480), (960, 420), (1000, 430), (1040, 360), (1090, 320)]
    pts = [(X + x, Y + y) for x, y in pts]
    f = ease((t - ci - .1) / 1.2) * (len(pts) - 1); seg = []
    for k in range(len(pts) - 1):
        if f > k: seg.append(part_seg(*pts[k], *pts[k + 1], f - k))
    lines(img, seg, a, 5, glow=.8)
    if f > 0:
        k = min(int(f), len(pts) - 2); put(img, DOT, *along((*pts[k], *pts[k + 1]), min(1, f - k)), a)
    ce = cue("13", "everything")
    if t > ce: pulse(img, X + 975, Y + 345, 200, t, ce, 1.0, .5 * a)

# --- p14: simple & transparent, link -> first operation
def sc14(img, t):
    e = END(p := "14") - .2
    c1, c2 = cue("14", "link"), cue("14", "operation")
    a = life(t, c1 - .3, e)
    n1, n2 = (1560, 400), (1790, 400)
    s = edge(n1, n2, 52, 52); f = ease((t - c1 - .1) / max(.5, c2 - c1))
    lines(img, [part_seg(*s, f)], a * .9)
    if 0 < f < 1: put(img, DOT, *along(s, f), a)
    put(img, node_spr("link", 100), *n1, a, pop(t, c1 - .3)); put(img, txt("First link", 26, "SemiBold"), n1[0], n1[1] + 80, a)
    q = ease((t - c2) / .45)
    put(img, node_spr("ok", 100), *n2, a * q, pop(t, c2)); put(img, txt("First operation", 26, "SemiBold"), n2[0], n2[1] + 80, a * q)
    draw_pill(img, t, "p14_a", "Simple", 1520, 590, cue("14", "simple"), e, ic="ok", size=34, h=76)
    draw_pill(img, t, "p14_b", "Transparent", 1520, 686, cue("14", "transparent"), e, ic="ok", size=34, h=76)

# --- p15: build your own team (people appear, grow together)
YOU15 = (CX, 470)
R1 = [(YOU15[0] + 200 * math.cos(math.radians(a)), YOU15[1] + 175 * math.sin(math.radians(a))) for a in (-135, -45, 45, 135)]
R2 = []
for k, (x, y) in enumerate(R1):
    ang = math.atan2(y - YOU15[1], x - YOU15[0])
    for da in (-.38, .38): R2.append(((YOU15[0] + 420 * math.cos(ang + da), YOU15[1] + 300 * math.sin(ang + da)), k))
def team(img, t, t_r1, t_r2, t_grow, a, t_you):
    if a <= 0: return
    if t > t_grow:                                                   # shared growth curve behind the team
        f = ease((t - t_grow) / 3.0)
        pts = [(660 + k * 110, 800 - 520 * (k / 10) ** 1.6) for k in range(11)]
        poly = [(pts[0][0], 820)] + [(x, y) for x, y in pts if x <= 660 + 1100 * f] + [(660 + 1100 * f, 820)]
        if len(poly) > 3:
            m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array([P(x, y) for x, y in poly], np.int32)], 30, cv2.LINE_AA, shift=4)
            al = (m.astype(np.float32) / 255 * a)[..., None]; img[:] = img * (1 - al) + np.array(EMERALD, np.float32) * 2.2 * al
        seg = []
        for k in range(10):
            ff = f * 10 - k
            if ff > 0: seg.append(part_seg(*pts[k], *pts[k + 1], ff))
        lines(img, seg, a * .55, 3, glow=.7)
    st1 = .22; st2 = .16
    segs = [part_seg(*edge(YOU15, p, 70, 44), ease((t - t_r1 - k * st1) / .4)) for k, p in enumerate(R1)]
    segs += [part_seg(*edge(R1[par], p, 44, 36), ease((t - t_r2 - k * st2) / .4)) for k, (p, par) in enumerate(R2)]
    lines(img, segs, a * .8, 3)
    g = 1 + .06 * math.sin(max(0, t - t_grow) * 4) * ease((t - t_grow) / .6) if t > t_grow else 1
    put(img, node_spr("person", 140, ic_scale=.56), *YOU15, a, pop(t, t_you) * g)
    for k, p in enumerate(R1):
        c = t_r1 + k * st1; q = ease((t - c) / .4)
        put(img, node_spr(None, 88), *p, a * q, pop(t, c) * g); put(img, person_spr(48), p[0], p[1] + 2, a * q, pop(t, c) * g)
    for k, (p, _) in enumerate(R2):
        c = t_r2 + k * st2; q = ease((t - c) / .4)
        put(img, node_spr(None, 72), *p, a * q, pop(t, c) * g); put(img, person_spr(40), p[0], p[1] + 2, a * q, pop(t, c) * g)
def team_times(): return cue("15", "people"), cue("15", "advice"), cue("15", "time"), o["15"] + .05
def sc15(img, frame, t):
    e = END("15") + 1.0
    t_r1, t_r2, t_grow, t_you = team_times()
    team(img, t, t_r1, t_r2, t_grow, life(t, o["15"], e), t_you)
    title_pill(img, t, "p15_t", "Build your own team", cue("15", "turn") - .2, o["16"] + .1, ic="people", size=40, h=92)

def scene_fs(img, t, frame, p):
    sd = side(p)
    if p != "16": draw_circle(img, frame, 300, 560, sd, a=1.0)
    if p == "04": sc04(img, frame, t)
    elif p == "05": sc05(img, frame, t)
    elif p == "07": sc07(img, frame, t)
    elif p in ("09", "10"): sc09(img, frame, t)
    elif p == "12": sc12(img, frame, t)
    elif p == "13": sc13(img, frame, t)
    elif p == "15": sc15(img, frame, t)
    elif p == "16":                                                  # end card; when the circle goes, the block glides to the centre
        t_r1, t_r2, t_grow, t_you = team_times()
        team(img, t, t_r1, t_r2, t_grow, 1 - ease((t - o["16"]) / .4), t_you)
        title_pill(img, t, "p15_t", "Build your own team", cue("15", "turn") - .2, o["16"] + .1, ic="people", size=40, h=92)
        a = ease((t - o["16"] - .2) / .5)
        ca = a * (1 - ease((t - SPEECH_END) / .45))
        if ca > 0: draw_circle(img, frame, 300, 560, sd, a=ca)
        m = ease((t - SPEECH_END - .1) / .9)
        gx = int(round(1180 + (W // 2 - 1180) * m))
        over(img, END_LOGO, gx - END_LOGO.shape[1] // 2, 180, a)
        b = ease((t - cue("16", "message")) / .45)
        over(img, END_B, gx - END_B.shape[1] // 2, 370 + int(20 * (1 - b)), b)
        lk = ease((t - o["16"] - .3) / .45)
        over(img, END_LINK, gx - END_LINK.shape[1] // 2, 610 + int(16 * (1 - lk)), lk)

def cam_overlays(img, t, p):
    e = END(p) - .2
    if p == "01": sc01(img, t)
    elif p == "02":
        draw_card(img, t, "lt", [("Cormorant", 64, "SemiBold", "Arnold", GOLD, .38), ("Manrope", 30, "SemiBold", "Manager · Ganesha Pay", CHAMP, .74)],
                  80, 700, 480, 150, o["02"] + .2, cue("02", "minutes") + .6, fill=ONYX + (225,))
        draw_pill(img, t, "p2_prog", "Agent program", 1560, 640, cue("02", "agent"), e, ic="people", size=32, h=72)
    elif p == "03": sc03(img, t)
    elif p == "06": sc06(img, t)
    elif p == "08":
        smooth_panel(img, t, "p8", "On our side", [("cap", "Training"), ("ok", "Onboarding"), ("chat", "Support 24/7")],
                     [cue("08", "training"), cue("08", "onboarding"), cue("08", "support")], W - 640 - 60, 170, 640, o["08"] + .2, e, title_icon="ok")
    elif p == "11": sc11(img, t)
    elif p == "14": sc14(img, t)

# ---------------- render ----------------
def frame_at(t, frame):
    p = max(k for k in o if o[k] <= t + 1e-6)
    fs, cm = mode_at(t)
    if fs:
        img = FS_BG.copy(); scene_fs(img, t, frame, p)
    else:
        img = cam_view(frame, mode_z(t)[1]) * (1 - GRAD)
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

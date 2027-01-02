"""Two teasers of the «Agent Program» YouTube video: 16:9 and 9:16. Scenes, voice and graphics come from aff_render.py.
usage: teaser.py wide|tall out.mp4 [--range f0 f1] [--preview t1,t2 dir]   |   teaser.py audio out.wav"""
import sys, importlib.util, subprocess, math, numpy as np, cv2, os
from PIL import Image, ImageDraw, ImageFilter
ARGV = sys.argv[:]; MODE, OUTV = ARGV[1], ARGV[2]; HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get("ANN", HERE)
sys.argv = ["aff_render.py", "x"]
sp_ = importlib.util.spec_from_file_location("R", f"{WORK}/aff_render.py"); R = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(R)
o, cue, ease, rgba = R.OFF, R.cue, R.ease, R.rgba
# the teaser scenes are shorter than in the full video: finish their drawings a little earlier and keep them until the cut
def tcue(sec, w, n=1):
    if (sec, w) == ("01", "team"): return cue("01", "part") + .1
    if (sec, w, n) == ("01", "what", 1): return cue("01", "what") - .6       # the panel is already there on the first frame
    if (sec, w) == ("12", "higher"): return cue("12", "higher") - .55
    return cue(sec, w, n)
_sc01 = R.sc01
def sc01(img, t):                                                      # without the chat panel of the full version
    k = o["01"]; o["01"] = 1e9
    try: _sc01(img, t)
    finally: o["01"] = k
R.sc01 = sc01
_END = R.END; R.cue = tcue; R.END = lambda p: _END(p) + (.5 if p == "01" else 0)
GOLD, CHAMP, ONYX, EMERALD = R.GOLD, R.CHAMP, R.ONYX, R.EMERALD
FPS = 30; TALL = MODE == "tall"; VW, VH = (1080, 1920) if TALL else (1920, 1080)

# ---- cut (original video time) ----
sn = lambda x: round(x * FPS) / FPS
PLAN = [("01", sn(cue("01", "what") - .10), sn(o["02"])),                # What if every person you bring in became part of your own team?
        ("09", sn(cue("09", "what") - .08), sn(cue("09", "earn") + .58)),  # What do you earn?
        ("09", sn(cue("09", "agent") - .14), sn(o["10"])),               # Agent commission goes up to 5%.
        ("12", sn(o["12"]), sn(cue("12", "income") + .68))]              # The more active traders in your team, the higher your income.
SEGS, acc = [], 0.0
for p, a, b in PLAN: SEGS.append(dict(p=p, a=a, b=b, r0=acc)); acc += b - a
CTA0 = acc; CTA_L = 4.0; CLIP_IN = .12; TOTAL = CTA0 + CTA_L; NF = int(round(TOTAL * FPS))
def at(r):
    for k, s in enumerate(SEGS):
        if r < s["r0"] + s["b"] - s["a"] - 1e-6: return k, s, max(s["a"] + r - s["r0"], o[s["p"]] + 1e-4)
    return len(SEGS), None, r - CTA0

def put(dst, src, x, y, a=1.0):
    x, y = int(round(x)), int(round(y)); h, w = src.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(VW, x + w), min(VH, y + h)
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; al = s[..., 3:] / 255 * a
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - al) + s[..., :3] * al
def scaled(path, w):
    im = Image.open(path).convert("RGBA"); return rgba(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS))

# ---- background of the vertical version and of both end cards ----
yy, xx = np.mgrid[0:VH, 0:VW].astype(np.float32)
def glow_bg(cx, cy, rx, ry, k=1.5):
    g = np.clip(1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1) ** 1.6
    return np.array(ONYX, np.float32) + g[..., None] * (np.array(EMERALD, np.float32) * k - np.array(ONYX, np.float32))
DITHER = np.random.default_rng(5).uniform(-1, 1, (VH, VW, 1)).astype(np.float32)

# ---- vertical layout: Arnold on top, graphics under him, y > 1400 stays empty for the link sticker ----
if TALL:
    PY, AH = 60, 740; GX0, GY0, GX1, GY1 = 20, 845, VW - 20, 1400
    BG = glow_bg(540, 1080, 950, 800)
    FADE = (np.clip((yy[:AH, :1] - (AH - 240)) / 240, 0, 1) ** 1.3)[..., None]; FADE = np.maximum(FADE, 1 - np.clip(yy[:AH, :1] / 70, 0, 1)[..., None])
    SEAM = np.zeros((40, VW), np.float32); SEAM[19:21, 60:VW - 60] = 1; SEAM = np.maximum(SEAM, cv2.GaussianBlur(SEAM, (0, 0), 6) * .7)[..., None]
    BOX = {"01": (1110, 165, 1850, 885), "09": (740, 40, 1680, 690), "12": (640, 185, 1780, 795)}
    LOGO = scaled(f"{R.D}/ganesha_wordmark_noir.png", 230)
    def panel(img, frame, p, pt):
        hx, hy = R.HEAD["side" if p in R.SIDE else "front"]; c = next(c for c in R.CLIPS if c["sec"] == p)
        z = (sum(1 for j in c["jumps"] if pt - c["t0"] >= j) + (p == "09" and pt > cue("09", "agent") - .1)) % 2
        cw = 980 if z else 1080; ch = int(cw * AH / VW); x0 = int(min(max(hx - cw // 2, 0), 1920 - cw)); y0 = int(max(0, hy - 300 * cw / 1080))
        A = cv2.resize(np.ascontiguousarray(frame[y0:y0 + ch, x0:x0 + cw]), (VW, AH), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
        img[PY:PY + AH] = img[PY:PY + AH] * FADE + A * (1 - FADE)
        s = PY + AH; img[s - 20:s + 20] = img[s - 20:s + 20] * (1 - SEAM) + np.array(GOLD, np.float32) * SEAM
    def graphics(img, p, t):
        L = []
        for bg in (0.0, 255.0):
            im = np.full((R.H, R.W, 3), bg, np.float32)
            {"01": lambda: R.sc01(im, t), "09": lambda: R.sc09(im, None, t), "12": lambda: R.sc12(im, None, t)}[p](); L.append(im)
        a = np.clip(1 - (L[1] - L[0]).mean(2, keepdims=True) / 255, 0, 1); rgb = np.where(a > 1e-3, L[0] / np.maximum(a, 1e-3), 0)
        x0, y0, x1, y1 = BOX[p]; G = np.dstack([rgb.clip(0, 255) * a, a * 255]).astype(np.float32)[y0:y1, x0:x1]
        sc = min((GX1 - GX0) / (x1 - x0), (GY1 - GY0) / (y1 - y0), 1.3)
        G = cv2.resize(G, (int((x1 - x0) * sc), int((y1 - y0) * sc)), interpolation=cv2.INTER_AREA if sc < 1 else cv2.INTER_CUBIC)
        x, y = (VW - G.shape[1]) // 2, GY0 + (GY1 - GY0 - G.shape[0]) // 2; h, w = G.shape[:2]
        img[y:y + h, x:x + w] = (img[y:y + h, x:x + w] * (1 - G[..., 3:] / 255) + G[..., :3]).clip(0, 255)
    _sc = {}
    def sub_layer(ws):
        key = " ".join(ws)
        if key not in _sc:
            f = R.fS("Manrope", 64, "Bold"); sp = f.getlength(" "); wd = [f.getlength(w) for w in ws]; pad = 60; tw = int(sum(wd) + sp * (len(ws) - 1))
            m = Image.new("L", (tw + 2 * pad, 128 + 2 * pad + 40), 0); col = Image.new("RGB", m.size, CHAMP); dm, dc = ImageDraw.Draw(m), ImageDraw.Draw(col); x = pad
            for w, d in zip(ws, wd):
                dm.text((x, pad), w, font=f, fill=255); dc.text((x, pad), w, font=f, fill=GOLD if R.KEY.match(w.rstrip("?")) else CHAMP); x += d + sp
            mm = np.asarray(m, np.float32) / 255; sh = np.roll(np.asarray(m.filter(ImageFilter.GaussianBlur(20)), np.float32) / 255, 6, axis=0)
            a = np.clip(mm + sh * (1 - mm), 0, 1); c = np.asarray(col, np.float32) * (mm / np.maximum(a, 1e-4))[..., None]
            im = Image.fromarray(np.dstack([c.clip(0, 255), a * 255]).astype(np.uint8), "RGBA"); _sc[key] = rgba(im.resize((im.width // 2, im.height // 2), Image.LANCZOS))
        return _sc[key]
    def subs(img, t, s):
        for s0, e0, ws in R.SUBS:
            if s0 <= t < e0 and s["a"] - .05 <= s0 < s["b"]:
                L = sub_layer(ws); put(img, L, (VW - L.shape[1]) // 2, PY + AH - 74 - L.shape[0] // 2, min(1, (t - s0) / .1 + .35)); return

# ---- cut-out Arnold ----
CUT_W = 900 if TALL else 1060; CUT = None
def load_cut():
    global CUT
    raw = subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(CLIP_IN), "-i", f"{WORK}/wan_cta.mp4", "-vf", f"fps={FPS},scale={CUT_W}:{CUT_W}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    CUT = np.frombuffer(raw, np.uint8).reshape(-1, CUT_W, CUT_W, 3)
def cutout(k):
    f = CUT[min(k, len(CUT) - 1)].astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    bgc = np.median(np.vstack([f[:60, :60].reshape(-1, 3), f[:60, -60:].reshape(-1, 3)]), 0); D0 = bgc[1] - max(bgc[0], bgc[2])
    d = g - np.maximum(r, b); a = 1 - np.clip((d - .14 * D0) / (.66 * D0), 0, 1); a = cv2.GaussianBlur(a, (0, 0), .7); a = np.clip((a - .12) / .84, 0, 1)
    c = (f - bgc * (1 - a[..., None])) / np.maximum(a[..., None], .25); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) * 1.0)
    c = np.clip(c, 0, 255); c = 255 * (c / 255) ** 1.06 * 1.03
    inner = cv2.GaussianBlur(a, (0, 0), 7); M = np.float32([[1, 0, 0], [0, 1, 9]]); sh = cv2.warpAffine(inner, M, (CUT_W, CUT_W), borderValue=0)
    rim = np.clip(a - sh, 0, 1) * a                                    # warm light from above and behind
    c = c + rim[..., None] * np.array(GOLD, np.float32) * .85
    if TALL: a = a * (1 - np.clip((np.mgrid[0:CUT_W, 0:1][0].astype(np.float32) - CUT_W * .90) / (CUT_W * .10), 0, 1))
    return np.dstack([c.clip(0, 255), a * 255]).astype(np.float32)

# ---- end cards ----
def text(s, size, font, wt, col):
    f = R.fS(font, size, wt); l, t, r, b = f.getbbox(s, anchor="ls"); im = Image.new("RGBA", (r - l + 40, int(size * 2.9)), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((20 - l, int(size * 2)), s, font=f, fill=col, anchor="ls"); return rgba(im.resize((im.width // 2, im.height // 2), Image.LANCZOS))
if TALL:
    EBG = glow_bg(540, 620, 1000, 950, 1.9); RC = (540, 560); RR = 400
    H1, H2 = text("Watch the", 118, "Cormorant", "SemiBold", CHAMP), text("full video", 138, "Cormorant", "SemiBold", GOLD); YT = scaled(f"{WORK}/yt.png", 330)
else:
    EBG = glow_bg(1400, 560, 1200, 900, 1.9); RC = (1400, 560); RR = 440
    H1, H2 = text("Watch the", 150, "Cormorant", "SemiBold", CHAMP), text("full video", 178, "Cormorant", "SemiBold", GOLD); YT = scaled(f"{WORK}/yt.png", 400)
    PILL = R.pill("Link below", fill=GOLD + (255,), border=GOLD, fg=ONYX, size=50, h=112, padx=52)
    LOGO = scaled(f"{R.D}/ganesha_wordmark_noir.png", 300)
def arrow(sz):
    im = Image.new("RGBA", (sz * 2, sz * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im); w = int(sz * .2); m = sz
    d.line([(m, sz * .2), (m, sz * 1.72)], fill=GOLD, width=w); d.line([(sz * .42, sz * 1.16), (m, sz * 1.76), (sz * 1.58, sz * 1.16)], fill=GOLD, width=w, joint="curve"); return rgba(im.resize((sz, sz), Image.LANCZOS))
ARW = arrow(84)
def ring(img, t):
    q = ease(t / .7); L = np.zeros((VH, VW), np.uint8); c = (int(RC[0] * 16), int(RC[1] * 16))
    cv2.ellipse(L, c, (RR * 16, RR * 16), -90, 0, 360 * q, 255, 4, cv2.LINE_AA, 4)
    a0 = -90 + t * 50
    for s in (0, 180): cv2.ellipse(L, c, ((RR + 34) * 16, (RR + 34) * 16), a0 + s, 0, 70 * q, 140, 2, cv2.LINE_AA, 4)
    L = L.astype(np.float32) / 255
    L = np.maximum(L, cv2.GaussianBlur(L, (0, 0), 10) * 1.3); img[:] = img * (1 - L[..., None] * .9).clip(0, 1) + np.array(GOLD, np.float32) * L[..., None] * .9
def rise(t, t0, d=.45): q = ease((t - t0) / d); return q, int(34 * (1 - q))
def endcard(t):
    img = EBG.copy(); ring(img, t)
    q = min(1, max(0, t / .5)); back = 1 + 1.9 * (q - 1) ** 3 + .9 * (q - 1) ** 2; C = cutout(int(round(t * FPS)))
    if TALL:
        put(img, C, (VW - CUT_W) // 2, 150 + 260 * (1 - back), ease((t + .07) / .16))
        a, y = rise(t, .10); w, h = 860, 420; box = R.cached("endbox", lambda: R.glass(w, h, 44, ONYX + (236,), GOLD + (230,))); Y0 = 975
        put(img, box, (VW - w) // 2, Y0 + y, a)
        for s, yc, t0 in ((YT, Y0 + 70, .55), (H1, Y0 + 204, .15), (H2, Y0 + 322, .28)):
            a, y = rise(t, t0); put(img, s, (VW - s.shape[1]) // 2, yc - s.shape[0] // 2 + y, a)
    else:
        put(img, C, RC[0] - CUT_W // 2, VH - CUT_W + 24 + 300 * (1 - back), ease((t + .07) / .16)); X = 120
        put(img, LOGO, X, 84, ease(t / .4))
        for s, yc, t0, dx in ((YT, 318, .5, 0), (H1, 482, .12, -10), (H2, 646, .25, -10)):
            a, y = rise(t, t0); put(img, s, X + dx, yc - s.shape[0] // 2 + y, a)
        a, y = rise(t, 1.95, .35); put(img, PILL, X, 800 + y, a)
        put(img, ARW, X + PILL.shape[1] + 34, 800 + 14 + y + 12 * math.sin(max(0, t - 2.0) * 7), a)
    return img

def scene(r, frame):
    k, s, t = at(r)
    if s is None: return endcard(t), k
    p = s["p"]
    if TALL:
        img = BG.copy(); panel(img, frame, p, t); graphics(img, p, t); put(img, LOGO, 56, 250); subs(img, t, s)
    else: img, _ = R.frame_at(t, frame)
    return img, k
def punch(img, d):                                                     # quick push-in and a gold sweep on every cut
    q = 1 - ease(d / .28)
    if q <= 0: return img
    z = 1 + .07 * q; M = np.float32([[z, 0, VW / 2 * (1 - z)], [0, z, (1400 if TALL else VH / 2) * (1 - z)]])
    img = cv2.warpAffine(img.astype(np.float32), M, (VW, VH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    c = -.3 * VW + 1.7 * VW * (d / .28); band = np.exp(-((xx + yy * .35 - c) / (VW * .10)) ** 2)[..., None]
    return img + band * np.array(GOLD, np.float32) * .42 * math.sin(math.pi * min(1, d / .28))

def audio(out):
    import soundfile as sf
    from scipy.signal import butter, sosfilt
    SR = 48000; n = int(TOTAL * SR); v = np.zeros(n + SR, np.float32)
    for s in SEGS:
        x, _ = sf.read(f"{WORK}/aff/vo_w/p{s['p']}.wav", dtype="float32"); i0, i1 = int((s["a"] - o[s["p"]]) * SR), int((s["b"] - o[s["p"]]) * SR)
        x = x[max(0, i0):i1].copy(); f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); j = int(s["r0"] * SR) + max(0, -i0); v[j:j + len(x)] += x
    c, _ = sf.read(f"{WORK}/cta.wav", dtype="float32"); c = c[int(CLIP_IN * SR):]; act = lambda y: np.sqrt((y[np.abs(y) > .02] ** 2).mean())
    c *= act(v) / act(c); j = int(CTA0 * SR); c = c[:len(v) - j]; v[j:j + len(c)] += c; v = v[:n]
    m, _ = sf.read(f"{WORK}/mus.wav", dtype="float32"); m = m[int((17.45 - TOTAL) * SR):][:n]; m = np.pad(m, (0, n - len(m)))
    e = np.sqrt(np.convolve(v ** 2, np.ones(9600) / 9600, "same")); duck = 1 - .45 * np.clip(e / .05, 0, 1); m = m * duck * .17
    m[:int(.05 * SR)] *= np.linspace(0, 1, int(.05 * SR)); m[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))
    fx = np.zeros(n + SR, np.float32); rng = np.random.default_rng(2)
    for k, t0 in enumerate([s["r0"] for s in SEGS[1:]] + [CTA0]):
        L = int(.42 * SR); env = np.sin(np.linspace(0, np.pi, L)) ** 2; w = sosfilt(butter(2, [500, 5200], "band", fs=SR, output="sos"), rng.normal(0, 1, L)) * env; j = int((t0 - .2) * SR); fx[j:j + L] += w * .02
    L = int(.7 * SR); tt = np.arange(L) / SR; fx[int(CTA0 * SR):int(CTA0 * SR) + L] += np.sin(2 * np.pi * (48 * tt + 30 * (1 - np.exp(-tt * 18)) / 18)) * np.exp(-tt * 7) * .15
    sf.write(out[:-4] + "_vo.wav", v, SR)
    sf.write(out, v + m + fx[:n], SR)

def main():
    print(MODE, [(s["p"], round(s["a"], 2), round(s["b"] - s["a"], 2)) for s in SEGS], "cta", round(CTA0, 2), "total", round(TOTAL, 2), flush=True)
    if MODE == "audio": return audio(OUTV)
    load_cut(); PV = [float(x) for x in ARGV[ARGV.index("--preview") + 1].split(",")] if "--preview" in ARGV else None
    f0, f1 = map(int, ARGV[ARGV.index("--range") + 1:][:2]) if "--range" in ARGV else (0, NF); enc = None
    if not PV: enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{VW}x{VH}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-threads", "2", "-pix_fmt", "yuv420p", OUTV], stdin=subprocess.PIPE)
    ck, rd = None, None
    for j in ([int(round(x * FPS)) for x in PV] if PV else range(f0, min(f1, NF))):
        r = j / FPS; k, s, t = at(r); fr = None
        if s is not None:
            c = next(c for c in R.CLIPS if c["sec"] == s["p"]); ct = R.clip_time(c, t - c["t0"])
            if PV: q = R.Reader(c["f"], 1920, 1080, t0=ct); fr = q.next(); q.p.kill()
            else:
                if k != ck: ck = k; rd = R.SeqReader(c["f"])
                fr = rd.get(ct * FPS)
            fr = fr.astype(np.uint8)
        img, k = scene(r, fr); st = CTA0 if s is None else s["r0"]
        if k > 0: img = punch(img, r - st)
        out = (img + DITHER).clip(0, 255).astype(np.uint8)
        if enc: enc.stdin.write(out.tobytes())
        else: Image.fromarray(out).save(f"{ARGV[ARGV.index('--preview') + 2]}/{MODE}_{r:05.2f}.png")
    if enc: enc.stdin.close(); enc.wait()
main()

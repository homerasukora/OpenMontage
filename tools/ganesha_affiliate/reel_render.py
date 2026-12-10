"""Two 9:16 reels cut from a YouTube video («Agent Program» = --src aff, «Referral Program» = --src ref) (same voice, clips and graphics, re-laid out vertically).
Layout 1080×1920: Arnold on top (1:1 crop of the 1080p clip around the head), gold seam, animated graphics below,
word subtitles on the seam, CTA end card («Link in bio» for Instagram / «Link in the description» for Shorts).
usage: reel_render.py <1|2> out.mp4 [--src aff|ref] [--cta bio|desc] [--preview t1,t2,... outdir]"""
import sys, importlib.util, numpy as np, cv2, subprocess, math, re
from PIL import Image, ImageDraw, ImageFilter

REEL = sys.argv[1]; OUTV = sys.argv[2]
CTA = sys.argv[sys.argv.index("--cta") + 1] if "--cta" in sys.argv else "bio"
SRC = sys.argv[sys.argv.index("--src") + 1] if "--src" in sys.argv else "aff"
PREV = [float(x) for x in sys.argv[sys.argv.index("--preview") + 1].split(",")] if "--preview" in sys.argv else None
PREV_DIR = sys.argv[sys.argv.index("--preview") + 2] if PREV else None

sys.argv = ["aff_render.py", "x"]
spec = importlib.util.spec_from_file_location(SRC, f"/home/user/OpenMontage/tools/ganesha_affiliate/{SRC}_render.py")
R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)
o, cue, ease, over, rgba, fS = R.OFF, R.cue, R.ease, R.over, R.rgba, R.fS
GOLD, CHAMP, ONYX, EMERALD = R.GOLD, R.CHAMP, R.ONYX, R.EMERALD
VW, VH, FPS = 1080, 1920, 30

# ---------------- reel plans: (part, from, to) in original video time ----------------
def part_end(p): return R.END(p) if p != "16" else R.SPEECH_END
CTA_SEG = ("16", cue("16", "message" if SRC == "aff" else "talk") - .12, R.SPEECH_END + 2.6)
PLANS = {} if SRC != "aff" else {
    "1": [("01", o["01"], part_end("01")), ("05", o["05"], part_end("05")), ("06", o["06"], part_end("06")),
          ("08", o["08"], part_end("08")), CTA_SEG],
    "2": [("09", cue("09", "what") - .1, part_end("09")), ("10", o["10"], part_end("10")), ("11", o["11"], part_end("11")),
          ("12", o["12"], part_end("12")), ("13", o["13"], part_end("13")), CTA_SEG],
}
if SRC == "ref":
    PLANS = {"1": [("01", o["01"], part_end("01")), ("02", o["02"], part_end("02")), ("03", o["03"], part_end("03")),
                   ("07", o["07"], part_end("07")), CTA_SEG],
             "2": [("10", o["10"], part_end("10")), ("09", o["09"], part_end("09")), ("05", o["05"], part_end("05")),
                   ("06", o["06"], part_end("06")), CTA_SEG]}
PLAN = PLANS[REEL]
SEGS, acc = [], 0.0
for p, a, b in PLAN: SEGS.append(dict(p=p, a=a, b=b, r0=acc)); acc += b - a
TOTAL = acc; NF = int(round(TOTAL * FPS))
def at(r):
    for k, s in enumerate(SEGS):
        if r < s["r0"] + (s["b"] - s["a"]) or k == len(SEGS) - 1: return k, s, s["a"] + (r - s["r0"])

# graphics crop box (16:9 coords) per part
BOX = {"01": (1110, 145, 1850, 885), "05": (690, 50, 1740, 890), "06": (1185, 165, 1855, 735), "08": (1215, 165, 1865, 630),
       "09": (660, 45, 1760, 830), "10": (660, 45, 1760, 830), "11": (1155, 145, 1865, 585), "12": (640, 50, 1780, 795),
       "13": (630, 165, 1805, 795)}
if SRC == "ref":
    BOX = {"01": (1110, 140, 1850, 880), "02": (1390, 130, 1880, 740), "03": (620, 50, 1890, 870), "07": (1170, 180, 1870, 550),
           "10": (650, 200, 1770, 840), "09": (640, 50, 1780, 680), "05": (600, 50, 1820, 640), "06": (610, 50, 1810, 700)}
AH = 760                                           # Arnold panel height
GX0, GY0, GX1, GY1 = 20, 800, VW - 20, 1610          # graphics area
MAXSC = 1.45

# ---------------- background ----------------
yy, xx = np.mgrid[0:VH, 0:VW].astype(np.float32)
r = np.sqrt(((xx - VW * .5) / (VW * .9)) ** 2 + ((yy - VH * .62) / (VH * .45)) ** 2)
G = np.clip(1 - r, 0, 1) ** 1.8
BG = np.array(ONYX, np.float32) + G[..., None] * (np.array(EMERALD, np.float32) * 1.5 - np.array(ONYX, np.float32))
_l = Image.new("L", (VW, VH), 0); _d = ImageDraw.Draw(_l)
for i in range(12): _d.line([(0, AH + 90 + i * 100), (VW, AH + 90 + i * 100)], fill=10)
BG = BG + np.asarray(_l, np.float32)[..., None] / 255 * np.array(GOLD, np.float32) * .5
DITHER = np.random.default_rng(5).uniform(-1, 1, (VH, VW, 1)).astype(np.float32)
FADE = np.clip((yy[:AH, :1] - (AH - 260)) / 260, 0, 1)[..., None] ** 1.3     # bottom of the Arnold panel melts into the background
SEAM = np.zeros((40, VW), np.float32); cv2.line(SEAM, (60, 20), (VW - 60, 20), 1.0, 2, cv2.LINE_AA)
SEAM = np.maximum(SEAM, cv2.GaussianBlur(SEAM, (0, 0), 6) * .7)
_wm = Image.open(f"{R.D}/ganesha_wordmark_noir.png").convert("RGBA"); _wm = _wm.resize((210, round(_wm.height * 210 / _wm.width)), Image.LANCZOS)
LOGO = rgba(_wm)
LOGO_Y = 1640
_pl = Image.new("RGBA", ((230 + 44) * 2, (_wm.height + 32) * 2), (0, 0, 0, 0))
ImageDraw.Draw(_pl).rounded_rectangle([0, 0, _pl.width - 1, _pl.height - 1], radius=40, fill=ONYX + (200,))
PLATE = rgba(_pl.resize((_pl.width // 2, _pl.height // 2), Image.LANCZOS))

def put_img(dst, src, x, y, a=1.0):
    h, w = src.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(VW, x + w), min(VH, y + h)
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; al = s[..., 3:] / 255 * a
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - al) + s[..., :3] * al

# ---------------- Arnold panel ----------------
def arnold(frame, p, pt):
    hx, hy = R.HEAD["side" if p in R.SIDE else "front"]
    c = next(c for c in R.CLIPS if c["sec"] == p)
    z = sum(1 for j in c["jumps"] if pt - c["t0"] >= j) % 2          # jump cut -> slightly tighter framing
    cw = 1080 if not z else 980; ch = int(cw * AH / VW)
    x0 = int(min(max(hx - cw // 2, 0), 1920 - cw)); y0 = int(max(0, hy - (300 if not z else 285) * cw / 1080))
    crop = np.ascontiguousarray(frame[y0:y0 + ch, x0:x0 + cw])
    if cw != VW: crop = cv2.resize(crop, (VW, AH), interpolation=cv2.INTER_LANCZOS4)
    return crop.astype(np.float32)

# ---------------- graphics layer from the 16:9 scene code ----------------
def layer16(p, t):
    """render the part's graphics on black and on white, recover RGBA."""
    out = []
    for bg in (0.0, 255.0):
        img = np.full((R.H, R.W, 3), bg, np.float32)
        if SRC == "ref":
            if R.MODES[p][0]: getattr(R, "sc" + p)(img, None, t)
            else: R.cam_overlays(img, t, p)
        elif p in ("04", "05", "07", "09", "10", "12", "13", "15"):
            {"04": R.sc04, "05": R.sc05, "07": R.sc07, "09": R.sc09, "10": R.sc09, "12": R.sc12, "13": R.sc13, "15": R.sc15}[p](img, None, t)
        else: R.cam_overlays(img, t, p)
        out.append(img)
    i0, i1 = out
    a = np.clip(1 - (i1 - i0).mean(2, keepdims=True) / 255, 0, 1)
    rgb = np.where(a > 1e-3, i0 / np.maximum(a, 1e-3), 0)
    return np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.float32)
def graphics(img, p, t):
    L = layer16(p, t); x0, y0, x1, y1 = BOX[p]
    L = L[y0:y1, x0:x1]
    sc = min((GX1 - GX0) / (x1 - x0), (GY1 - GY0) / (y1 - y0), MAXSC)
    L = cv2.resize(L, (int((x1 - x0) * sc), int((y1 - y0) * sc)), interpolation=cv2.INTER_AREA if sc < 1 else cv2.INTER_CUBIC)
    put_img(img, L, (VW - L.shape[1]) // 2, GY0 + (GY1 - GY0 - L.shape[0]) // 2)

# ---------------- subtitles (vertical) ----------------
_sc = {}
def sub_layer(ws):
    key = " ".join(ws)
    if key in _sc: return _sc[key]
    S = 2; f = fS("Manrope", 62, "Bold"); sp = f.getlength(" "); wd = [f.getlength(w) for w in ws]; tw = int(sum(wd) + sp * (len(ws) - 1))
    pad = 30 * S; hh = 62 * S + 2 * pad + 20 * S
    m = Image.new("L", (tw + 2 * pad, hh), 0); col = Image.new("RGB", m.size, CHAMP)
    dm, dc = ImageDraw.Draw(m), ImageDraw.Draw(col); x = pad
    for w, d in zip(ws, wd):
        dm.text((x, pad), w, font=f, fill=255); dc.text((x, pad), w, font=f, fill=GOLD if R.KEY.match(w.rstrip("?")) else CHAMP); x += d + sp
    mm = np.asarray(m, np.float32) / 255
    sh = np.roll(np.asarray(m.filter(ImageFilter.GaussianBlur(10 * S)), np.float32) / 255, 3 * S, axis=0)
    a = np.clip(mm + sh * (1 - mm), 0, 1); rgb = np.asarray(col, np.float32) * (mm / np.maximum(a, 1e-4))[..., None]
    im = Image.fromarray(np.dstack([rgb.clip(0, 255), a * 255]).astype(np.uint8), "RGBA")
    _sc[key] = rgba(im.resize((im.width // S, im.height // S), Image.LANCZOS)); return _sc[key]
def subs(img, t, a_seg, b_seg):
    for s0, e0, ws in R.SUBS:
        if s0 <= t < e0 and s0 >= a_seg - .05 and s0 < b_seg:
            L = sub_layer(ws); put_img(img, L, (VW - L.shape[1]) // 2, AH - 70 - L.shape[0] // 2, min(1, (t - s0) / .1 + .35)); return

# ---------------- CTA ----------------
END_B = R.card([("Manrope", 30, "Bold", f"ASK ABOUT YOUR {'AGENT' if SRC == 'aff' else 'REFERRAL'} COMMISSION", GOLD, .30),
                ("Manrope", 52, "Bold", "Message our manager" if SRC == "aff" else "Talk to our manager", CHAMP, .64)],
               860, 190, icons=[("plane", 64, 44, 63)])
END_LINK = R.pill("Link in bio" if CTA == "bio" else "Link in the description", ic="down", fill=GOLD + (255,), border=GOLD, fg=ONYX, size=48, h=108, padx=50)
_lb = Image.open(f"{R.D}/ganesha_wordmark_noir.png").convert("RGBA"); _lb = _lb.resize((480, round(_lb.height * 480 / _lb.width)), Image.LANCZOS)
END_LOGO = rgba(_lb)
def cta(img, t, t0):
    m = ease((t - R.SPEECH_END - .1) / .9)                         # after the voice: the block glides to the screen centre
    cy = int(round(1180 + (VH // 2 - 1180) * m))
    a = ease((t - t0) / .45)
    put_img(img, END_LOGO, (VW - END_LOGO.shape[1]) // 2, cy - 260, a)
    put_img(img, END_B, (VW - END_B.shape[1]) // 2, cy - 110 + int(20 * (1 - a)), a)
    lk = ease((t - t0 - .35) / .45)
    put_img(img, END_LINK, (VW - END_LINK.shape[1]) // 2, cy + 130 + int(16 * (1 - lk)), lk)

# ---------------- compose ----------------
def compose(r, frame):
    k, s, t = at(r); p = s["p"]
    img = BG.copy()
    arn_a = 1.0 if p != "16" else 1 - ease((t - R.SPEECH_END) / .5)
    if arn_a > 0:
        A = arnold(frame, p, t)
        reg = img[:AH]; reg[:] = reg * (1 - arn_a * (1 - FADE)) + A * arn_a * (1 - FADE)
        sa = arn_a
        img[AH - 20:AH + 20] = img[AH - 20:AH + 20] * (1 - SEAM[..., None] * sa) + np.array(GOLD, np.float32) * SEAM[..., None] * sa
    if p == "16": cta(img, t, s["a"])
    else: graphics(img, p, t)
    la = 1.0 if p != "16" else 1 - ease((t - s["a"]) / .3)       # small logo under the graphics; gone when the CTA card comes in
    if la > 0: put_img(img, LOGO, (VW - LOGO.shape[1]) // 2, LOGO_Y, la)
    if t < R.SPEECH_END + .05: subs(img, t, s["a"], s["b"])
    return img, k

def main():
    if PREV:
        for r in PREV:
            k, s, t = at(r); c = next(c for c in R.CLIPS if c["sec"] == s["p"])
            rd = R.Reader(c["f"], 1920, 1080, t0=R.clip_time(c, t - c["t0"])); fr = rd.next(); rd.p.kill()
            img, _ = compose(r, fr)
            Image.fromarray((img + DITHER).clip(0, 255).astype(np.uint8)).save(f"{PREV_DIR}/r{REEL}_{r:05.2f}.png")
        return
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{VW}x{VH}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", OUTV], stdin=subprocess.PIPE)
    ck, rd = None, None; prev = None; fade_from = None; ft0 = -1; pk = -1
    for j in range(NF):
        r = j / FPS; k, s, t = at(r); c = next(c for c in R.CLIPS if c["sec"] == s["p"])
        if (k, c["sec"]) != ck:
            if rd: rd.p.kill()
            ck = (k, c["sec"]); rd = R.SeqReader(c["f"])
        fr = rd.get(R.clip_time(c, t - c["t0"]) * FPS)
        img, k = compose(r, fr.astype(np.uint8) if fr.dtype != np.uint8 else fr)
        if pk >= 0 and k != pk: fade_from, ft0 = prev, r
        if fade_from is not None and r - ft0 < .22:
            q = ease((r - ft0) / .22); img = fade_from * (1 - q) + img * q
        prev, pk = img, k
        enc.stdin.write((img + DITHER).clip(0, 255).astype(np.uint8).tobytes())
        if j % 300 == 0: print(j, NF, flush=True)
    rd.p.kill(); enc.stdin.close(); enc.wait()

if __name__ == "__main__":
    print("reel", REEL, "segments", [(s["p"], round(s["a"], 2), round(s["b"], 2)) for s in SEGS], "total", round(TOTAL, 2))
    main()

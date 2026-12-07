"""Ganesha Pay talking mid-roll banner: the generated presenter says «Looking for an online job in India? Learn P2P
processing with Ganesha Pay — and work from home! Link below!» Lip-synced video (Seedance 2.5) + the clean voice track,
the original Ganesha Pay logo placed on the laptop lid in every frame (tracked, hidden where a hand covers the lid),
phrase captions with gold key words, a top logo plate, a «Link below» button, a card frame with a gold glow line.
usage: talk_banner.py <video> <lid quads json> <voice wav> <lag s> <fmt: 21|34> <out dir> [--preview]
outputs: ganesha_talk_<fmt>_alpha.mov / _green.mp4 / _full.mp4  (21 = 1920x960, 34 = 1080x1440)"""
import sys, os, json, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

VID, QJ, VOICE, LAG, FMT, OUT = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), sys.argv[5], sys.argv[6]
PREV = "--preview" in sys.argv; os.makedirs(OUT, exist_ok=True)
FONTS = os.environ.get("GP_FONTS", "/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad/fonts")
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ganesha_pay_wordmark_noir.png")
ONYX = (10, 11, 10); GOLD = (207, 165, 74); CHAMP = (240, 228, 196); WHITE = (250, 247, 240)
S = 2
# phrases: (start, end) in the voice file at final speed; LAG is added. Key words in gold.
PHRASES = [(0.14, 1.75, [("Looking for an ", 0), ("online job", 1), (" | in India?", 0)]),          # "|" = line break
           (1.96, 4.15, [("Learn ", 0), ("P2P processing", 1), (" | with ", 0), ("Ganesha Pay", 1)]),
           (4.22, 5.40, [("and ", 0), ("work from home!", 1)])]
T_CTA = 5.50 + LAG
if len(sys.argv) > 7 and sys.argv[7].endswith(".json"):          # phrase times measured on the lips (phrase_align.py); the voice is pre-aligned
    TM = json.load(open(sys.argv[7]))
    PHRASES = [(TM[i][0], TM[i][1], PHRASES[i][2]) for i in range(3)]; T_CTA = TM[3][0] - .05; LAG = 0.0

def font(name, size, var):
    f = ImageFont.truetype(f"{FONTS}/{name}.ttf", size * S); f.set_variation_by_name(var); return f

def rich_caption(parts, size, maxw):
    """parts: [(text, gold?)] -> RGBA layer, wrapped by words to maxw, centered lines, soft shadow."""
    f = font("Manrope", size, "ExtraBold")
    words = [(w, g) for t, g in parts for w in t.replace("  ", " ").split(" ") if w != ""]
    sp = f.getlength(" "); lines, cur, cw = [], [], 0
    for w, g in words:
        if w == "|": lines.append(cur); cur, cw = [], 0; continue
        wl = f.getlength(w)
        if cur and cw + sp + wl > maxw * S: lines.append(cur); cur, cw = [], 0
        cur.append((w, g)); cw += (sp if len(cur) > 1 else 0) + wl
    if cur: lines.append(cur)
    asc, desc = f.getmetrics(); lh = int((asc + desc) * 1.02)
    wid = int(max(sum(f.getlength(w) for w, _ in l) + sp * (len(l) - 1) for l in lines)) + 40 * S
    hei = lh * len(lines) + 30 * S
    im = Image.new("RGBA", (wid, hei), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i, l in enumerate(lines):
        lw = sum(f.getlength(w) for w, _ in l) + sp * (len(l) - 1); x = (wid - lw) / 2
        for w, g in l:
            d.text((x, 12 * S + i * lh), w, font=f, fill=(GOLD if g else WHITE) + (255,)); x += f.getlength(w) + sp
    a = np.array(im.resize((wid // S, hei // S), Image.LANCZOS)).astype(np.float32)
    ta = a[..., 3:] / 255; sa = cv2.GaussianBlur(a[..., 3], (0, 0), 6)[..., None] / 255 * .9
    oa = ta + sa * (1 - ta); rgb = a[..., :3] * ta / np.maximum(oa, 1e-4)
    return np.concatenate([rgb, oa * 255], -1)

def pill(text, size, h):
    f = font("Manrope", size, "ExtraBold"); padx = 40; icw = int(h * .42)
    tw = int(f.getlength(text) / S); w = tw + 2 * padx + icw + 16
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, h * S - 1], radius=h * S // 2, fill=GOLD + (255,))
    d.text((padx * S, h * S // 2), text, font=f, fill=ONYX, anchor="lm")
    cx, cy, r = (padx + tw + 16 + icw / 2) * S, h * S / 2, icw * S / 2; lw = max(3, int(h * .07)) * S
    d.line([(cx, cy - r * .9), (cx, cy + r * .8)], fill=ONYX, width=lw)
    d.line([(cx - r * .7, cy + r * .1), (cx, cy + r * .85), (cx + r * .7, cy + r * .1)], fill=ONYX, width=lw, joint="curve")
    return np.array(im.resize((w, h), Image.LANCZOS)).astype(np.float32)

def logo_plate(width):
    lg = Image.open(LOGO).convert("RGBA"); lg = lg.resize((width, round(lg.height * width / lg.width)), Image.LANCZOS)
    pw, ph = width + 56, lg.height + 30
    pl = Image.new("RGBA", (pw * S, ph * S), (0, 0, 0, 0))
    ImageDraw.Draw(pl).rounded_rectangle([0, 0, pw * S - 1, ph * S - 1], radius=ph * S // 2, fill=ONYX + (205,), outline=GOLD + (130,), width=2 * S)
    pl = pl.resize((pw, ph), Image.LANCZOS); pl.alpha_composite(lg, (28, 15))
    return np.array(pl).astype(np.float32)

def over(dst, src, x, y, a=1.0):
    h, w = src.shape[:2]; H, W = dst.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; al = s[..., 3:] / 255 * a
    dst[y0:y1, x0:x1, :3] = dst[y0:y1, x0:x1, :3] * (1 - al) + s[..., :3] * al

ease = lambda x: 1 - (1 - min(1, max(0, x))) ** 3
def back(x):
    x = min(1, max(0, x)); c = 1.70158 * 1.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

# ---------- the logo on the lid ----------
# LID_LOGO=<png> puts another mark on the lid (e.g. the Apple mark) as polished metal, LID_LOGO_W = share of the lid width
LID_FILE = os.environ.get("LID_LOGO"); LID_FILE = None if LID_FILE == "none" else LID_FILE; LID_METAL = bool(LID_FILE)
LOGO_BGRA = cv2.imread(LID_FILE or LOGO, cv2.IMREAD_UNCHANGED).astype(np.float32); LID_LAB = None
LID_W = float(os.environ.get("LID_LOGO_W", "0.19" if LID_METAL else "0.56"))
def lid_logo(frame, Q):
    lh, lw = LOGO_BGRA.shape[:2]; Q = np.array(Q, np.float32)
    def P(u, v): t = Q[0] + (Q[1] - Q[0]) * u; b = Q[3] + (Q[2] - Q[3]) * u; return t + (b - t) * v
    Wd = LID_W; lidw = np.linalg.norm(Q[1] - Q[0]); lidh = np.linalg.norm(Q[3] - Q[0])
    Hd = Wd * lidw * lh / lw / lidh; u0, u1, v0, v1 = .5 - Wd / 2, .5 + Wd / 2, .5 - Hd / 2, .5 + Hd / 2
    dst = np.array([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], np.float32)
    M = cv2.getPerspectiveTransform(np.array([[0, 0], [lw, 0], [lw, lh], [0, lh]], np.float32), dst)
    H, W = frame.shape[:2]
    warp = cv2.warpPerspective(LOGO_BGRA, M, (W, H), flags=cv2.INTER_AREA)
    warp = cv2.GaussianBlur(warp, (0, 0), 0.5)
    lab = cv2.cvtColor(frame.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)   # show the logo only where the lid is seen
    global LID_LAB
    if LID_LAB is None:                                                                # lid colour from the first frame
        m = np.zeros(frame.shape[:2], np.uint8); C = Q.mean(0)
        cv2.fillConvexPoly(m, ((Q - C) * .6 + C).astype(np.int32), 1); LID_LAB = np.median(lab[m > 0], 0)
    dist = np.sqrt(((lab - LID_LAB) ** 2 * [1.0, 2.0, 2.0]).sum(-1))
    lid = cv2.morphologyEx((dist < 30).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    lid = cv2.GaussianBlur(cv2.erode(lid, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.2)
    a = warp[..., 3:] / 255 * 0.95 * lid[..., None]
    if LID_METAL:                                    # polished mark: a lighter, slightly cool tone of the lid, soft top-to-bottom sheen
        ys = np.nonzero(warp[..., 3] > 8)[0]
        L = LID_LAB.copy(); L[0] = min(255, L[0] + 56); L[1] = 128 + (L[1] - 128) * .3; L[2] = 128 + (L[2] - 128) * .3 - 2
        base = cv2.cvtColor(np.uint8([[np.clip(L, 0, 255)]]), cv2.COLOR_LAB2BGR)[0, 0].astype(np.float32)
        if len(ys):
            g = np.clip((np.arange(H, dtype=np.float32) - ys.min()) / max(1, ys.max() - ys.min()), 0, 1)
            sheen = (1.10 - .22 * g)[:, None, None]
        else: sheen = 1.0
        col = np.clip(base[None, None] * sheen, 0, 255)
        return frame * (1 - a * .9) + col * a * .9
    return frame * (1 - a) + warp[..., :3] * a

# ---------- layout per format ----------
qd = json.load(open(QJ)); QUADS = qd["quads"]
cap = cv2.VideoCapture(VID); FPS = cap.get(cv2.CAP_PROP_FPS); N = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
VW, VH = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
DUR = N / FPS
if FMT == "21":
    W, H = 1920, 960; CROP = (0, 30, VW, int(VW / 2))                    # x, y, w, h in the source
    caps = [rich_caption(p, 60, 860) for *_, p in PHRASES]
    cap_xy = lambda c: (W - c.shape[1] - 60 + (c.shape[1] - c.shape[1]) // 2, H - c.shape[0] - 52)
    cta = pill("Link below", 52, 120); cta_xy = (W - cta.shape[1] - 120, H - cta.shape[0] - 70)
    logo = logo_plate(320); GRAD = lambda yy, xx: np.clip((yy - .5) / .5, 0, 1) ** 1.3 * .78 * np.clip((xx - .45) / .2, 0, 1)
else:
    W, H = 1080, 1440; CROP = (0, 0, VW, VH)
    caps = [rich_caption(p, 54, 960) for *_, p in PHRASES]
    cap_xy = lambda c: ((W - c.shape[1]) // 2, H - c.shape[0] - 40)
    cta = pill("Link below", 50, 116); cta_xy = ((W - cta.shape[1]) // 2, H - cta.shape[0] - 56)
    logo = logo_plate(300); GRAD = lambda yy, xx: np.clip((yy - .80) / .20, 0, 1) ** 1.1 * .9 + 0 * xx
yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]; xx = np.linspace(0, 1, W, dtype=np.float32)[None, :, None]
G = GRAD(yy, xx)

def frames():
    cap = cv2.VideoCapture(VID); j = 0
    while True:
        ok, fr = cap.read()
        if not ok: break
        t = j / FPS
        fr = fr.astype(np.float32)
        if os.environ.get("LID_LOGO") != "none": fr = lid_logo(fr, QUADS[min(j, len(QUADS) - 1)])   # LID_LOGO=none: plain lid
        x, y, w, h = CROP; fr = fr[y:y + h, x:x + w]
        fr = cv2.resize(fr, (W, H), interpolation=cv2.INTER_LANCZOS4)
        bl = cv2.GaussianBlur(fr, (0, 0), 1.2); fr = np.clip(fr * 1.35 - bl * .35, 0, 255)       # light sharpen after upscale
        img = cv2.cvtColor(fr.astype(np.float32), cv2.COLOR_BGR2RGB) * (1 - G)
        over(img, logo, 40 if os.environ.get("PLATE") == "left" else (W - logo.shape[1]) // 2, 30, ease(t / .3))   # PLATE=left: top-left corner
        for (a, b, _), c in zip(PHRASES, caps):
            a, b = a + LAG, b + LAG
            if a - .08 <= t < b + .12:
                q = ease((t - a + .08) / .18); o = 1 - ease((t - b) / .12)
                cx, cy = cap_xy(c); over(img, c, cx, cy + int(14 * (1 - q)), q * o)
        if t >= T_CTA:
            q = back((t - T_CTA) / .35); sc = .6 + .4 * q
            bb = cv2.resize(cta, (max(2, int(cta.shape[1] * sc)), max(2, int(cta.shape[0] * sc))), interpolation=cv2.INTER_LINEAR)
            bob = int(6 * np.sin(max(0, t - T_CTA - .4) * 7))
            over(img, bb, cta_xy[0] + (cta.shape[1] - bb.shape[1]) // 2, cta_xy[1] + (cta.shape[0] - bb.shape[0]) // 2 + bob, min(1, (t - T_CTA) / .15))
        yield t, img; j += 1

def card_assets(cw, ch, R):
    m = Image.new("L", (cw * 2, ch * 2), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, cw * 2 - 1, ch * 2 - 1], radius=R * 2, fill=255)
    mask = np.array(m.resize((cw, ch), Image.LANCZOS)).astype(np.float32)[..., None] / 255
    b = Image.new("L", (cw * 2, ch * 2), 0); ImageDraw.Draw(b).rounded_rectangle([1, 1, cw * 2 - 2, ch * 2 - 2], radius=R * 2, outline=255, width=7)
    border = np.array(b.resize((cw, ch), Image.LANCZOS)).astype(np.float32)[..., None] / 255
    # gold glow line along the bottom edge (like the reference banner's light strip)
    gl = np.zeros((ch, cw), np.float32); y = ch - 5; xs = np.linspace(-1, 1, cw)
    gl[y - 2:y + 2] = (1 - np.abs(xs) ** 2.2)[None] ; glow = cv2.GaussianBlur(gl, (0, 0), 7) * 2.2 + gl
    glow = np.clip(glow, 0, 1)[..., None] * mask
    return mask, border, glow

def render():
    M = 28 if FMT == "34" else 34; cw, ch = W - 2 * M, H - 2 * M; R = 40
    mask, border, glow = card_assets(cw, ch, R)
    audio = ["-i", VOICE, "-filter_complex", f"[1:a]adelay={int(LAG * 1000)}:all=1,apad[a]", "-map", "0:v", "-map", "[a]"]
    def enc(args, out, pix):
        return subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", pix, "-s", f"{W}x{H}", "-r", f"{FPS}", "-i", "-",
                                 *audio, "-t", f"{DUR:.3f}", *args, out], stdin=subprocess.PIPE)
    if PREV:
        for t, img in frames():
            if any(abs(t - k) < .5 / FPS for k in (1.2, 3.2, 5.0, 6.4)):
                cv2.imwrite(f"{OUT}/tprev_{FMT}_{t:.1f}.jpg", cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
        return
    x264 = ["-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
    full = enc(x264, f"{OUT}/ganesha_talk_{FMT}_full.mp4", "rgb24")
    alpha = enc(["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-c:a", "pcm_s16le"], f"{OUT}/ganesha_talk_{FMT}_alpha.mov", "rgba")
    green = enc(x264, f"{OUT}/ganesha_talk_{FMT}_green.mp4", "rgb24")
    for t, img in frames():
        full.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
        card = cv2.resize(img, (cw, ch), interpolation=cv2.INTER_AREA)
        card = card * (1 - border * .85) + np.array(GOLD, np.float32) * border * .85
        card = card * (1 - glow) + np.array((255, 214, 140), np.float32) * glow
        rgba = np.concatenate([card, mask * 255], -1)
        if t < .35: sc = .75 + .25 * back(t / .35)                     # opaque pop (clean chroma key), stays inside the frame
        elif t > DUR - .22: sc = max(.02, 1 - ((t - (DUR - .22)) / .22) ** 2)
        else: sc = 1.0
        if abs(sc - 1) > 1e-3: rgba = cv2.resize(rgba, (max(2, int(cw * sc)), max(2, int(ch * sc))), interpolation=cv2.INTER_LINEAR)
        frame = np.zeros((H, W, 4), np.float32)
        y0, x0 = (H - rgba.shape[0]) // 2, (W - rgba.shape[1]) // 2
        ys, xs = max(0, -y0), max(0, -x0); y0, x0 = max(0, y0), max(0, x0)
        part = rgba[ys:ys + H - y0, xs:xs + W - x0]; frame[y0:y0 + part.shape[0], x0:x0 + part.shape[1]] = part
        alpha.stdin.write(np.clip(frame, 0, 255).astype(np.uint8).tobytes())
        a = frame[..., 3:] / 255
        green.stdin.write(np.clip(frame[..., :3] * a + np.array([0, 255, 0], np.float32) * (1 - a), 0, 255).astype(np.uint8).tobytes())
    for e in (full, alpha, green): e.stdin.close(); e.wait()

render(); print("done", FMT, round(DUR, 2))

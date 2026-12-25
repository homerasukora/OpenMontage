"""Reels / Stories 9:16: a round video note on the Noir emerald background with falling snow and a title above it.
Safe zones (1080x1920): title and circle stay inside y 250..1540, x 60..1020; the snow, bokeh and title shimmer loop seamlessly.
usage: reel_note.py clip.mp4 voice.wav out.mp4 [--subs subs.json] [--preview t1,t2,... dir]"""
import json
import sys, math, subprocess, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter
CLIP, VOICE, OUT = sys.argv[1:4]
W, H, FPS = 1080, 1920, 24
A = "/home/user/OpenMontage/tools/cabinet_mock/assets"; LOGO = "/home/user/OpenMontage/assets/ganesha_pay_wordmark_noir.png"
ONYX, EMER, GOLD, GOLD_HI, CHAMP, SNOW = [np.array(c, np.float32) for c in ((10, 11, 10), (15, 61, 46), (207, 165, 74), (244, 214, 140), (230, 214, 168), (246, 244, 236))]
D, CX, CY = 904, W // 2, 1022                                              # circle: y 570..1474
raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", CLIP, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]); SRC = np.frombuffer(raw, np.uint8).reshape(-1, 960, 960, 3)
N = len(SRC) // 1; DUR = N / FPS; cv2.setNumThreads(1)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# background: onyx with an emerald glow behind the circle and faint gold lines
g = np.clip(1 - np.sqrt(((xx - CX) / 900) ** 2 + ((yy - CY + 40) / 1130) ** 2), 0, 1)[..., None] ** 1.5
BG = ONYX + g * (EMER * 1.75 - ONYX); BG += (np.abs((yy % 120) - 60) < .8)[..., None] * GOLD * .035
BG += np.random.default_rng(2).uniform(-.7, .7, (H, W, 1)).astype(np.float32)
rng = np.random.default_rng(11)
def ring(d, w): r = np.hypot(xx - CX + .5, yy - CY + .5); return np.clip(w / 2 + .5 - np.abs(r - d / 2), 0, 1)
R = np.hypot(xx - CX + .5, yy - CY + .5); CM = np.clip(D / 2 - R + .5, 0, 1)[..., None]; BASE = ring(D + 26, 3); ARC = ring(D + 26, 7); ANG = (np.arctan2(xx - CX, -(yy - CY)) / (2 * math.pi)) % 1
HALO = (np.exp(-((R - D / 2) / 60) ** 2) * (R > D / 2 - 4))[..., None] * .20
SHADOW = cv2.GaussianBlur((np.hypot(xx - CX, yy - CY - 22) < D / 2 + 6).astype(np.float32), (0, 0), 30)[..., None] * .55
# bokeh: blurred garland lights near the edges
BOK = []
for x, y, r, c in [(70, 150, 74, 0), (230, 60, 46, 1), (1010, 210, 82, 0), (900, 70, 52, 1), (1050, 480, 50, 0), (28, 520, 58, 1), (60, 1560, 86, 0), (250, 1720, 60, 1), (1030, 1600, 74, 1), (860, 1760, 92, 0), (520, 1850, 66, 0), (30, 1830, 54, 1)]:
    d = np.hypot(xx - x, yy - y); m = np.clip((r - d) / (r * .16), 0, 1) * (.72 + .28 * np.clip(d / r, 0, 1) ** 3); BOK.append((m[max(0, y - r - 4):y + r + 4, max(0, x - r - 4):x + r + 4, None] * (GOLD if c == 0 else np.array((52, 150, 112), np.float32)), max(0, y - r - 4), max(0, x - r - 4), rng.integers(4, 9), rng.random()))
# snow: whole falls per clip, so the loop is seamless
def flakes(n, r, a, k): return [dict(x=rng.uniform(0, W), y=rng.uniform(0, H + 120), r=rng.uniform(*r), a=rng.uniform(*a), k=k if isinstance(k, int) else int(rng.integers(k[0], k[1] + 1)), s=rng.uniform(12, 46), f=int(rng.integers(3, 8)), p=rng.random()) for _ in range(n)]
FAR, MID, FRONT, NEAR = flakes(250, (1.1, 2.3), (.30, .60), 1), flakes(125, (2.4, 4.6), (.50, .85), (1, 2)), flakes(34, (2.6, 5.0), (.55, .85), 2), flakes(11, (13, 26), (.13, .24), 3)
def pos(f, t): u = t / DUR; return f["x"] + f["s"] * math.sin(2 * math.pi * (f["f"] * u + f["p"])), (f["y"] + u * f["k"] * (H + 120)) % (H + 120) - 60
def layer(fs, t, blur):
    m = np.zeros((H, W), np.uint8)
    for f in fs: x, y = pos(f, t); cv2.circle(m, (int(x * 16), int(y * 16)), int(f["r"] * 16), int(255 * f["a"]), -1, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(m, (0, 0), blur).astype(np.float32)[..., None] / 255
# title and wordmark
def title():
    S = 2; im = Image.new("L", (W * S, 330 * S), 0); d = ImageDraw.Draw(im); f1 = ImageFont.truetype(f"{A}/Cormorant-SemiBold.ttf", 132 * S); f2 = ImageFont.truetype(f"{A}/Cormorant-SemiBold.ttf", 168 * S)
    d.text((W * S // 2, 78 * S), "Merry Christmas,", font=f1, fill=255, anchor="mm"); d.text((W * S // 2, 214 * S), "India", font=f2, fill=255, anchor="mm")
    m = np.asarray(im.resize((W, 330), Image.LANCZOS), np.float32) / 255; y = np.linspace(0, 1, 330)[:, None, None]; col = np.where(y < .46, CHAMP, GOLD_HI * (1 - np.clip((y - .46) / .42, 0, 1)) + GOLD * np.clip((y - .46) / .42, 0, 1)); return m[..., None], col.astype(np.float32)
TM, TC = title(); TY = 224; TS = cv2.GaussianBlur(TM[..., 0], (0, 0), 12)[..., None]
_l = Image.open(LOGO).convert("RGBA"); _l = _l.resize((230, round(_l.height * 230 / _l.width)), Image.LANCZOS); LG = np.asarray(_l, np.float32)    # original file, only scaled
# subtitles: one word at a time on an emerald pill with a gold edge, low inside the circle; key words in gold
SUBS = json.load(open(sys.argv[sys.argv.index("--subs") + 1])) if "--subs" in sys.argv else []
KEY = {"christmas", "tree", "traffic", "disputes", "ganesha", "pay", "family", "parents", "health", "happiness"}
FT = ImageFont.truetype(f"{A}/Manrope-Bold.ttf", 78 * 2); PH, PY = 108, CY + 292; WL = {}
for q in SUBS:
    w = q["w"]
    if w in WL: continue
    x0, _, x1, _ = FT.getbbox(w, anchor="ls"); tw = x1 - x0; im = Image.new("L", (tw + 24, PH * 2), 0); ImageDraw.Draw(im).text((12 - x0, PH + 54), w, font=FT, fill=255, anchor="ls")
    WL[w] = (np.asarray(im.resize((im.width // 2, PH), Image.LANCZOS), np.float32)[..., None] / 255, GOLD_HI if w.lower().strip("!") in KEY else CHAMP)
for i, q in enumerate(SUBS):
    nx = SUBS[i + 1]["s"] if i + 1 < len(SUBS) else 1e9; q["off"] = nx if nx - q["e"] < .40 else q["e"] + .22; q["join"] = i > 0 and SUBS[i - 1]["off"] == q["s"]; q["pw"] = WL[q["w"]][0].shape[1] + 2 * 40
eo = lambda v: 1 - (1 - min(1, max(0, v))) ** 3
def draw_sub(im, t):
    i = next((i for i, q in enumerate(SUBS) if q["s"] - .04 <= t < q["off"] - (.04 if i + 1 < len(SUBS) and SUBS[i + 1]["join"] else 0)), None)
    if i is None: return
    q = SUBS[i]; v = (t - q["s"] + .04); a = 1.0 if q["join"] else eo(v / .12); a *= min(1, max(0, (q["off"] - t) / .10)) if not (i + 1 < len(SUBS) and SUBS[i + 1]["join"]) else 1
    pw = q["pw"] if not q["join"] else SUBS[i - 1]["pw"] + (q["pw"] - SUBS[i - 1]["pw"]) * eo(v / .11); y0, y1 = PY - PH // 2 - 26, PY + PH // 2 + 34; x0, x1 = int(CX - pw / 2 - 30), int(CX + pw / 2 + 30); r = im[y0:y1, x0:x1]; X, Y = xx[y0:y1, x0:x1] - CX + .5, yy[y0:y1, x0:x1] - PY + .5
    sd = np.hypot(np.maximum(np.abs(X) - (pw / 2 - PH / 2), 0), Y) - PH / 2; sh = np.hypot(np.maximum(np.abs(X) - (pw / 2 - PH / 2), 0), Y - 7) - PH / 2
    r *= 1 - (np.clip(1 - sh / 24, 0, 1) ** 2 * .38 * a)[..., None]; r += (EMER * .92 - r) * (np.clip(.5 - sd, 0, 1) * .88 * a)[..., None]; r += (GOLD - r) * (np.clip(1.6 - np.abs(sd + 1.5), 0, 1) * a)[..., None]
    m, c = WL[q["w"]]; z = .88 + .12 * eo(v / .12); h, w = m.shape[:2]; m = cv2.resize(m, (int(w * z), int(h * z)), interpolation=cv2.INTER_AREA)[..., None] if z < .999 else m; h, w = m.shape[:2]; yy0, xx0 = PY - h // 2, CX - w // 2; rr_ = im[yy0:yy0 + h, xx0:xx0 + w]; rr_ += (c - rr_) * m * (a if not q["join"] else eo(v / .07))
def frame(k):
    t = k / FPS; u = t / DUR; im = BG.copy()
    for m, y, x, f, p in BOK: h, w = m.shape[:2]; im[y:y + h, x:x + w] += m * (.13 + .15 * (.5 + .5 * math.sin(2 * math.pi * (f * u + p))))
    s = np.clip(layer(FAR, t, .8) + layer(MID, t, .9), 0, 1); im += (SNOW - im) * s
    im *= 1 - SHADOW * (1 - CM); im += GOLD * HALO
    fr = cv2.resize(SRC[k], (D, D), interpolation=cv2.INTER_AREA).astype(np.float32); y0, x0 = CY - D // 2, CX - D // 2; c = CM[y0:y0 + D, x0:x0 + D]; im[y0:y0 + D, x0:x0 + D] = im[y0:y0 + D, x0:x0 + D] * (1 - c) + fr * c
    im += (CHAMP - im) * (BASE * .30)[..., None]; pr = (k + 1) / N; arc = ARC * np.clip((pr - ANG) * 900 + .5, 0, 1) if pr < 1 else ARC; im += (GOLD_HI - im) * arc[..., None]
    reg = im[TY:TY + 330]; reg *= 1 - TS * .45; q = (xx[:330] + (yy[:330] * .5)) / W; sh = sum(np.exp(-((q - (-.3 + 1.9 * ((u * 2 + o) % 1))) / .09) ** 2) for o in (0,))[..., None]; col = TC + (np.array((255, 250, 232), np.float32) - TC) * sh * .75; reg += (col - reg) * TM
    ly, lx = 1512, (W - LG.shape[1]) // 2; r = im[ly:ly + LG.shape[0], lx:lx + LG.shape[1]]; r += (LG[..., :3] - r) * (LG[..., 3:] / 255)
    f = layer(FRONT, t, 1.0); f = np.maximum(f, layer(NEAR, t, 7.0)) * (1 - .55 * np.clip(1 - R / (D * .36), 0, 1)[..., None] ** .5); im += (SNOW - im) * f
    draw_sub(im, t)
    return np.clip(im, 0, 255).astype(np.uint8)
def enc(k): return frame(k).tobytes()
if "--preview" in sys.argv:
    i = sys.argv.index("--preview"); [Image.fromarray(frame(min(N - 1, int(float(t) * FPS)))).save(f"{sys.argv[i + 2]}/r_{float(t):05.2f}.png") for t in sys.argv[i + 1].split(",")]; sys.exit()
if __name__ == "__main__":
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", VOICE, "-map", "0:v", "-map", "1:a", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-c:a", "aac", "-b:a", "192k", "-t", f"{DUR:.4f}", "-movflags", "+faststart", OUT]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for b in pool.imap(enc, range(N), chunksize=4): p.stdin.write(b)
    p.stdin.close(); p.wait(); print("done", OUT, round(DUR, 2), "s", N, "frames")

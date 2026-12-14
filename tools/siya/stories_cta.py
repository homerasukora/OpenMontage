"""Stories version of a vertical talking-head clip: at the end the video blurs and darkens,
"Join the bot" appears with an animated arrow pointing down; the lower part of the frame stays empty
for the Instagram/Telegram link sticker. Optional: a logo on a dark plate at the top (--logo file.png) and
word subtitles (--subs subs.json: [{"s":..,"e":..,"words":[..]}]), hidden once the CTA starts.
usage: stories_cta.py in.mp4 audio.wav out.mp4 cta_start_seconds [hold_seconds] [--logo PNG] [--subs JSON]"""
import sys, subprocess, json, re, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

def opt(name):
    if name in sys.argv:
        i = sys.argv.index(name); v = sys.argv[i + 1]; del sys.argv[i:i + 2]; return v
LOGO_P, SUBS_P = opt("--logo"), opt("--subs")
SRC, AUD, OUT, T0 = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
HOLD = float(sys.argv[5]) if len(sys.argv) > 5 else 1.5
probe = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height,r_frame_rate",
                                 "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", SRC]).decode().split()
W, H = int(probe[0]), int(probe[1]); num, den = map(int, probe[2].split("/")); FPS = num / den; DUR = float(probe[3])
GOLD, CHAMP = (207, 165, 74), (245, 238, 220)
ease = lambda x: (lambda y: y * y * (3 - 2 * y))(min(max(x, 0.0), 1.0))
S = 2
def font(path, size): return ImageFont.truetype(path, size * S)
FB, FS = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf", "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"

def text_layer():
    im = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cy = int(H * .40)
    d.text((W * S // 2, cy * S), "Join the bot", font=font(FB, int(W * .115)), fill=CHAMP + (255,), anchor="mm")
    d.text((W * S // 2, (cy + int(W * .105)) * S), "Tap the link below", font=font(FS, int(W * .05)), fill=GOLD + (255,), anchor="mm")
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32)
def arrow_layer():
    a = int(W * .16); im = Image.new("RGBA", (a * S, int(a * 1.3) * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); lw = int(a * .1) * S
    x = a * S // 2
    d.line([(x, lw), (x, int(a * 1.3) * S - lw * 2)], fill=GOLD + (255,), width=lw)
    d.line([(x - a * S * .38, int(a * 1.3) * S - a * S * .5), (x, int(a * 1.3) * S - lw), (x + a * S * .38, int(a * 1.3) * S - a * S * .5)],
           fill=GOLD + (255,), width=lw, joint="curve")
    return np.asarray(im.resize((a, int(a * 1.3)), Image.LANCZOS), np.float32)
TXT, ARR = text_layer(), arrow_layer()
LOGO = None
if LOGO_P:                                                   # logo on a dark rounded plate, below the stories top bar
    lg = Image.open(LOGO_P).convert("RGBA"); lw = int(W * .46); lg = lg.resize((lw, round(lg.height * lw / lg.width)), Image.LANCZOS)
    pw, ph = lw + int(W * .08), lg.height + int(W * .05)
    pl = Image.new("RGBA", (pw * S, ph * S), (0, 0, 0, 0))
    ImageDraw.Draw(pl).rounded_rectangle([0, 0, pw * S - 1, ph * S - 1], radius=ph * S // 2, fill=(10, 11, 10, 190))
    pl = pl.resize((pw, ph), Image.LANCZOS); pl.alpha_composite(lg, ((pw - lw) // 2, (ph - lg.height) // 2))
    LOGO = np.asarray(pl, np.float32)
SUBS = json.load(open(SUBS_P)) if SUBS_P else []
KEY = re.compile(r"^(\$?\d[\d,]*%?|\d+(st|nd|rd|th)|P2P|Advent|Calendar|prize|pool|lessons|win|bot|traders?)$", re.I)
FSUB = font(FB, int(W * .068)); _sc = {}
def sub_layer(words):
    key = " ".join(words)
    if key in _sc: return _sc[key]
    sp = FSUB.getlength(" ")
    if FSUB.getlength(" ".join(words)) <= W * S * .80: lines = [words]
    else:                                                    # two balanced lines
        best = min(range(1, len(words)), key=lambda k: abs(FSUB.getlength(" ".join(words[:k])) - FSUB.getlength(" ".join(words[k:]))))
        lines = [words[:best], words[best:]]
    lh = int(W * .068 * 1.25) * S; hh = lh * len(lines) + 40 * S
    m = Image.new("L", (W * S, hh), 0); col = Image.new("RGB", (W * S, hh), CHAMP)
    dm, dc = ImageDraw.Draw(m), ImageDraw.Draw(col)
    for li, ln in enumerate(lines):
        x = (W * S - FSUB.getlength(" ".join(ln))) / 2; y = 20 * S + li * lh
        for w in ln:
            dm.text((x, y), w, font=FSUB, fill=255)
            dc.text((x, y), w, font=FSUB, fill=GOLD if KEY.match(re.sub(r"[.,!?:]+$", "", w)) else CHAMP); x += FSUB.getlength(w) + sp
    mm = np.asarray(m, np.float32) / 255
    sh = np.roll(cv2.GaussianBlur(mm, (0, 0), 8 * S), 3 * S, axis=0)
    a = np.clip(mm + sh * .85 * (1 - mm), 0, 1); rgb = np.asarray(col, np.float32) * (mm / np.maximum(a, 1e-4))[..., None]
    im = Image.fromarray(np.dstack([rgb.clip(0, 255), a * 255]).astype(np.uint8), "RGBA")
    bw = int(max(FSUB.getlength(" ".join(ln)) for ln in lines) + 44 * S)   # dark rounded plate behind the text
    plate = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle([(W * S - bw) // 2, 8 * S, (W * S + bw) // 2, hh - 4 * S], radius=22 * S, fill=(10, 11, 10, 165))
    plate.alpha_composite(im); im = plate
    _sc[key] = np.asarray(im.resize((W, hh // S), Image.LANCZOS), np.float32); return _sc[key]
def over(dst, src, x, y, al):
    h, w = src.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0 or al <= 0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; a = s[..., 3:] / 255 * al
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a

rd = subprocess.Popen(["ffmpeg", "-v", "error", "-i", SRC, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", f"{FPS}", "-i", "-",
                        "-i", AUD, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "192k", "-af", f"apad=whole_dur={DUR + HOLD}", "-t", f"{DUR + HOLD}", "-movflags", "+faststart", OUT],
                       stdin=subprocess.PIPE)
n_total = int(round((DUR + HOLD) * FPS)); last = None
for j in range(n_total):
    t = j / FPS
    b = rd.stdout.read(W * H * 3)
    if len(b) == W * H * 3: last = np.frombuffer(b, np.uint8).reshape(H, W, 3)
    img = last.astype(np.float32)
    q = ease((t - T0) / .6)
    if t < T0:
        for sb in SUBS:
            if sb["s"] <= t < sb["e"]:
                L = sub_layer(sb["words"]); over(img, L, 0, int(H * .66) - L.shape[0] // 2, min(1.0, (t - sb["s"]) / .12 + .3)); break
    if q > 0:
        bl = cv2.GaussianBlur(img, (0, 0), 2 + 26 * q)
        img = (bl * (1 - .45 * q))
        over(img, TXT, 0, int(20 * (1 - ease((t - T0 - .2) / .5))), ease((t - T0 - .2) / .5))
        bounce = int(abs(np.sin((t - T0) * 3.2)) * W * .04)
        over(img, ARR, (W - ARR.shape[1]) // 2, int(H * .52) + bounce, ease((t - T0 - .45) / .4))
    if LOGO is not None: over(img, LOGO, (W - LOGO.shape[1]) // 2, int(H * .115), 1.0)
    enc.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
rd.stdout.close(); enc.stdin.close(); enc.wait()

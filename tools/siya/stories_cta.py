"""Stories version of a vertical talking-head clip: at the end the video blurs and darkens,
"Join the bot" appears with an animated arrow pointing down; the lower part of the frame stays empty
for the Instagram/Telegram link sticker.
usage: stories_cta.py in.mp4 audio.wav out.mp4 cta_start_seconds [hold_seconds]"""
import sys, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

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
    if q > 0:
        bl = cv2.GaussianBlur(img, (0, 0), 2 + 26 * q)
        img = (bl * (1 - .45 * q))
        over(img, TXT, 0, int(20 * (1 - ease((t - T0 - .2) / .5))), ease((t - T0 - .2) / .5))
        bounce = int(abs(np.sin((t - T0) * 3.2)) * W * .04)
        over(img, ARR, (W - ARR.shape[1]) // 2, int(H * .52) + bounce, ease((t - T0 - .45) / .4))
    enc.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
rd.stdout.close(); enc.stdin.close(); enc.wait()

"""G News repost (9:16): a green band with the headline over the clip's own caption, the G News pill under it,
and the Ganesha Pay mid-roll card (talk banner 3:4) at 1.5x: the clip pauses on its frame and goes silent, the card plays
with its own sound (tempo 1.5x, pitch kept), then the clip resumes where it stopped.
Layout measured from the approved «Ruhi yaad hai» repost: band y 1366..1693, pill y 1726..1790, card x 29..1051 from y 256.
usage: gnews.py clip.mp4 ad.mp4 out.mp4 "LINE 1|LINE 2 🔥" [--ad-at 4.0] [--speed 1.5] [--band y0,y1] [--pill-y y] [--preview t,t dir]
Hindi headlines are set in Noto Serif Devanagari; --band moves the band over captions that sit higher in the source."""
import sys, os, re, subprocess, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
CLIP, AD, OUT, HEAD = sys.argv[1:5]
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
AD_AT, SPEED = arg("--ad-at", 4.0), arg("--speed", 1.5)
W, H, FPS = 1080, 1920, 30
F = "/home/user/OpenMontage/tools/cabinet_mock/assets"; EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"; LOGO = "/home/user/OpenMontage/assets/ganesha_pay_wordmark_noir.png"
GREEN, CREAM = (2, 48, 29), (241, 230, 196)
BAND = tuple(int(v) for v in arg("--band", "1366,1694").split(",")); _py = arg("--pill-y", 1726); PILL = (418, _py, 663, _py + 65); CARD = (29, 256, 1051)
def frames(path, vf, w, h):
    r = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]); return np.frombuffer(r, np.uint8).reshape(-1, h, w, 3)
CLIPF = frames(CLIP, f"fps={FPS},scale={W}:{H}:flags=lanczos", W, H)
cw = CARD[2] - CARD[0]; ch = round(cw * 1440 / 1080)
ADF = frames(AD, f"setpts=PTS/{SPEED},fps={FPS},scale={cw}:{ch}:flags=lanczos", cw, ch)
N = len(CLIPF); AD_N = len(ADF)
# --- static overlay: band + headline (+ colour emoji) + G News pill -------------------------------------------
def emoji_img(ch, px):
    f = ImageFont.truetype(EMOJI, 109); im = Image.new("RGBA", (160, 160)); ImageDraw.Draw(im).text((80, 80), ch, font=f, embedded_color=True, anchor="mm")
    return im.crop(im.getbbox()).resize((px, px), Image.LANCZOS)
def headline():
    S = 2; lay = Image.new("RGBA", (W * S, H * S)); d = ImageDraw.Draw(lay); hindi = bool(re.search("[\u0900-\u097f]", HEAD))
    lines = [re.match(r"(.*?)\s*([\u2600-\u27bf\U0001f000-\U0001faff\ufe0f]*)$", l.strip()).groups() for l in HEAD.split("|")]; lines = [(t, [c for c in e if c != "\ufe0f"]) for t, e in lines]
    size = 112 if hindi else (92 if len(lines) < 3 else 86); name = "NotoSerifDevanagari-Bold" if hindi else "Cormorant-SemiBold"
    while True:
        f = ImageFont.truetype(f"{F}/{name}.ttf", size * S); es = size * (.80 if hindi else .86) * S
        ws = [d.textlength(t, font=f) + (size * .22 * S + len(e) * es * 1.06 if e else 0) for t, e in lines]
        if max(ws) <= 960 * S or size <= 60: break
        size -= 2
    lh = size * (1.22 if hindi else 1.02 if len(lines) < 3 else .94); y0 = ((BAND[0] + min(BAND[1], PILL[1] if PILL[1] > BAND[0] else BAND[1])) / 2) - lh * (len(lines) - 1) / 2
    for i, (t, e) in enumerate(lines):
        x = W * S / 2 - ws[i] / 2; y = (y0 + i * lh) * S
        if hindi: d.text((x, y + size * .30 * S), t, font=f, fill=CREAM + (255,), anchor="ls")                 # baseline: letters hang from the top line
        else: d.text((x, y), t, font=f, fill=CREAM + (255,), anchor="lm", stroke_width=int(size * .025 * S), stroke_fill=CREAM + (255,))   # Cormorant has no Bold here: a thin stroke matches the reference weight
        ex = x + d.textlength(t, font=f) + size * .22 * S
        for c in e: im = emoji_img(c, int(es)); lay.alpha_composite(im, (int(ex), int(y - im.height / 2 - size * .04 * S))); ex += es * 1.06
    return lay.resize((W, H), Image.LANCZOS)
def pill():
    S = 2; lay = Image.new("RGBA", (W * S, H * S)); d = ImageDraw.Draw(lay); x0, y0, x1, y1 = [v * S for v in PILL]
    d.rounded_rectangle((x0, y0, x1, y1), (y1 - y0) // 2, fill=GREEN + (255,), outline=(207, 165, 74, 255), width=3)
    lg = Image.open(LOGO).convert("RGBA"); bb = lg.getchannel("A").getbbox(); lg = lg.crop(bb); a = np.asarray(lg.getchannel("A")) > 40
    c = a.sum(0); lo, hi = int(lg.height * .55), int(lg.height * 1.2); gx = lo + int(np.argmin(c[lo:hi]))   # end of the first glyph ("G") of the original wordmark
    g = lg.crop((0, 0, int(gx), lg.height)); g = g.crop(g.getbbox()); gh = int((y1 - y0) * .76); g = g.resize((round(g.width * gh / g.height), gh), Image.LANCZOS)
    f = ImageFont.truetype(f"{F}/Cormorant-SemiBold.ttf", int((y1 - y0) * .70)); tw = d.textlength("News", font=f); gap = (y1 - y0) * .10; tot = g.width + gap + tw; sx = (x0 + x1) / 2 - tot / 2; cy = (y0 + y1) / 2
    lay.alpha_composite(g, (int(sx), int(cy - gh / 2))); d.text((sx + g.width + gap, cy + (y1 - y0) * .02), "News", font=f, fill=CREAM + (255,), anchor="lm", stroke_width=2 * S // 2 + 1, stroke_fill=CREAM + (255,))
    return lay.resize((W, H), Image.LANCZOS)
band = Image.new("RGBA", (W, H)); ImageDraw.Draw(band).rectangle((0, BAND[0], W, BAND[1] - 1), fill=GREEN + (255,))
TOP = Image.alpha_composite(band, headline()); PILLL = np.asarray(pill(), np.float32)
TOPA = np.asarray(TOP, np.float32); TA, TC = TOPA[..., 3:] / 255, TOPA[..., :3]; PA, PC = PILLL[..., 3:] / 255, PILLL[..., :3]
# --- card mask, border, shadow ----------------------------------------------------------------------------------
def rr(w, h, r, pad=0):
    m = Image.new("L", ((w + 2 * pad) * 2, (h + 2 * pad) * 2)); ImageDraw.Draw(m).rounded_rectangle((pad * 2, pad * 2, (pad + w) * 2 - 1, (pad + h) * 2 - 1), r * 2, fill=255); return np.asarray(m.resize((w + 2 * pad, h + 2 * pad), Image.LANCZOS), np.float32) / 255
CM = rr(cw, ch, 30)[..., None]; inner = rr(cw - 6, ch - 6, 27); BORDER = (CM[..., 0] - np.pad(inner, 3)).clip(0, 1)[..., None]
SH = np.zeros((H, W), np.float32); SH[CARD[1] + 14:CARD[1] + 14 + ch, CARD[0]:CARD[0] + cw] = CM[..., 0]; SH = cv2.GaussianBlur(SH, (0, 0), 16)[..., None] * .55   # soft drop shadow, full frame
GOLD = np.array((207, 165, 74), np.float32)
eo = lambda v: 1 - (1 - min(1, max(0, v))) ** 3
A0 = round(AD_AT * FPS); TOTAL_N = N + AD_N
def frame(k):
    j = k - A0; ci = k if j < 0 else (A0 if j < AD_N else k - AD_N)               # the clip holds its frame during the ad
    im = CLIPF[min(ci, N - 1)].astype(np.float32)
    im = im * (1 - TA) + TC * TA
    under = PILL[1] < CARD[1] + ch                                                     # a pill inside the card area goes under the card
    if under: im = im * (1 - PA) + PC * PA
    if 0 <= j < AD_N:
        a_in, a_out = eo(j / (.22 * FPS)), eo((AD_N - 1 - j) / (.18 * FPS)); a = min(a_in, a_out); s = .92 + .08 * a
        card = ADF[j].astype(np.float32) * (1 - BORDER) + GOLD * BORDER
        lay = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W, 1), np.float32)
        im *= 1 - SH * a
        lay[CARD[1]:CARD[1] + ch, CARD[0]:CARD[0] + cw] = card; al[CARD[1]:CARD[1] + ch, CARD[0]:CARD[0] + cw] = CM
        if s < .999:
            M = cv2.getRotationMatrix2D((W / 2, CARD[1] + ch / 2), 0, s); lay = cv2.warpAffine(lay, M, (W, H)); al = cv2.warpAffine(al, M, (W, H))[..., None]
        al = al * a; im = im * (1 - al) + lay * al
    if not under: im = im * (1 - PA) + PC * PA
    return np.clip(im, 0, 255).astype(np.uint8)
if "--preview" in sys.argv:
    i = sys.argv.index("--preview"); [Image.fromarray(frame(int(float(t) * FPS))).save(f"{sys.argv[i + 2]}/g_{float(t):05.2f}.png") for t in sys.argv[i + 1].split(",")]; print("frames", N, "ad", AD_AT, "→", round(AD_AT + AD_N / FPS, 2)); sys.exit()
# sound: clip until the ad, the ad's own sound (tempo 1.5x, loudness matched to the clip), then the rest of the clip
SR = 48000; t0 = A0 / FPS; adur = AD_N / FPS; wav = OUT + ".a.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", CLIP, "-i", AD, "-filter_complex",
    f"[0:a]aresample={SR},aformat=channel_layouts=stereo,asplit[c1][c2];[c1]atrim=0:{t0:.4f},afade=t=out:st={t0 - .04:.4f}:d=0.04[a];"
    f"[1:a]aresample={SR},aformat=channel_layouts=stereo,atempo={SPEED},acompressor=threshold=0.07:ratio=4:attack=5:release=80,loudnorm=I=-14:TP=-1.5:LRA=7,aresample={SR},apad,atrim=0:{adur:.4f},afade=t=in:d=0.03,afade=t=out:st={adur - .06:.4f}:d=0.06[b];"
    f"[c2]atrim=start={t0:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.05[c];[a][b][c]concat=n=3:v=0:a=1[o]", "-map", "[o]", wav], check=True)
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav, "-map", "0:v", "-map", "1:a", "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL_N / FPS:.4f}", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
cv2.setNumThreads(1)
def enc(k): return frame(k).tobytes()
with Pool(4) as pool:
    for b in pool.imap(enc, range(TOTAL_N), chunksize=4): p.stdin.write(b)
p.stdin.close(); p.wait(); os.remove(wav); print("done", OUT, TOTAL_N / FPS)

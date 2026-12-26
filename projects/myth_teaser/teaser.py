"""P2P Myth Check — teaser (9:16) cut from the 26.12 Shorts, then a Noir end card with Arnold's CTA voice.
usage: teaser.py myth.mp4 cta.wav bed.mp3 out.mp4 [--preview t,t dir]"""
import sys, math, subprocess, numpy as np, cv2, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
SRC, CTA, BED, OUT = sys.argv[1:5]
W, H, FPS, SR = 1080, 1920, 30, 48000
A = "/home/user/OpenMontage/tools/cabinet_mock/assets"; LOGO = "/home/user/OpenMontage/assets/ganesha_pay_wordmark_noir.png"
ONYX, EMER, GOLD, GOLD_HI, CHAMP = [np.array(c, np.float32) for c in ((10, 11, 10), (15, 61, 46), (207, 165, 74), (244, 214, 140), (230, 214, 168))]
CUTS = [(0.00, 3.45), (9.32, 11.59), (13.40, 15.85)]                     # "Myth 1. P2P processing is a scam." / "...takes your deposit and disappears." / "A real platform shows green flags."
XF = .10; LEN = [b - a for a, b in CUTS]; T0 = np.cumsum([0] + LEN)[:-1]; END0 = float(T0[-1] + LEN[-1])
cta, _ = sf.read(CTA, dtype="float32"); CTA_AT = END0 + .15; HOLD = 2.6; TOTAL = round(CTA_AT + len(cta) / SR + HOLD, 2)                 # the card stays on screen after the voice
def src_frames(a, b):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", f"{a:.3f}", "-i", SRC, "-t", f"{b - a + .1:.3f}", "-vf", f"fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
CLIPS = [src_frames(a, b) for a, b in CUTS]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
g = np.clip(1 - np.sqrt(((xx - W / 2) / 900) ** 2 + ((yy - 900) / 1150) ** 2), 0, 1)[..., None] ** 1.5
BG = ONYX + g * (EMER * 1.75 - ONYX); BG += (np.abs((yy % 120) - 60) < .8)[..., None] * GOLD * .035
def txt_layer(lines):
    S = 2; im = Image.new("L", (W * S, H * S), 0); d = ImageDraw.Draw(im); cols = []
    for text, font, size, y, col in lines:
        f = ImageFont.truetype(f"{A}/{font}", size * S); m = Image.new("L", im.size, 0); ImageDraw.Draw(m).text((W * S // 2, y * S), text, font=f, fill=255, anchor="mm")
        cols.append((np.asarray(m.resize((W, H), Image.LANCZOS), np.float32)[..., None] / 255, col))
    return cols
KICK = txt_layer([("P2P MYTH CHECK · EPISODE 1", "Manrope-ExtraBold.ttf", 34, 575, GOLD)])
HOOK = txt_layer([("P2P processing", "Cormorant-SemiBold.ttf", 92, 700, CHAMP), ("is a scam?", "Cormorant-SemiBold.ttf", 92, 800, CHAMP)])
TITLE = txt_layer([("It's a myth.", "Cormorant-SemiBold.ttf", 132, 935, GOLD_HI)])
WHY = txt_layer([("Why?", "Cormorant-SemiBold.ttf", 96, 1060, CHAMP)])
STRIKE = (((np.abs(yy - 712) < 2.4) & (np.abs(xx - W / 2) < 290)) | ((np.abs(yy - 812) < 2.4) & (np.abs(xx - W / 2) < 210))).astype(np.float32)[..., None]   # crosses out both lines
def pill(w, h, cx, cy, text):
    S = 2; im = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x0, y0 = (cx - w // 2) * S, (cy - h // 2) * S
    d.rounded_rectangle((x0, y0, x0 + w * S, y0 + h * S), h * S // 2, fill=tuple(int(v) for v in GOLD) + (255,))
    fnt = ImageFont.truetype(f"{A}/Manrope-ExtraBold.ttf", 44 * S); tw = d.textlength(text, font=fnt); gx = x0 + (w * S - (52 * S + 22 * S + tw)) / 2   # icon + text centred
    px, py, r = gx + 26 * S, y0 + h * S // 2, 26 * S; d.ellipse((px - r, py - r, px + r, py + r), fill=(10, 11, 10, 255)); d.polygon([(px - 8 * S, py - 13 * S), (px - 8 * S, py + 13 * S), (px + 14 * S, py)], fill=tuple(int(v) for v in GOLD) + (255,))
    d.text((gx + 74 * S, py), text, font=fnt, fill=(10, 11, 10, 255), anchor="lm")
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32)
PILL = pill(960, 124, W // 2, 1290, "Watch the full video on YouTube")
_l = Image.open(LOGO).convert("RGBA"); _l = _l.resize((420, round(_l.height * 420 / _l.width)), Image.LANCZOS); LG = np.asarray(_l, np.float32)   # original file, only scaled
ease = lambda v: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, v))); eo = lambda v: 1 - (1 - min(1, max(0, v))) ** 3
def card(t):
    u = t - END0; im = BG.copy()
    def put(layers, a, dy=0):
        for m, c in layers: mm = np.roll(m, int(dy), axis=0) * a; im[:] = im * (1 - mm) + c * mm
    ly = 380; r = im[ly:ly + LG.shape[0], (W - LG.shape[1]) // 2:(W + LG.shape[1]) // 2]; a = ease(u / .45); r += (LG[..., :3] - r) * (LG[..., 3:] / 255) * a
    put(KICK, ease((u - .15) / .4), 20 * (1 - eo((u - .15) / .4))); c0 = CTA_AT - END0; put(HOOK, ease((u - .1) / .4) * (1 - .45 * ease((u - c0 - 2.0) / .3)), 22 * (1 - eo((u - .1) / .4)))
    sk = eo((u - c0 - 2.0) / .25); m = STRIKE * (xx - W / 2 + 300 < 600 * sk)[..., None] * (sk > 0); im[:] = im * (1 - m) + GOLD * m
    put(TITLE, ease((u - c0 - 2.0) / .35), 26 * (1 - eo((u - c0 - 2.0) / .35))); put(WHY, ease((u - c0 - 3.12) / .3), 18 * (1 - eo((u - c0 - 3.12) / .3)))
    pa = CTA_AT - END0 + 3.85; k = eo((u - pa) / .4); s = .9 + .1 * k + .03 * math.sin(max(0, u - pa - .4) * 4.2) * (u > pa + .4)
    if k > 0:
        P = cv2.warpAffine(PILL, np.float32([[s, 0, (1 - s) * W / 2], [0, s, (1 - s) * 1290]]), (W, H)); al = P[..., 3:] / 255 * k; im[:] = im * (1 - al) + P[..., :3] * al
    return im
def frame(t):
    if t >= END0 - .30:
        im = card(t)
        if t < END0 + .05: fr = CLIPS[-1][min(len(CLIPS[-1]) - 1, int((t - T0[-1]) * FPS))].astype(np.float32); a = ease((t - END0 + .30) / .35); im = fr * (1 - a) + im * a
    else:
        i = max(k for k in range(len(CUTS)) if T0[k] <= t + 1e-6); fr = CLIPS[i][min(len(CLIPS[i]) - 1, int((t - T0[i]) * FPS))].astype(np.float32); u = t - T0[i]
        z = 1.045 - .045 * eo(u / .35) if i else 1.0
        im = cv2.warpAffine(fr, np.float32([[z, 0, (1 - z) * W / 2], [0, z, (1 - z) * 520]]), (W, H)) if z > 1.0005 else fr
        if i and u < .12: im = im + (255 - im) * (.22 * (1 - u / .12))
    if t > TOTAL - .4: im = im * max(0, (TOTAL - t) / .4)
    return np.clip(im, 0, 255).astype(np.uint8)
def audio():
    a = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-i", SRC, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]), np.float32)
    y = np.zeros(int(TOTAL * SR) + SR, np.float32); f = int(.03 * SR)
    for (s, e), t0 in zip(CUTS, T0):
        seg = a[int(s * SR):int(e * SR)].copy(); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f); i = int(t0 * SR); y[i:i + len(seg)] += seg
    tail = a[int(CUTS[-1][1] * SR):int((CUTS[-1][1] + .6) * SR)].copy() * np.linspace(1, 0, int(.6 * SR)); i = int(END0 * SR); y[i:i + len(tail)] += tail   # the last word rings out
    vr = np.sqrt(np.mean(a[int(SR):int(3 * SR)] ** 2)); c = cta / (np.sqrt(np.mean(cta[np.abs(cta) > 1e-3] ** 2)) + 1e-9) * vr * .92; i = int(CTA_AT * SR); y[i:i + len(c)] += c
    b = np.frombuffer(subprocess.check_output(["ffmpeg", "-v", "error", "-ss", "20", "-i", BED, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]), np.float32)
    n = int((TOTAL - END0 + .3) * SR); bb = b[:n] / (np.sqrt(np.mean(b[:n] ** 2)) + 1e-9) * .014; env = np.ones(n); fi = int(.5 * SR); env[:fi] = np.linspace(0, 1, fi); env[-int(.6 * SR):] = np.linspace(1, 0, int(.6 * SR))
    i = int((END0 - .3) * SR); y[i:i + n] += bb * env
    sf.write("/tmp/claude-0/s/164325057938/scratchpad/myth/teaser_raw.wav", y[:int(TOTAL * SR)], SR)
if "--preview" in sys.argv:
    k = sys.argv.index("--preview"); [Image.fromarray(frame(float(t))).save(f"{sys.argv[k + 2]}/p_{float(t):05.2f}.png") for t in sys.argv[k + 1].split(",")]; print("total", TOTAL, "cuts at", T0, "card", END0); sys.exit()
audio(); raw = "/tmp/claude-0/s/164325057938/scratchpad/myth/teaser_raw.wav"
j = subprocess.run(["ffmpeg", "-nostdin", "-i", raw, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; import json; m = json.loads(j[j.rindex("{"):j.rindex("}") + 1])
flt = f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", raw, "-map", "0:v", "-map", "1:a", "-af", flt, "-ar", str(SR), "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
for k in range(int(round(TOTAL * FPS))): p.stdin.write(frame(k / FPS).tobytes())
p.stdin.close(); p.wait(); print("done", OUT, TOTAL)

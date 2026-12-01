"""9:16 version of the «Who we are» trailer: same five moments, Arnold's face on top never covered,
captions under him, one big card, the gold «Watch full on YouTube · Link below» button, and an empty band at the
bottom (y > 1500) for the link sticker. End card ends with «Link below».
usage: trailer_v.py out.mp4 [--preview]"""
import sys, os, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw
OUT = sys.argv[1]; PREV = "--preview" in sys.argv
sys.argv = ["x", "/dev/null"]
import trailer as T
R = T.R
from yt_render import FPS, ONYX, EMERALD, GOLD, CHAMP, S, ease, fS, rgba, down, sub_layer, clip_time, SeqReader

VW, VH = 1080, 1920
AR_H = 1000                                  # Arnold area (face + shoulders)
SUB_Y = 1035                                 # caption centre, just under Arnold
CARD_TOP = 1105; CW = 900
BTN_Y = 1395                                 # gold button; everything below ~1500 stays empty for the link sticker
vy, vx = np.mgrid[0:VH, 0:VW].astype(np.float32)
vr = np.sqrt(((vx - VW * .5) / (VW * .9)) ** 2 + ((vy - VH * .6) / (VH * .5)) ** 2)
VBG = np.array(ONYX, np.float32) + np.clip(1 - vr, 0, 1)[..., None] ** 1.8 * (np.array(EMERALD, np.float32) * 1.5 - np.array(ONYX, np.float32))
VDITHER = np.random.default_rng(5).uniform(-1, 1, (VH, VW, 1)).astype(np.float32)
AGRAD = np.clip((np.arange(AR_H, dtype=np.float32)[:, None, None] - AR_H * .62) / (AR_H * .38), 0, 1) ** 1.3

_wm = Image.open(f"{R.D}/ganesha_wordmark_noir.png").convert("RGBA"); _wm = _wm.resize((300, round(_wm.height * 300 / _wm.width)), Image.LANCZOS)
VLOGO = rgba(_wm)
_pl = Image.new("RGBA", ((300 + 44) * S, (_wm.height + 32) * S), (0, 0, 0, 0))
ImageDraw.Draw(_pl).rounded_rectangle([0, 0, _pl.width - 1, _pl.height - 1], radius=20 * S, fill=ONYX + (190,))
VPLATE = rgba(down(_pl))

def vover(dst, src, x, y, a=1.0):
    h, w = src.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(VW, x + w), min(VH, y + h)
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; al = s[..., 3:] / 255 * a
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - al) + s[..., :3] * al

def vcard(label, text, size):
    h = 270
    im = Image.new("RGBA", (CW * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, CW * S - 1, h * S - 1], radius=34 * S, fill=ONYX + (225,), outline=GOLD + (235,), width=3 * S)
    d.text((CW * S // 2, 74 * S), label, font=fS("Manrope", 38, "Bold"), fill=GOLD, anchor="mm")
    d.text((CW * S // 2, 172 * S), text, font=fS("Cormorant", size, "SemiBold"), fill=CHAMP, anchor="mm", features=["lnum"])
    return rgba(down(im))
VCARDS = [vcard("NEW ON YOUTUBE", "Who we are", 96),
          vcard("ORDER FLOW", "Assigned every shift", 84),
          vcard("COMMISSION", "3% + 1%, fixed", 96),
          vcard("DISPUTES", "Your manager handles them", 70),
          vcard("NEW TO P2P?", "Free Academy course", 84)]
BTN = T.cta(size=40, h=96)

def vsubs(img, t, SB):
    for s0, e0, ws in SB:
        if s0 <= t < e0:
            L = sub_layer(ws); L = cv2.resize(L, (int(L.shape[1] * 1.3), int(L.shape[0] * 1.3)), interpolation=cv2.INTER_CUBIC)
            if L.shape[1] > 940: L = cv2.resize(L, (940, int(L.shape[0] * 940 / L.shape[1])), interpolation=cv2.INTER_AREA)
            vover(img, L, (VW - L.shape[1]) // 2, SUB_Y - L.shape[0] // 2, min(1, (t - s0) / .1 + .35)); return

def arnold(raw):
    crop = raw[0:667, 620:1340]                                   # 720x667 around the face -> 1080x1000
    ar = cv2.resize(np.ascontiguousarray(crop), (VW, AR_H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    bl = cv2.GaussianBlur(ar, (0, 0), 1.4); return np.clip(ar * 1.3 - bl * .3, 0, 255)

def segment_frames(i):
    a, b, mode, cd = T.SEGS[i]
    k = [k for k, c in enumerate(R.CLIPS) if c["t0"] <= a + 1e-6][-1]; c = R.CLIPS[k]
    rd = SeqReader(c["f"]); n = int(round((b - a) * FPS)); SB = T.seg_subs(a, b)
    for j in range(n):
        t = a + j / FPS; lt = j / FPS
        if t >= c["t1"]: k += 1; c = R.CLIPS[k]; rd = SeqReader(c["f"])
        img = VBG.copy()
        ar = arnold(rd.get(clip_time(c, t - c["t0"]) * FPS))
        img[:AR_H] = ar * (1 - AGRAD) + img[:AR_H] * AGRAD
        vover(img, VPLATE, (VW - VPLATE.shape[1]) // 2, 40); vover(img, VLOGO, (VW - VLOGO.shape[1]) // 2, 56)
        q = ease((lt - .1) / .35); L = VCARDS[i]
        vover(img, L, (VW - L.shape[1]) // 2, CARD_TOP + int(24 * (1 - q)), q)
        vsubs(img, t, SB)
        vover(img, BTN, (VW - BTN.shape[1]) // 2, BTN_Y)
        yield img

def end_frames():
    title = R.text_img("Who we are", "Cormorant", 140, "SemiBold", CHAMP)
    sub = R.text_img("How Ganesha Pay works", "Manrope", 44, "SemiBold", GOLD, shadow=False)
    sub2 = R.text_img("explained by Arnold", "Manrope", 44, "SemiBold", GOLD, shadow=False)
    big = T.cta(size=50, h=120, text="Watch full on YouTube")
    link = R.pill("Link below", ic="down", fill=GOLD + (255,), border=GOLD, fg=ONYX, size=56, h=124, padx=54)
    logo = R.END_LOGO
    for j in range(int(round(T.END_D * FPS))):
        lt = j / FPS; img = VBG.copy(); y = 250
        vover(img, logo, (VW - logo.shape[1]) // 2, y, ease(lt / .3)); y += logo.shape[0] + 90
        vover(img, title, (VW - title.shape[1]) // 2, y + int(20 * (1 - ease((lt - .1) / .35))), ease((lt - .1) / .35)); y += title.shape[0] + 10
        vover(img, sub, (VW - sub.shape[1]) // 2, y, ease((lt - .25) / .35)); y += sub.shape[0] - 10
        vover(img, sub2, (VW - sub2.shape[1]) // 2, y, ease((lt - .25) / .35)); y += sub2.shape[0] + 80
        vover(img, big, (VW - big.shape[1]) // 2, y, ease((lt - .4) / .35)); y += big.shape[0] + 60
        vover(img, link, (VW - link.shape[1]) // 2, y + int(10 * np.sin(max(0, lt - .9) * 5)), ease((lt - .6) / .35))
        yield img                                                 # y ends near 1380: the bottom stays free for the link

def encode(frames, out):
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{VW}x{VH}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for img in frames: enc.stdin.write((img + VDITHER).clip(0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait()

def main():
    TMP = T.TMP
    if PREV:
        for i, (a, b, *_ ) in enumerate(T.SEGS):
            for j, img in enumerate(segment_frames(i)):
                if j == int((b - a) * FPS * .6): Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(f"{TMP}/v{i}.jpg"); break
        for j, img in enumerate(end_frames()):
            if j == int(T.END_D * FPS * .8): Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(f"{TMP}/vend.jpg"); break
        return
    files = []
    for i in range(len(T.SEGS)):
        f = f"{TMP}/vseg{i}.mp4"; encode(segment_frames(i), f); files.append(f); print("seg", i, flush=True)
    f = f"{TMP}/vend.mp4"; encode(end_frames(), f); files.append(f)
    durs = [b - a for a, b, *_ in T.SEGS] + [T.END_D]; X = T.X
    total = sum(durs) - X * (len(durs) - 1)
    inp, fc = [], []
    for f in files: inp += ["-i", f]
    nV = len(files)
    for i, (a, b, *_ ) in enumerate(T.SEGS): fc.append(f"[{nV}:a]atrim={a}:{b},asetpts=PTS-STARTPTS[a{i}]")
    fc.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{T.END_D}[a{len(T.SEGS)}]")
    off = 0.0
    for i in range(1, nV):
        off += durs[i - 1] - X
        vin = "[0:v]" if i == 1 else f"[vx{i-1}]"; ain = "[a0]" if i == 1 else f"[ax{i-1}]"
        fc.append(f"{vin}[{i}:v]xfade=transition=fade:duration={X}:offset={off:.3f}[vx{i}]")
        fc.append(f"{ain}[a{i}]acrossfade=d={X}[ax{i}]")
    n = nV - 1
    fc.append(f"[ax{n}]highpass=f=70,volume=13.5dB[vo]")
    fc.append(f"[{nV + 1}:a]atrim=0:{total:.3f},volume=-17dB,afade=t=in:d=0.6,afade=t=out:st={total - 1.6:.3f}:d=1.6[bd]")
    fc.append("[vo][bd]amix=inputs=2:normalize=0,alimiter=limit=0.84:attack=3:release=60:level=false[ao]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inp, "-i", f"{R.Y}/voice.wav", "-i", f"{TMP}/bed.wav", "-filter_complex", ";".join(fc),
                    "-map", f"[vx{n}]", "-map", "[ao]", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", OUT], check=True)
    print(OUT, round(total, 2))

if __name__ == "__main__":
    main()

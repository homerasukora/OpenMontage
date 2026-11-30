"""16:9 trailer (~16 s) of YouTube #1 «Who we are»: five trigger moments of Arnold + big Noir cards,
a permanent gold CTA button «Watch full on YouTube · Link below», end card. Reuses the assets of yt_render.py.
usage: trailer.py out.mp4 [--preview]"""
import sys, os, subprocess, numpy as np
from PIL import Image, ImageDraw
OUT = sys.argv[1]; PREV = "--preview" in sys.argv
sys.argv = [sys.argv[0], "/dev/null"]                      # yt_render reads argv at import
import yt_render as R
from yt_render import W, H, FPS, ONYX, EMERALD, GOLD, CHAMP, S, over, ease, fS, rgba, down, card, pill, sub_layer, cam_view, clip_time, SeqReader

TMP = f"{R.D}/trailer"; os.makedirs(TMP, exist_ok=True)
X = 0.2                                                     # crossfade between parts
# (master start, master end, camera mode, card or None)
SEGS = [(12.95, 15.85, "full", None),
        (89.25, 92.35, "left", ("ORDER FLOW", "Assigned every shift", 70)),
        (94.32, 97.35, "left", ("COMMISSION", "3% + 1%, fixed", 84)),
        (99.25, 101.45, "left", ("DISPUTES", "Your manager handles them", 60)),
        (117.55, 120.60, "left", ("NEW TO P2P?", "Free Academy course", 66))]
END_D = 3.2

# ---------- pieces ----------
def play_icon(px, col):
    im = Image.new("RGBA", (px * S, px * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = px * S
    d.rounded_rectangle([0, p * .14, p, p * .86], radius=p * .2, fill=col)
    d.polygon([(p * .4, p * .32), (p * .4, p * .68), (p * .7, p * .5)], fill=GOLD if col != GOLD else ONYX)
    return im

def cta(size=36, h=82, text="Watch full on YouTube  ·  Link below"):
    f = fS("Manrope", size, "ExtraBold"); padx = 34; icw = int(h * .62)
    tw = int(f.getlength(text) / S); w = tw + 2 * padx + icw + 10
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, h * S - 1], radius=h * S // 2, fill=GOLD + (255,))
    q = int(h * .5); im.alpha_composite(play_icon(q, ONYX + (255,)), (padx * S, (h - q) // 2 * S))
    d.text(((padx + icw + 10) * S, h // 2 * S), text, font=f, fill=ONYX, anchor="lm")
    return rgba(down(im))
CTA = cta()
CTA_Y = H - CTA.shape[0] - 36
NEW = pill("New on YouTube", fill=ONYX + (225,), size=30, h=66, padx=26)
NAME = R.pill("Arnold  ·  Manager, Ganesha Pay", fill=ONYX + (220,), size=32, h=72)

CARDS = {}
def big_card(label, text, size):
    if (label, text) not in CARDS:
        CARDS[(label, text)] = card([("Manrope", 30, "Bold", label, GOLD, .28), ("Cormorant", size, "SemiBold", text, CHAMP, .64)], 700, 270)
    return CARDS[(label, text)]

def seg_subs(a, b):
    """subtitle chunks built only from the words spoken inside this part (no spill-over from neighbours)."""
    return R.chunks(R.merge([w for w in R.RAW if w["s"] >= a - .02 and w["s"] < b - .05]))
def subs(img, t, SUBS):
    for s0, e0, ws in SUBS:
        if s0 <= t < e0:
            L = sub_layer(ws); h, w = L.shape[:2]
            over(img, L, (W - w) // 2, CTA_Y - h - 6, min(1, (t - s0) / .1 + .35)); return

GRAD = np.clip((R.yy[..., None] - H * .55) / (H * .45), 0, 1) ** 1.3 * .78      # bottom shade for subs + button
SIDE = np.clip((R.xx[..., None] - W * .42) / (W * .4), 0, 1) ** 1.2 * .45        # right shade behind the cards

def segment_frames(i):
    a, b, mode, cd = SEGS[i]
    ks = [k for k, c in enumerate(R.CLIPS) if c["t0"] <= a + 1e-6]; k = ks[-1]; c = R.CLIPS[k]
    rd = SeqReader(c["f"]); n = int(round((b - a) * FPS)); SB = seg_subs(a, b)
    for j in range(n):
        t = a + j / FPS; lt = j / FPS
        if t >= c["t1"]: k += 1; c = R.CLIPS[k]; rd = SeqReader(c["f"])
        fr = rd.get(clip_time(c, t - c["t0"]) * FPS)
        img = cam_view(fr, mode)
        img = img * (1 - GRAD)
        if cd: img = img * (1 - SIDE)
        R.draw_logo(img, False)
        if i == 0:
            over(img, NEW, W - NEW.shape[1] - 48, 44, ease(lt / .3))
            over(img, NAME, 60, 640 + int(20 * (1 - ease((lt - .3) / .3))), ease((lt - .3) / .3))
        if cd:
            L = big_card(*cd); q = ease((lt - .15) / .35)
            over(img, L, W - L.shape[1] - 80 + int(40 * (1 - q)), 300, q)
        subs(img, t, SB)
        over(img, CTA, (W - CTA.shape[1]) // 2, CTA_Y)
        yield img

def end_frames():
    title = R.text_img("Who we are", "Cormorant", 120, "SemiBold", CHAMP)
    sub = R.text_img("How Ganesha Pay works  ·  explained by Arnold", "Manrope", 38, "SemiBold", GOLD, shadow=False)
    big = cta(size=50, h=118, text="Watch full on YouTube")
    down_ = R.pill("Link below", ic="down", fill=ONYX + (0,), border=ONYX, fg=CHAMP, size=40, h=80)
    logo = R.END_LOGO
    n = int(round(END_D * FPS))
    for j in range(n):
        lt = j / FPS; img = R.FS_BG.copy()
        y = 180
        over(img, logo, (W - logo.shape[1]) // 2, y, ease(lt / .3)); y += logo.shape[0] + 50
        over(img, title, (W - title.shape[1]) // 2, y + int(20 * (1 - ease((lt - .1) / .35))), ease((lt - .1) / .35)); y += title.shape[0] - 10
        over(img, sub, (W - sub.shape[1]) // 2, y, ease((lt - .25) / .35)); y += sub.shape[0] + 50
        sc = 1 + .03 * np.sin(max(0, lt - .6) * 4)
        b = big if abs(sc - 1) < .002 else R.cv2.resize(big, (int(big.shape[1] * sc), int(big.shape[0] * sc)), interpolation=R.cv2.INTER_AREA)
        over(img, b, (W - b.shape[1]) // 2, y + (big.shape[0] - b.shape[0]) // 2, ease((lt - .4) / .35)); y += big.shape[0] + 26
        over(img, down_, (W - down_.shape[1]) // 2, y + int(8 * np.sin(lt * 5)), ease((lt - .6) / .35))
        yield img

def encode(frames, out):
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for img in frames: enc.stdin.write((img + R.DITHER).clip(0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); enc.wait()

def main():
    if PREV:                                              # one still per part + end card
        for i, (a, b, *_ ) in enumerate(SEGS):
            for j, img in enumerate(segment_frames(i)):
                if j == int((b - a) * FPS * .6): Image.fromarray((img).clip(0, 255).astype(np.uint8)).save(f"{TMP}/p{i}.jpg"); break
        for j, img in enumerate(end_frames()):
            if j == int(END_D * FPS * .7): Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(f"{TMP}/pend.jpg"); break
        return
    files = []
    for i in range(len(SEGS)):
        f = f"{TMP}/seg{i}.mp4"; encode(segment_frames(i), f); files.append(f); print("seg", i, flush=True)
    f = f"{TMP}/end.mp4"; encode(end_frames(), f); files.append(f)
    durs = [b - a for a, b, *_ in SEGS] + [END_D]
    total = sum(durs) - X * (len(durs) - 1)
    subprocess.run(["python3", f"{R.D}/bn/bed.py", f"{TMP}/bed.wav", str(total + 1)], check=True, capture_output=True)
    inp, fc = [], []
    for f in files: inp += ["-i", f]
    nV = len(files)
    for i, (a, b, *_ ) in enumerate(SEGS):
        fc.append(f"[{nV}:a]atrim={a}:{b},asetpts=PTS-STARTPTS[a{i}]")
    fc.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{END_D}[a{len(SEGS)}]")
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
                    "-map", f"[vx{n}]", "-map", "[ao]", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", OUT], check=True)
    print(OUT, round(total, 2))

if __name__ == "__main__":
    main()

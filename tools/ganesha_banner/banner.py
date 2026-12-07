"""Ganesha Pay mid-roll banner (6 s): scene 1 «looking for work» → scene 2 «same man, laptop with the Ganesha Pay logo,
mother at a new washing machine» → «Link below». Voice: «Looking for online work in India? Ganesha Pay. Start with a free
course. Link below.» Two formats (3:4 and 16:9), three deliveries each:
  *_alpha.mov  ProRes 4444 with transparency (rounded card, pop-in / pop-out) — CapCut desktop, Premiere, Final Cut
  *_green.mp4  the same card on pure green — CapCut mobile: Chroma key
  *_full.mp4   full-frame card without pop — simplest overlay / picture-in-picture
usage: banner.py <asset dir with s1_34.png s1_169.png s4_34.png s4_169.png vo.mp3> <out dir> [--preview]"""
import sys, os, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

A, OUT = sys.argv[1], sys.argv[2]; PREV = "--preview" in sys.argv
os.makedirs(OUT, exist_ok=True)
FONTS = os.environ.get("GP_FONTS", "/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad/fonts")
LOGO = os.path.join(os.path.dirname(__file__), "../../assets/ganesha_pay_wordmark_noir.png")
FPS, DUR = 30, 6.0
ONYX = (10, 11, 10); GOLD = (207, 165, 74); CHAMP = (230, 214, 168); GOLD_HI = (226, 194, 122)
VO_AT = 0.30                       # voice starts here; word times below are from the voice file
T_SWITCH = VO_AT + 1.95            # after «…in India?»
T_BRAND = VO_AT + 2.08             # «Ganesha Pay»
T_SUB = VO_AT + 3.10               # «Start with a free course»
T_CTA = VO_AT + 4.60               # «Link below»
S = 2                              # text supersampling

def font(name, size, var):
    f = ImageFont.truetype(f"{FONTS}/{name}.ttf", size * S); f.set_variation_by_name(var); return f

def text_layer(lines, fnt, fill, spacing=1.08, shadow=True, align="left"):
    asc, desc = fnt.getmetrics(); lh = int((asc + desc) * spacing)
    w = max(int(fnt.getlength(t)) for t in lines) + 40 * S; h = lh * len(lines) + 30 * S
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i, t in enumerate(lines):
        x = 20 * S if align == "left" else (w - fnt.getlength(t)) / 2
        d.text((x, 12 * S + i * lh), t, font=fnt, fill=fill + (255,), features=["lnum"])
    im = np.array(im.resize((w // S, h // S), Image.LANCZOS)).astype(np.float32)
    if not shadow: return im
    ta = im[..., 3:] / 255
    sa = cv2.GaussianBlur(im[..., 3], (0, 0), 7)[..., None] / 255 * .8           # soft dark shadow under the letters
    oa = ta + sa * (1 - ta)
    rgb = np.array(fill, np.float32) * ta / np.maximum(oa, 1e-4)
    return np.concatenate([rgb, oa * 255], -1)

def pill(text, size, h):
    f = font("Manrope", size, "ExtraBold"); padx = 40; icw = int(h * .42)
    tw = int(f.getlength(text) / S); w = tw + 2 * padx + icw + 16
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * S - 1, h * S - 1], radius=h * S // 2, fill=GOLD + (255,))
    d.text((padx * S, h * S // 2), text, font=f, fill=ONYX, anchor="lm")
    cx, cy, r = (padx + tw + 16 + icw / 2) * S, h * S / 2, icw * S / 2          # down arrow
    lw = max(3, int(h * .07)) * S
    d.line([(cx, cy - r * .9), (cx, cy + r * .8)], fill=ONYX, width=lw)
    d.line([(cx - r * .7, cy + r * .1), (cx, cy + r * .85), (cx + r * .7, cy + r * .1)], fill=ONYX, width=lw, joint="curve")
    return np.array(im.resize((w, h), Image.LANCZOS)).astype(np.float32)

def logo_plate(width):
    lg = Image.open(LOGO).convert("RGBA"); lg = lg.resize((width, round(lg.height * width / lg.width)), Image.LANCZOS)
    pw, ph = width + 56, lg.height + 30
    pl = Image.new("RGBA", (pw * S, ph * S), (0, 0, 0, 0))
    ImageDraw.Draw(pl).rounded_rectangle([0, 0, pw * S - 1, ph * S - 1], radius=ph * S // 2, fill=ONYX + (200,), outline=GOLD + (120,), width=2 * S)
    pl = pl.resize((pw, ph), Image.LANCZOS); pl.alpha_composite(lg, (28, 15))
    return np.array(pl).astype(np.float32)

def over(dst, src, x, y, a=1.0):
    h, w = src.shape[:2]; H, W = dst.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]; al = s[..., 3:] / 255 * a
    dst[y0:y1, x0:x1, :3] = dst[y0:y1, x0:x1, :3] * (1 - al) + s[..., :3] * al

ease = lambda x: 1 - (1 - min(1, max(0, x))) ** 3
def back(x):                       # ease-out with a small overshoot
    x = min(1, max(0, x)); c = 1.70158 * 1.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2

def cover(img, w, h, zoom, fx=.5, fy=.5):
    ih, iw = img.shape[:2]; s = max(w / iw, h / ih) * zoom
    cw, ch = w / s, h / s; x0 = (iw - cw) * fx; y0 = (ih - ch) * fy
    M = np.array([[s, 0, -x0 * s], [0, s, -y0 * s]], np.float32)
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)

def build(fmt):
    W, H = (1080, 1440) if fmt == "34" else (1920, 1080)
    s1 = cv2.cvtColor(cv2.imread(f"{A}/s1_{'34' if fmt == '34' else '169'}.png"), cv2.COLOR_BGR2RGB).astype(np.float32)
    s2 = cv2.cvtColor(cv2.imread(f"{A}/s4_{'34' if fmt == '34' else '169'}.png"), cv2.COLOR_BGR2RGB).astype(np.float32)
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    if fmt == "34":
        g1 = np.clip((yy - .55) / .45, 0, 1) ** 1.2 * .85                   # scene 1: two-line title at the bottom
        g2 = np.clip((yy - .78) / .22, 0, 1) ** 1.1 * .92                   # scene 2: keep the laptop logo clear
        head = text_layer(["Looking for online work", "in India?"], font("Cormorant", 88, "SemiBold"), CHAMP, align="center")
        sub = text_layer(["Start with a free course"], font("Cormorant", 78, "SemiBold"), CHAMP, align="center")
        cta = pill("Link below", 48, 112)
        logo = logo_plate(300)
        pos_head = ((W - head.shape[1]) // 2, H - head.shape[0] - 70)
        pos_sub = ((W - sub.shape[1]) // 2, H - sub.shape[0] - 46)
        pos_cta = ((W - cta.shape[1]) // 2, H - cta.shape[0] - 50)
    else:
        xx = np.linspace(0, 1, W, dtype=np.float32)[None, :, None]
        g1 = np.clip((yy - .45) / .55, 0, 1) ** 1.2 * .8 + 0 * xx
        g2 = np.clip((yy - .45) / .55, 0, 1) ** 1.2 * .8 * np.clip((xx - .42) / .2, 0, 1)   # right side only: laptop stays clear
        head = text_layer(["Looking for online work", "in India?"], font("Cormorant", 92, "SemiBold"), CHAMP)
        sub = text_layer(["Start with", "a free course"], font("Cormorant", 88, "SemiBold"), CHAMP)
        cta = pill("Link below", 50, 116)
        logo = logo_plate(330)
        pos_head = (W - head.shape[1] - 70, H - head.shape[0] - 60)
        pos_sub = (W - sub.shape[1] - 70, H - sub.shape[0] - 60)
        pos_cta = (W - cta.shape[1] - 90, H - cta.shape[0] - 80)
    pos_logo = ((W - logo.shape[1]) // 2, 34)
    n = int(round(DUR * FPS))
    for j in range(n):
        t = j / FPS
        z1 = 1.0 + .05 * t / T_SWITCH; z2 = 1.0 + .04 * (t - T_SWITCH) / (DUR - T_SWITCH)
        if t < T_SWITCH + .25:
            f1 = cover(s1, W, H, z1); f1 = f1 * (1 - g1)
        if t >= T_SWITCH:
            f2 = cover(s2, W, H, z2); f2 = f2 * (1 - g2)
        if t < T_SWITCH: img = f1
        elif t < T_SWITCH + .25:
            k = (t - T_SWITCH) / .25; img = f1 * (1 - k) + f2 * k
        else: img = f2
        flash = max(0, 1 - abs(t - T_SWITCH - .12) / .14) * .35                # gold flash at the cut
        if flash: img = img * (1 - flash) + np.array(GOLD_HI, np.float32) * flash
        img = img.copy()
        # logo plate: always on, a short pulse on «Ganesha Pay»
        p = 1 + .06 * max(0, 1 - abs(t - T_BRAND - .15) / .25)
        lg = logo if p == 1 else cv2.resize(logo, (int(logo.shape[1] * p), int(logo.shape[0] * p)), interpolation=cv2.INTER_LINEAR)
        over(img, lg, (W - lg.shape[1]) // 2, pos_logo[1] - (lg.shape[0] - logo.shape[0]) // 2, ease(t / .3))
        # scene 1 title
        if t < T_SWITCH + .1:
            q = ease((t - .25) / .35); out = 1 - ease((t - T_SWITCH + .15) / .2)
            over(img, head, pos_head[0], pos_head[1] + int(24 * (1 - q)), q * out)
        # scene 2 subtitle, then the button
        if T_SUB - .1 <= t < T_CTA + .2:
            q = ease((t - T_SUB + .1) / .3); out = 1 - ease((t - T_CTA) / .2)
            over(img, sub, pos_sub[0], pos_sub[1] + int(20 * (1 - q)), q * out)
        if t >= T_CTA:
            q = back((t - T_CTA) / .35); sc = .6 + .4 * q
            b = cv2.resize(cta, (max(2, int(cta.shape[1] * sc)), max(2, int(cta.shape[0] * sc))), interpolation=cv2.INTER_LINEAR)
            bob = int(6 * np.sin(max(0, t - T_CTA - .4) * 7))
            over(img, b, pos_cta[0] + (cta.shape[1] - b.shape[1]) // 2, pos_cta[1] + (cta.shape[0] - b.shape[0]) // 2 + bob, min(1, (t - T_CTA) / .15))
        yield t, img

def card_mask(w, h, r):
    m = Image.new("L", (w * 2, h * 2), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], radius=r * 2, fill=255)
    return np.array(m.resize((w, h), Image.LANCZOS)).astype(np.float32)[..., None] / 255

def render(fmt):
    W, H = (1080, 1440) if fmt == "34" else (1920, 1080)
    M = 28 if fmt == "34" else 36; cw, ch = W - 2 * M, H - 2 * M; R = 36
    mask = card_mask(cw, ch, R)
    border = np.zeros((ch, cw, 4), np.float32)
    bm = Image.new("L", (cw * 2, ch * 2), 0); ImageDraw.Draw(bm).rounded_rectangle([1, 1, cw * 2 - 2, ch * 2 - 2], radius=R * 2, outline=255, width=6)
    border[..., :3] = GOLD; border[..., 3] = np.array(bm.resize((cw, ch), Image.LANCZOS)).astype(np.float32)
    enc = lambda args, out, pix: subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", pix, "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                                    "-i", f"{A}/vo.mp3", "-filter_complex", f"[1:a]adelay={int(VO_AT * 1000)}:all=1,apad[a]", "-map", "0:v", "-map", "[a]",
                                                    "-t", str(DUR), *args, out], stdin=subprocess.PIPE)
    if PREV:
        for t, img in build(fmt):
            if any(abs(t - k) < .5 / FPS for k in (1.4, 2.4, 3.8, 5.4)):
                cv2.imwrite(f"{OUT}/prev_{fmt}_{t:.1f}.jpg", cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
        return
    full = enc(["-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"], f"{OUT}/ganesha_banner_{fmt}_full.mp4", "rgb24")
    alpha = enc(["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-c:a", "pcm_s16le"], f"{OUT}/ganesha_banner_{fmt}_alpha.mov", "rgba")
    green = enc(["-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"], f"{OUT}/ganesha_banner_{fmt}_green.mp4", "rgb24")
    for t, img in build(fmt):
        full.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
        # card: content scaled into the card, rounded, gold border; pop-in 0–0.35 s, pop-out over the last 0.25 s
        card = cv2.resize(img, (cw, ch), interpolation=cv2.INTER_AREA)
        rgba = np.concatenate([card, mask * 255], -1)
        al = border[..., 3:] / 255; rgba[..., :3] = rgba[..., :3] * (1 - al) + border[..., :3] * al
        # always opaque (clean chroma key): pops in with a small overshoot, shrinks away over the last 0.22 s
        if t < .35: sc = .75 + .25 * back(t / .35)          # peak ≈1.034: stays inside the frame
        elif t > DUR - .22: sc = max(.02, 1 - ((t - (DUR - .22)) / .22) ** 2)
        else: sc = 1.0
        if abs(sc - 1) > 1e-3: rgba = cv2.resize(rgba, (max(2, int(cw * sc)), max(2, int(ch * sc))), interpolation=cv2.INTER_LINEAR)
        frame = np.zeros((H, W, 4), np.float32)
        y0, x0 = (H - rgba.shape[0]) // 2, (W - rgba.shape[1]) // 2
        ys, xs = max(0, -y0), max(0, -x0); y0, x0 = max(0, y0), max(0, x0)
        part = rgba[ys:ys + H - y0, xs:xs + W - x0]
        frame[y0:y0 + part.shape[0], x0:x0 + part.shape[1]] = part
        alpha.stdin.write(np.clip(frame, 0, 255).astype(np.uint8).tobytes())
        a = frame[..., 3:] / 255
        g = frame[..., :3] * a + np.array([0, 255, 0], np.float32) * (1 - a)
        green.stdin.write(np.clip(g, 0, 255).astype(np.uint8).tobytes())
    for e in (full, alpha, green): e.stdin.close(); e.wait()

for fmt in ("34", "169"):
    render(fmt); print("done", fmt, flush=True)

import sys, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob(sys.argv[1] + "/p_*")); out = sys.argv[2]
sh = Image.new("RGB", (1920, 540 * ((len(fs) + 1) // 2)), (40, 40, 40))
for k, f in enumerate(fs):
    im = Image.open(f).convert("RGBA"); bg = Image.new("RGBA", im.size, (60, 60, 70, 255)); bg.alpha_composite(im)
    im = bg.convert("RGB").resize((960, 540)); ImageDraw.Draw(im).text((8, 8), f.split("/")[-1], fill=(255, 0, 255)); sh.paste(im, ((k % 2) * 960, (k // 2) * 540))
sh.save(out, quality=85)

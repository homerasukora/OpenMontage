import sys, glob
from PIL import Image, ImageDraw
files = sys.argv[2:] if len(sys.argv) > 2 else sorted(glob.glob('out/check_*.jpg'), key=lambda f: float(f.split('_')[-1][:-4]))
cols = 3; w, h = 640, 360
rows = (len(files) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * (h + 24)), (20, 20, 24))
d = ImageDraw.Draw(S)
for i, f in enumerate(files):
    im = Image.open(f).resize((w, h)); x, y = (i % cols) * w, (i // cols) * (h + 24)
    S.paste(im, (x, y + 24)); d.text((x + 6, y + 5), f.split('/')[-1], fill=(220, 220, 220))
S.save(sys.argv[1], quality=88)

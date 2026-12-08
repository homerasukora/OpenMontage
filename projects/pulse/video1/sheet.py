"""Контактный лист: python3 sheet.py out/sheet.jpg cols t1 t2 ... (берёт out/check_<t>.jpg)"""
import sys
from PIL import Image, ImageDraw
dst, cols, ts = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f'out/check_{float(t):.2f}.jpg') for t in ts]
w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (w * cols, h * rows), 'black')
d = ImageDraw.Draw(S)
for i, (im, t) in enumerate(zip(ims, ts)):
    x, y = (i % cols) * w, (i // cols) * h
    S.paste(im, (x, y)); d.rectangle([x, y, x + 70, y + 22], fill='black'); d.text((x + 4, y + 4), f't={t}', fill='white')
S.save(dst, quality=88)

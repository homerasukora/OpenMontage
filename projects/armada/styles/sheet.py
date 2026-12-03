# Контактный лист: кадры стиля в ряд. python3 sheet.py <style> [out]
import sys, glob
from PIL import Image
st = sys.argv[1]
files = sorted(glob.glob(f'out/{st}_key_*.jpg'))
ims = [Image.open(f) for f in files]
h = 960; ims = [i.resize((int(i.width * h / i.height), h), Image.LANCZOS) for i in ims]
gap = 16
W = sum(i.width for i in ims) + gap * (len(ims) + 1)
sheet = Image.new('RGB', (W, h + 2 * gap), (11, 12, 15))
x = gap
for i in ims: sheet.paste(i, (x, gap)); x += i.width + gap
sheet.save(sys.argv[2] if len(sys.argv) > 2 else f'out/sheet_{st}.jpg', quality=90)

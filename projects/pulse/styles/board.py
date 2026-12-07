# Доска сравнения стилей: 5 мокапов + карточка бренда → out/pulse_styles_board.jpg
from PIL import Image, ImageDraw, ImageFont
import os
D = os.path.dirname(os.path.abspath(__file__))
cw, ch, gap, top = 960, 540, 18, 150
W = cw * 3 + gap * 4; H = top + ch * 2 + gap * 3
im = Image.new('RGB', (W, H), (10, 11, 13)); d = ImageDraw.Draw(im)
f = lambda w, s: ImageFont.truetype(os.path.join(D, 'fonts', w), s)
d.text((gap + 8, 40), 'Pulse Market', font=f('InterDisplay-Bold.otf', 60), fill=(242, 243, 245))
d.text((gap + 8 + d.textlength('Pulse Market ', font=f('InterDisplay-Bold.otf', 60)), 40), '· 5 стилей для видео (three.js)', font=f('InterDisplay-Medium.otf', 60), fill=(255, 77, 0))
for i in range(5):
    t = Image.open(os.path.join(D, 'out', f's{i+1}_tag.jpg')).resize((cw, ch), Image.LANCZOS)
    x = gap + (i % 3) * (cw + gap); y = top + (i // 3) * (ch + gap); im.paste(t, (x, y))
# карточка бренда
x0, y0 = gap + 2 * (cw + gap), top + ch + gap
d.rounded_rectangle((x0, y0, x0 + cw, y0 + ch), 18, fill=(23, 24, 28))
d.text((x0 + 40, y0 + 36), 'Общее для всех стилей', font=f('InterDisplay-Bold.otf', 40), fill=(242, 243, 245))
sw = [('#FF4D00', 'акцент'), ('#0F1012', 'фон'), ('#17181C', 'карточки'), ('#F2F3F5', 'текст'), ('#14A76C', 'ДА'), ('#E2363A', 'НЕТ')]
for k, (c, n) in enumerate(sw):
    xx = x0 + 40 + k * 146; d.rounded_rectangle((xx, y0 + 110, xx + 120, y0 + 190), 12, fill=c, outline=(60, 62, 70))
    d.text((xx, y0 + 200), n, font=f('Inter-Medium.otf', 22), fill=(163, 165, 173)); d.text((xx, y0 + 228), c, font=f('Inter-Regular.otf', 18), fill=(107, 109, 117))
lines = ['Inter Display 700/900 — заголовки, Inter — подписи', 'Линия пульса из знака — сквозная нить ролика', 'Метки «+ 01 / Раздел», как на сайте', 'Субтитры: одна строка, активное слово оранжевым', 'Bloom · глубина резкости · зерно · виньетка']
for k, s in enumerate(lines):
    d.text((x0 + 40, y0 + 290 + k * 44), '+', font=f('Inter-Medium.otf', 28), fill=(255, 77, 0))
    d.text((x0 + 76, y0 + 292 + k * 44), s, font=f('Inter-Regular.otf', 26), fill=(200, 202, 210))
im.save(os.path.join(D, 'out', 'pulse_styles_board.jpg'), quality=90)
print(W, H)

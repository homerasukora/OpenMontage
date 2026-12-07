# Сетка единого стиля: 6 кадров g1–g6 (3×2) с короткими подписями → out/pulse_style_grid.jpg
from PIL import Image, ImageDraw, ImageFont
import os
D = os.path.dirname(os.path.abspath(__file__))
cw, ch, gap, top, cap = 960, 540, 22, 150, 64
W = cw * 3 + gap * 4; H = top + (ch + cap) * 2 + gap * 2
im = Image.new('RGB', (W, H), (10, 11, 13)); d = ImageDraw.Draw(im)
f = lambda w, s: ImageFont.truetype(os.path.join(D, 'fonts', w), s)
b = f('InterDisplay-Bold.otf', 60)
d.text((gap + 8, 42), 'Pulse Market', font=b, fill=(242, 243, 245))
d.text((gap + 8 + d.textlength('Pulse Market ', font=b), 42), '· визуальный стиль', font=f('InterDisplay-Medium.otf', 60), fill=(255, 77, 0))
legend = '3D  ·  2.5D  ·  2D'
d.text((W - gap - 8 - d.textlength(legend, font=f('JetBrainsMono-Medium.ttf', 30)), 66), legend, font=f('JetBrainsMono-Medium.ttf', 30), fill=(107, 109, 117))
caps = [('01', 'Заголовок · 3D', 'оранжевый экран, объёмный текст, «цена» → $'),
        ('02', 'Рынок · 2.5D', 'интерфейс сайта слоями в глубине'),
        ('03', 'Вероятность · 3D', '100 клеток = 100%, горят 54'),
        ('04', 'Два исхода · 3D + 2.5D', 'монета $1 разрезана: 54% «Да» + 46% «Нет»'),
        ('05', 'Контракт · 3D + 2.5D', 'чеканные монеты на столе, стеклянные плашки'),
        ('06', 'Финал · 2.5D', 'знак, объёмное слово, линия пульса')]
for i in range(6):
    t = Image.open(os.path.join(D, 'out', f'g{i+1}.jpg')).resize((cw, ch), Image.LANCZOS)
    x = gap + (i % 3) * (cw + gap); y = top + (i // 3) * (ch + cap + gap); im.paste(t, (x, y))
    n, a, s = caps[i]; ty = y + ch + 16
    d.text((x + 2, ty), '+ ' + n, font=f('JetBrainsMono-Medium.ttf', 26), fill=(255, 77, 0))
    d.text((x + 86, ty - 2), a, font=f('InterDisplay-SemiBold.otf', 30), fill=(242, 243, 245))
    d.text((x + 96 + d.textlength(a, font=f('InterDisplay-SemiBold.otf', 30)), ty + 2), '— ' + s, font=f('Inter-Regular.otf', 26), fill=(163, 165, 173))
im.save(os.path.join(D, 'out', 'pulse_style_grid.jpg'), quality=90)
print(W, H)

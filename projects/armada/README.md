# Armada Community — видео (YouTube, 9:16)

Отдельный бренд, не KoiPay: правила KoiPay из корневого CLAUDE.md здесь не действуют.
Стиль снят с armadacommunity.com (styles.css): графит `#0b0c0f / #101115 / #16171c / #1c1d23`, текст `#ecedf1 / #a7a9b4 / #858793`,
единственный сигнал — фиолетовый `#a193ff` (кнопка `#6e5ff0`), шрифты Jost (заголовки, 500) и Golos Text (текст), зерно.
Знак — точная копия SVG `#mark` с сайта (грани g1/g2 + ромб), анимация финала повторяет заставку сайта (`.preload`).

## styles/ — мокапы 4 стилей для ролика про Domer
| Файл | Что |
|---|---|
| `common.js` | токены, шрифты, знак и логотип, заставка-логотип, субтитры, зерно |
| `fleet.js` | A «Флот»: 2.5D-флот планеров в столбе света, маскот «Скаут» |
| `table.js` | B «Стол»: фишки-контракты, карты-события, ценники на графитовом сукне |
| `dossier.js` | C «Досье»: бумага, маркер, нити, штампы на доске |
| `signal.js` | D «Сигнал»: кинетическая типографика и инфографика сайта |
| `render.js` | Playwright: `node render.js keys <style> [dpr]`, `node render.js clip <style> [dpr]` |
| `board.js`, `sheet.py` | доска сравнения и контактные листы |

```bash
cd projects/armada/styles
node render.js keys fleet 1          # 5 ключевых кадров 1080×1920 → out/
node render.js clip fleet 0.6667     # кадры ролика 720×1280 → out/frames_fleet/
ffmpeg -framerate 30 -i out/frames_fleet/f%05d.jpg -c:v libx264 -crf 20 -pix_fmt yuv420p out/armada_style_fleet.mp4
node board.js                        # out/armada_styles_board.jpg
```

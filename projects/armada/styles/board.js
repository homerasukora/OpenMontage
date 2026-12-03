// Доска сравнения стилей (кадры out/<style>_key_*.jpg) и подписи для видео 2×2.
//   node board.js            → out/armada_styles_board.jpg, out/label_<style>.png
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
const STYLES = [
  ['fleet', 'A', 'Флот', '2.5D-мир первого экрана сайта · маскот «Скаут» — живой знак Armada'],
  ['table', 'B', 'Стол', 'Тактильный 2.5D-натюрморт: фишки-контракты, карты-события, ценники'],
  ['dossier', 'C', 'Досье', 'Расследование блогера: бумага, маркер от руки, нити, штампы'],
  ['signal', 'D', 'Сигнал', 'Кинетическая типографика и инфографика языком сайта'],
];
const FONTS = `
@font-face { font-family: 'Jost'; font-weight: 300 600; src: url(/fonts/jost-cyrillic.woff2) format('woff2'); unicode-range: U+0400-045F; }
@font-face { font-family: 'Jost'; font-weight: 300 600; src: url(/fonts/jost-latin.woff2) format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: 'Golos Text'; font-weight: 400 600; src: url(/fonts/golos-text-cyrillic.woff2) format('woff2'); unicode-range: U+0400-045F; }
@font-face { font-family: 'Golos Text'; font-weight: 400 600; src: url(/fonts/golos-text-latin.woff2) format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 2400, height: 1000 } });
  await page.route('http://armada.local/**', (route) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: f.endsWith('.woff2') ? 'font/woff2' : f.endsWith('.jpg') ? 'image/jpeg' : 'text/html' });
  });
  const scenes = ['1_hook', '2_contract', '3_pope', '4_vance', '5_outro'];
  const rows = STYLES.map(([id, L, name, sub]) => `
    <section><header><b>${L}</b><h2>${name}</h2><p>${sub}</p></header>
    <div class="row">${scenes.map((s) => `<img src="/out/${id}_key_${s}.jpg">`).join('')}</div></section>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
    body { margin: 0; background: #0b0c0f; color: #ecedf1; font-family: 'Golos Text'; padding: 56px 64px 24px; width: 2272px; }
    h1 { font: 500 64px/1 Jost; letter-spacing: -.02em; margin: 0 0 12px; } h1 em { font-style: normal; color: #a193ff; }
    .lead { color: #a7a9b4; font-size: 26px; margin: 0 0 40px; }
    section { margin-bottom: 44px; }
    header { display: flex; align-items: baseline; gap: 18px; margin-bottom: 18px; border-top: 1px solid rgba(236,237,241,.12); padding-top: 22px; }
    header b { font: 500 30px Jost; color: #0b0c0f; background: #a193ff; width: 44px; height: 44px; border-radius: 10px; display: grid; place-items: center; align-self: center; }
    h2 { font: 500 46px Jost; margin: 0; } header p { color: #a7a9b4; font-size: 26px; margin: 0; }
    .row { display: flex; gap: 18px; } .row img { width: 440px; border-radius: 14px; display: block; }
  </style></head><body><h1>Armada Community · <em>4 стиля</em> для ролика про Domer</h1>
  <p class="lead">Одни и те же 5 моментов сценария в каждом стиле: хук · контракт · 250 : 1 · PENCE/VANCE · финал. Вертикаль 9:16, всё нарисовано кодом.</p>
  ${rows}</body></html>`;
  fs.writeFileSync(path.join(ROOT, 'out', '_board.html'), html);
  await page.goto('http://armada.local/out/_board.html');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(ROOT, 'out', 'armada_styles_board.jpg'), fullPage: true, type: 'jpeg', quality: 90 });

  // подписи для видео 2×2 (ячейка 540×960)
  const lp = await browser.newPage({ viewport: { width: 540, height: 960 } });
  await lp.route('http://armada.local/**', (route) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: f.endsWith('.woff2') ? 'font/woff2' : 'text/html' });
  });
  for (const [id, L, name] of STYLES) {
    fs.writeFileSync(path.join(ROOT, 'out', '_label.html'), `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
      html, body { margin: 0; background: transparent; }
      div { position: absolute; left: 0; right: 0; bottom: 0; height: 170px; display: flex; align-items: flex-end; gap: 12px; padding: 0 0 26px 26px;
        background: linear-gradient(transparent, rgba(11,12,15,.92) 60%); }
      b { font: 500 24px Jost; color: #0b0c0f; background: #a193ff; width: 38px; height: 38px; border-radius: 9px; display: grid; place-items: center; }
      span { font: 500 36px/38px Jost; color: #ecedf1; }
    </style></head><body><div><b>${L}</b><span>${name}</span></div></body></html>`);
    await lp.goto('http://armada.local/out/_label.html');
    await lp.evaluate(() => document.fonts.ready);
    await lp.screenshot({ path: path.join(ROOT, 'out', `label_${id}.png`), omitBackground: true });
  }
  await browser.close();
})();

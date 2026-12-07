// Мокапы стилей Pulse Market (1920×1080).
//   node render.js [s1 s2 ...] [--t=2.5] [--board]   → out/<id>.jpg
// WebGL в headless Chromium через SwiftShader (CPU), файлы отдаются через page.route.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png', '.json': 'application/json' };
const args = process.argv.slice(2);
const ids = args.filter((a) => !a.startsWith('--'));
const T = +((args.find((a) => a.startsWith('--t=')) || '--t=3').slice(4));
const board = args.includes('--board');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
  for (const id of ids.length ? ids : ['s1', 's2', 's3', 's4', 's5']) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.error(id, 'page:', m.text()); });
    page.on('pageerror', (e) => console.error(id, 'pageerror:', e.message));
    await page.route('http://pulse.local/**', (route) => {
      const p = decodeURIComponent(new URL(route.request().url()).pathname), f = path.join(ROOT, p);
      if (!fs.existsSync(f)) { console.error('404', p); return route.fulfill({ status: 404, body: 'nf' }); }
      route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const t0 = Date.now();
    await page.goto(`http://pulse.local/index.html?s=${id}`);
    await page.waitForFunction(() => window.READY === true, null, { timeout: 240000 });
    await page.evaluate(([t, b]) => window.frame(t, b), [T, board]);
    const url = await page.evaluate(() => window.frameJPEG(0.93));
    fs.writeFileSync(path.join(ROOT, 'out', `${id}${board ? '_tag' : ''}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${id}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    await page.close();
  }
  await browser.close();
})();

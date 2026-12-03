// Рендер ключевых кадров ролика (16:9).
//   node render.js stills [id ...]   → out/still_<n>_<id>.jpg
// WebGL в headless Chromium — через SwiftShader (CPU), как в HORUS playbook.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

(async () => {
  const [mode = 'stills', ...ids] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.error('page:', m.text()); });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.route('http://armada.local/**', (route) => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname);
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) { console.error('404', p); return route.fulfill({ status: 404, body: 'nf' }); }
    route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const t0 = Date.now();
  await page.goto('http://armada.local/index.html');
  await page.waitForFunction(() => window.READY === true, null, { timeout: 180000 });
  console.log(`ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  const all = await page.evaluate(() => window.SHOTS);
  const list = ids.length ? ids : all;
  fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
  for (const id of list) {
    const t1 = Date.now();
    await page.evaluate((id) => window.shoot(id, 7), id);
    const url = await page.evaluate(() => window.frameJPEG(0.93));
    const n = all.indexOf(id) + 1;
    fs.writeFileSync(path.join(ROOT, 'out', `still_${n}_${id}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${id}: ${((Date.now() - t1) / 1000).toFixed(1)}s`);
  }
  await browser.close();
})();

// VIRUS2027 style frames: node render.js <frameId> [frameId ...]  →  out/<frameId>.jpg
// ids starting with 'p' (portrait) render 9:16 at 1080×1920 for TikTok; others 16:9 at 1920×1080.
// Each frame is src/frames/<id>.js (default export: async ({ out, gl, Wd }) => draws the final image into `out`).
// WebGL runs in headless Chromium on the CPU (SwiftShader), like the Armada kit.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
(async () => {
  const ids = process.argv.slice(2);
  if (!ids.length) { console.error('usage: node render.js <frameId> ...'); process.exit(1); }
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let failed = 0;
  for (const id of ids) {
    const vert = id.startsWith('p');
    const page = await browser.newPage({ viewport: vert ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.error(`[${id}] page:`, m.text()); });
    page.on('pageerror', (e) => { console.error(`[${id}] pageerror:`, e.message); failed++; });
    await page.route('http://v27.local/**', (route) => {
      const p = decodeURIComponent(new URL(route.request().url()).pathname);
      const f = path.join(ROOT, p);
      if (!fs.existsSync(f)) { console.error('404', p); return route.fulfill({ status: 404, body: 'nf' }); }
      route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const t0 = Date.now();
    await page.goto(`http://v27.local/index.html?frame=${id}${vert ? '&fmt=916' : ''}`);
    try { await page.waitForFunction(() => window.READY === true, null, { timeout: 600000 }); }
    catch (e) { console.error(`[${id}] not ready:`, e.message); failed++; await page.close(); continue; }
    const url = await page.evaluate(() => window.frameJPEG(0.94));
    fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'out', `${id}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${id}: ${((Date.now() - t0) / 1000).toFixed(1)}s → out/${id}.jpg`);
    await page.close();
  }
  await browser.close();
  process.exit(failed ? 2 : 0);
})();

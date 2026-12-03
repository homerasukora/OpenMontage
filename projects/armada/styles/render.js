// Рендер мокапов стилей Armada.
//   node render.js keys  <style> [dpr]          → out/<style>_key_<scene>.jpg (кадр в момент scene.key)
//   node render.js clip  <style> [dpr] [a b]    → out/frames_<style>/f00000.jpg … (все сцены подряд, 30 fps; кадры a..b)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };

(async () => {
  const [mode, style, dprArg, a, b] = process.argv.slice(2);
  const dpr = parseFloat(dprArg || '1');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: Math.round(1080 * dpr), height: Math.round(1920 * dpr) } });
  page.on('console', (m) => { if (m.type() === 'error') console.error('page:', m.text()); });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.route('http://armada.local/**', (route) => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname);
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto(`http://armada.local/index.html?style=${style}&dpr=${dpr}`);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 30000 });
  const scenes = await page.evaluate(() => window.SCENES);
  const out = path.join(ROOT, 'out');
  fs.mkdirSync(out, { recursive: true });
  const save = async (file) => {
    const url = await page.evaluate(() => window.frameJPEG(0.93));
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  };
  if (mode === 'keys') {
    for (let i = 0; i < scenes.length; i++) {
      await page.evaluate(([i, t]) => window.renderAt(i, t, 7), [i, scenes[i].key]);
      await save(path.join(out, `${style}_key_${i + 1}_${scenes[i].id}.jpg`));
    }
  } else {
    const fps = 30, list = [];
    scenes.forEach((s, i) => { const n = Math.round(s.dur * fps); for (let k = 0; k < n; k++) list.push([i, k / fps]); });
    const dir = path.join(out, `frames_${style}`);
    fs.mkdirSync(dir, { recursive: true });
    const from = a ? +a : 0, to = b ? Math.min(+b, list.length) : list.length;
    const t0 = Date.now();
    for (let f = from; f < to; f++) {
      await page.evaluate(([i, t, f]) => window.renderAt(i, t, f), [...list[f], f]);
      await save(path.join(dir, `f${String(f).padStart(5, '0')}.jpg`));
    }
    console.log(`${style}: frames ${from}-${to} of ${list.length} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await browser.close();
})();

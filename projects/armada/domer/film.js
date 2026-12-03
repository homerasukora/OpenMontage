// Рендер полного ролика.
//   node film.js info                       → audio/cues.json (звуковые события) + длительность
//   node film.js check t1,t2,... [scale]    → out/check_<t>.jpg (проверочные кадры)
//   node film.js audit [шаг]                → нити без трассы + графика в зоне субтитров
//   node film.js frames <from> <to> <dir> [scale]  → <dir>/f00000.jpg … (пропускает готовые)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };

async function open(scale) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) console.error('page:', m.text()); });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.route('http://armada.local/**', (route) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto(`http://armada.local/index.html?film=1&scale=${scale}`);
  await Promise.race([page.waitForFunction(() => window.READY === true, null, { timeout: 300000 }), new Promise((_, rej) => page.on('pageerror', (e) => rej(e)))]);
  return { browser, page };
}
const shot = async (page, t, frame, file, q = 0.92) => {
  await page.evaluate(([t, f]) => window.renderAt(t, f), [t, frame]);
  const url = await page.evaluate((q) => window.frameJPEG(q), q);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
};

(async () => {
  const [mode, a, b, c, d] = process.argv.slice(2);
  if (mode === 'info') {
    const { browser, page } = await open(0.5);
    const info = await page.evaluate(() => window.INFO);
    fs.writeFileSync(path.join(ROOT, 'audio', 'cues.json'), JSON.stringify(info, null, 1));
    console.log(`total ${info.total}s, cues ${info.cues.length}`);
    await browser.close();
  } else if (mode === 'check') {
    const scale = +(b || 0.6667);
    const { browser, page } = await open(scale);
    fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
    for (const t of a.split(',').map(Number)) {
      const t0 = Date.now();
      await shot(page, t, Math.round(t * 30), path.join(ROOT, 'out', `check_${t.toFixed(2)}.jpg`));
      console.log(`t=${t}: ${Date.now() - t0}ms`);
    }
    await browser.close();
  } else if (mode === 'audit') {
    // проверка без рендера: нити без трассы и «Сигнал», залезающий в зону субтитров (шаг a секунд)
    const { browser, page } = await open(0.5);
    const r = await page.evaluate((st) => window.AUDIT(st), +(a || 0.2));
    r.forEach((x) => console.log(x));
    console.log(`audit: ${r.length} замечаний`);
    await browser.close();
  } else if (mode === 'frames') {
    const from = +a, to = +b, dir = c, scale = +(d || 1);
    fs.mkdirSync(dir, { recursive: true });
    const { browser, page } = await open(scale);
    const t0 = Date.now(); let n = 0;
    for (let f = from; f < to; f++) {
      const file = path.join(dir, `f${String(f).padStart(5, '0')}.jpg`);
      if (fs.existsSync(file)) continue;
      await shot(page, f / 30, f, file, 0.93); n++;
      if (n % 50 === 0) console.log(`${f} · ${((Date.now() - t0) / n / 1000).toFixed(2)} s/кадр`);
    }
    console.log(`done ${from}-${to}: ${n} кадров за ${((Date.now() - t0) / 1000).toFixed(0)} с`);
    await browser.close();
  }
})();

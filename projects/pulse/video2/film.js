// Драйвер ролика 2 (Pulse Market · «Polymarket vs Kalshi»).
//   node film.js info                       → audio/cues.json (звук) + subs.srt
//   node film.js check t1,t2,... [scale]    → out/check_<t>.jpg
//   node film.js frames <from> <to> <dir> [scale]  → <dir>/f00000.jpg … (готовые пропускает)
// Файлы: сначала video2/, иначе ../styles/ (шрифты, three, общие модули).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = __dirname, STY = path.join(ROOT, '..', 'styles');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf', '.ttf': 'font/ttf', '.json': 'application/json', '.png': 'image/png' };

async function open(scale) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL_CLOSE_PATH/.test(m.text())) console.error('page:', m.text()); });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.route('http://pulse.local/**', (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    let f = path.join(ROOT, p);
    if (p.startsWith('/styles/')) f = path.join(STY, p.slice(8));
    else if (!fs.existsSync(f)) f = path.join(STY, p);
    if (!fs.existsSync(f)) { console.error('404', p); return route.fulfill({ status: 404, body: 'nf' }); }
    route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto(`http://pulse.local/index.html?scale=${scale}&host=${process.env.HOST || ''}`);
  await Promise.race([page.waitForFunction(() => window.READY === true, null, { timeout: 600000, polling: 500 }), new Promise((_, rej) => page.on('pageerror', (e) => rej(e)))]);
  return { browser, page };
}
const shot = async (page, t, file, q = 0.92) => {
  const url = await page.evaluate(([t, q]) => { window.renderAt(t); return window.frameJPEG(q); }, [t, q]);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
};
const srtT = (s) => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

(async () => {
  const [mode, a, b, c, d] = process.argv.slice(2);
  if (mode === 'info') {
    const { browser, page } = await open(0.25);
    const info = await page.evaluate(() => window.INFO);
    fs.writeFileSync(path.join(ROOT, 'audio', 'cues.json'), JSON.stringify(info, null, 1));
    const srt = info.phrases.map((p, i) => `${i + 1}\n${srtT(p.t0)} --> ${srtT(p.t1)}\n${p.text}\n`).join('\n');
    fs.writeFileSync(path.join(ROOT, 'subs.srt'), srt);
    console.log(`total ${info.total}s, cues ${info.cues.length}, phrases ${info.phrases.length}`);
    await browser.close();
  } else if (mode === 'check') {
    const scale = +(b || 0.5);
    const { browser, page } = await open(scale);
    fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
    for (const t of a.split(',').map(Number)) {
      const t0 = Date.now();
      await shot(page, t, path.join(ROOT, 'out', `check_${t.toFixed(2)}.jpg`));
      console.log(`t=${t}: ${Date.now() - t0}ms`);
    }
    await browser.close();
  } else if (mode === 'frames') {
    const from = +a, to = +b, dir = c, scale = +(d || 1);
    fs.mkdirSync(dir, { recursive: true });
    const { browser, page } = await open(scale);
    const t0 = Date.now(); let n = 0;
    for (let f = from; f < to; f++) {
      const file = path.join(dir, `f${String(f).padStart(5, '0')}.jpg`);
      if (fs.existsSync(file)) continue;
      await shot(page, f / 30, file, 0.92); n++;
      if (n % 100 === 0) console.log(`${f} · ${((Date.now() - t0) / n / 1000).toFixed(2)} s/кадр`);
    }
    console.log(`done ${from}-${to}: ${n} кадров за ${((Date.now() - t0) / 1000).toFixed(0)} с`);
    await browser.close();
  }
})();

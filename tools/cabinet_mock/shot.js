// usage: node shot.js OUTDIR screen1,screen2,...  (1920x1080 PNG per screen)
const { chromium } = require('playwright');
(async () => {
  const [out, list] = process.argv.slice(2); require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 });
  for (const s of list.split(',')) {
    await p.goto('file://' + __dirname + '/index.html?s=' + s); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    await p.screenshot({ path: `${out}/${s}.png` });
  }
  await b.close();
})();

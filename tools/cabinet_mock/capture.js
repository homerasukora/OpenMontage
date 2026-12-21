// Screen states for the screen-recording renderer.
// usage: node capture.js states.json OUTDIR   (states.json: [{id, s, st}]) -> OUTDIR/<id>.png (DSF 2) + OUTDIR/boxes.json
// boxes.json: {id: {h: page height (css px), k: {key: [x, y, w, h]}}} for every element with data-k.
// Also renders the cursor sprites (macOS-like) to OUTDIR/cursor_*.png.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [file, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const states = JSON.parse(fs.readFileSync(file, 'utf8'));
  const bfile = `${out}/boxes.json`; const boxes = fs.existsSync(bfile) ? JSON.parse(fs.readFileSync(bfile, 'utf8')) : {};
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  let n = 0;
  for (const s of states) {
    if (boxes[s.id] && fs.existsSync(`${out}/${s.id}.png`)) continue;
    await p.goto('file://' + __dirname + '/index.html?s=' + s.s + '&st=' + encodeURIComponent(JSON.stringify(s.st || {})));
    await p.evaluate(() => document.fonts.ready);
    const info = await p.evaluate(() => ({ h: document.documentElement.scrollHeight, tall: document.documentElement.classList.contains('tall'),
      k: Object.fromEntries([...document.querySelectorAll('[data-k]')].map(e => { const r = e.getBoundingClientRect(); return [e.dataset.k, [r.x + scrollX, r.y + scrollY, r.width, r.height]]; })) }));
    await p.screenshot({ path: `${out}/${s.id}.png`, fullPage: info.tall });
    boxes[s.id] = { h: info.tall ? info.h : 900, k: info.k }; n++;
  }
  fs.writeFileSync(bfile, JSON.stringify(boxes));
  // cursor sprites: black arrow / white hand with dark outline / I-beam / not-allowed, hot spot noted in the file name order
  const C = {
    arrow: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="44" viewBox="0 0 32 44"><path d="M3 2 L3 32 L10.5 25 L15.5 36.5 L20.5 34.3 L15.6 23 L25.5 23 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
    hand: `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44"><g stroke="#111" stroke-width="4.4" stroke-linejoin="round" fill="#111">
      <rect x="11" y="2" width="7" height="22" rx="3.5"/><rect x="17.5" y="12" width="6" height="13" rx="3"/><rect x="23" y="13.5" width="6" height="12" rx="3"/><rect x="28" y="16" width="5" height="11" rx="2.5"/>
      <path d="M11 20 L5.5 15.5 Q2.5 14 2.2 17.5 L9 31 Q11 40 18 41 L26 41 Q33 39 33 31 L33 22 L11 22 Z"/></g>
      <g fill="#fff"><rect x="11" y="2" width="7" height="22" rx="3.5"/><rect x="17.5" y="12" width="6" height="13" rx="3"/><rect x="23" y="13.5" width="6" height="12" rx="3"/><rect x="28" y="16" width="5" height="11" rx="2.5"/>
      <path d="M11 20 L5.5 15.5 Q2.5 14 2.2 17.5 L9 31 Q11 40 18 41 L26 41 Q33 39 33 31 L33 22 L11 22 Z"/></g>
      <g stroke="#111" stroke-width="1.3"><path d="M17.5 14 V24 M23 15.5 V24.5 M28 18 V25"/></g></svg>`,
    ibeam: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="36" viewBox="0 0 16 36"><path d="M3 3 Q8 3 8 7 L8 29 Q8 33 3 33 M13 3 Q8 3 8 7 M8 29 Q8 33 13 33" fill="none" stroke="#fff" stroke-width="4.5"/><path d="M3 3 Q8 3 8 7 L8 29 Q8 33 3 33 M13 3 Q8 3 8 7 M8 29 Q8 33 13 33" fill="none" stroke="#111" stroke-width="2"/></svg>`,
    no: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="44" viewBox="0 0 32 44"><path d="M3 2 L3 32 L10.5 25 L15.5 36.5 L20.5 34.3 L15.6 23 L25.5 23 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="23" cy="34" r="7.5" fill="#fff" stroke="#111" stroke-width="1.6"/><circle cx="23" cy="34" r="5" fill="none" stroke="#d33" stroke-width="2"/><path d="M19.5 37.5 L26.5 30.5" stroke="#d33" stroke-width="2"/></svg>`,
  };
  const cp = await b.newPage({ viewport: { width: 64, height: 64 }, deviceScaleFactor: 3 });
  for (const [k, svg] of Object.entries(C)) {
    await cp.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    const el = await cp.$('svg'); await el.screenshot({ path: `${out}/cursor_${k}.png`, omitBackground: true });
  }
  await b.close(); console.log('captured', n, 'states');
})();

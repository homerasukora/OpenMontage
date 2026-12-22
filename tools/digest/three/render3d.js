// usage: node render3d.js <scene> <outdir> [--times t1,t2,...]   (default: all frames at 30 fps)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [scene, out] = process.argv.slice(2); const ti = process.argv.indexOf('--times');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const VERT = process.argv.includes('--vert'); const p = await b.newPage({ viewport: VERT ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await p.goto('http://127.0.0.1:8765/scenes.html' + (VERT ? '?v=1' : '')); await p.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const ci = process.argv.indexOf('--cues'), di = process.argv.indexOf('--dur');
  const cues = ci > 0 ? Object.fromEntries(process.argv[ci + 1].split(',').map(x => x.split('=')).map(([k, v]) => [k, +v])) : null;
  await p.evaluate(([c, d]) => { window.CUES = c; window.DUR = d; }, [cues, di > 0 ? +process.argv[di + 1] : null]);
  const info = await p.evaluate(n => window.setupScene(n), scene); const fmt = info.opaque ? 'jpg' : 'png';
  const times = ti > 0 ? process.argv[ti + 1].split(',').map(Number) : Array.from({ length: Math.round(info.dur * 30) }, (_, i) => i / 30);
  const t0 = Date.now();
  for (let i = 0; i < times.length; i++) {
    const d = await p.evaluate(([t, f]) => window.renderAt(t, f), [times[i], fmt]);
    const name = ti > 0 ? `p_${times[i].toFixed(2)}.${fmt}` : `f_${String(i).padStart(4, '0')}.${fmt}`;
    fs.writeFileSync(`${out}/${name}`, Buffer.from(d.split(',')[1], 'base64'));
  }
  console.log(scene, 'frames', times.length, 'ms/frame', Math.round((Date.now() - t0) / times.length), 'dur', info.dur, fmt);
  await b.close();
})();

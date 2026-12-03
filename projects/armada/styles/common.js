// Armada Community — общие токены и помощники для мокапов стилей (9:16, 1080×1920).
// Цвета и шрифты сняты с armadacommunity.com (styles.css): графит в нескольких тонах, зерно, один сигнал — фиолетовый.
export const W = 1080, H = 1920;
export const C = {
  void: '#0b0c0f', bg0: '#101115', bg1: '#16171c', bg2: '#1c1d23',
  t1: '#ecedf1', t2: '#a7a9b4', t3: '#858793',
  sig: '#a193ff', vio: '#6e5ff0', vio2: '#5b4ce6', silver: '#c9cad6', lav: '#ADA8F0',
};
export const HEAD = 'Jost', SANS = 'Golos Text';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  out5: (t) => 1 - Math.pow(1 - t, 5),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
// cubic-bezier(.2,.7,.1,1) — общий easing сайта (--ease)
export const siteEase = bezier(0.2, 0.7, 0.1, 1);
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const fx = (t) => ((ax * t + bx) * t + cx) * t, fy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (fx(t) - x) / d; t = clamp(t); }
    return fy(t);
  };
}
export function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export const font = (w, s, f = HEAD) => `${w} ${s}px "${f}"`;

export function text(ctx, s, x, y, o = {}) {
  ctx.save();
  ctx.font = font(o.w || 500, o.size || 48, o.f || HEAD);
  ctx.fillStyle = o.color || C.t1;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'alphabetic';
  ctx.letterSpacing = o.ls ? `${o.ls}px` : '0px';
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur || 30; }
  ctx.fillText(s, x, y);
  ctx.restore();
}
export function measure(ctx, s, o = {}) {
  ctx.save(); ctx.font = font(o.w || 500, o.size || 48, o.f || HEAD); ctx.letterSpacing = o.ls ? `${o.ls}px` : '0px';
  const m = ctx.measureText(s).width; ctx.restore(); return m;
}
// строка из кусков разного цвета: [[текст, цвет], ...], выравнивание по центру/левому краю
export function rich(ctx, parts, x, y, o = {}) {
  const ws = parts.map(([s]) => measure(ctx, s, o));
  const total = ws.reduce((a, b) => a + b, 0);
  let cx = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
  parts.forEach(([s, col], i) => { text(ctx, s, cx, y, { ...o, align: 'left', color: col }); cx += ws[i]; });
  return total;
}

// ── зерно и виньетка ─────────────────────────────────────────
let grainCv = null;
export function grain(ctx, frame, amt = 0.07) {
  if (!grainCv) {
    grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 384;
    const g = grainCv.getContext('2d'), id = g.createImageData(384, 384), r = rng(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = (r() * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = amt;
  const r = rng(frame * 31 + 3), ox = -(r() * 384) | 0, oy = -(r() * 384) | 0;
  for (let y = oy; y < H; y += 384) for (let x = ox; x < W; x += 384) ctx.drawImage(grainCv, x, y);
  ctx.restore();
}
export function vignette(ctx, a = 0.55) {
  const g = ctx.createRadialGradient(W / 2, H * 0.45, W * 0.35, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// ── знак Armada: точная копия SVG с сайта (#mark, градиенты g1/g2) ──
const G1 = '<linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#C9CAD6"/><stop offset="1" stop-color="#ADA8F0"/></linearGradient>';
const G2 = '<linearGradient id="g2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ADA8F0"/><stop offset="1" stop-color="#6E5FF0"/></linearGradient>';
export const MARK_POLY = {
  l: [[50, 4], [50, 62], [14, 96], [4, 90]],
  r: [[50, 4], [96, 90], [86, 96], [50, 62]],
  d: [[50, 70], [60, 80], [50, 90], [40, 80]],
};
const svgOf = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="800" height="800"><defs>${G1}${G2}</defs>${inner}</svg>`;
const img = (s) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); return i; };
export const MARK = {
  full: img(svgOf('<polygon points="50,4 50,62 14,96 4,90" fill="url(#g1)"/><polygon points="50,4 96,90 86,96 50,62" fill="url(#g2)"/><polygon points="50,70 60,80 50,90 40,80" fill="url(#g1)"/>')),
  l: img(svgOf('<polygon points="50,4 50,62 14,96 4,90" fill="url(#g1)"/>')),
  r: img(svgOf('<polygon points="50,4 96,90 86,96 50,62" fill="url(#g2)"/>')),
  d: img(svgOf('<polygon points="50,70 60,80 50,90 40,80" fill="url(#g1)"/>')),
  dSig: img(svgOf('<polygon points="50,70 60,80 50,90 40,80" fill="#a193ff"/>')),
};
export async function ready() {
  await Promise.all(Object.values(MARK).map((i) => i.decode()));
  const fams = [[HEAD, [400, 500, 600]], [SANS, [400, 500, 600]]];
  const loads = [];
  for (const [f, ws] of fams) for (const w of ws) for (const s of ['Ab', 'Аб', '$¢%']) loads.push(document.fonts.load(`${w} 40px "${f}"`, s));
  await Promise.all(loads);
}
export function drawMark(ctx, cx, cy, size, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(MARK.full, cx - size / 2, cy - size / 2, size, size); ctx.restore();
}

// Логотип в строку, как в шапке сайта: знак 30, отступ 12, ARMADA 18/.14em, COMMUNITY 11/.27em серебром
export function logoRow(ctx, x, cy, s = 1, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  const m = 30 * s;
  ctx.drawImage(MARK.full, x, cy - m / 2, m, m);
  const tx = x + m + 12 * s, top = cy - 16 * s;
  text(ctx, 'ARMADA', tx, top + 18 * s * 0.86, { size: 18 * s, w: 500, ls: 18 * s * 0.14 });
  text(ctx, 'COMMUNITY', tx, top + 21 * s + 11 * s * 0.86, { size: 11 * s, w: 500, ls: 11 * s * 0.27, color: C.silver });
  ctx.restore();
}

// Заставка сайта «свет → знак → имя» (styles.css: .preload): свет .08–.98 с, ромб .04–.56, левая грань .26–.94,
// правая .38–1.06, буквы с .6 с через .038 с. Здесь — в масштабе видео, по центру (cx, cy знака).
export function logoIntro(ctx, t, cx, cy, s = 3) {
  const e = siteEase;
  const ms = 110 * s; // размер знака
  // свет
  const kl = e(seg(t, 0.08, 0.98));
  if (kl > 0) {
    const r = 210 * s * (0.2 + 0.8 * kl);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(161,147,255,${0.34 * kl})`); g.addColorStop(0.55, `rgba(161,147,255,${0.08 * kl})`); g.addColorStop(1, 'rgba(161,147,255,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
  const x0 = cx - ms / 2, y0 = cy - ms / 2, u = ms / 100;
  const facet = (im, k, dx, dy, rot, ox, oy) => {
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k;
    const px = x0 + ox * u, py = y0 + oy * u; // transform-origin: 50% 100% бокса грани
    ctx.translate(px + dx * (1 - k) * u * 1.6, py + dy * (1 - k) * u * 1.6);
    ctx.rotate((rot * (1 - k) * Math.PI) / 180);
    ctx.drawImage(im, -px + x0, -py + y0, ms, ms);
    ctx.restore();
  };
  // ромб: scale .3 → 1, потом мягкая пульсация
  const kd = e(seg(t, 0.04, 0.56));
  if (kd > 0) {
    const pulse = t > 0.68 ? 1 - 0.45 * (0.5 - 0.5 * Math.cos(((t - 0.68) / 1.05) * Math.PI)) : 1;
    ctx.save(); ctx.globalAlpha *= kd * pulse;
    const sc = 0.3 + 0.7 * kd, dcx = x0 + 50 * u, dcy = y0 + 80 * u;
    ctx.translate(dcx, dcy); ctx.scale(sc, sc); ctx.translate(-dcx, -dcy);
    ctx.shadowColor = C.sig; ctx.shadowBlur = 40 * s * 0.4;
    ctx.drawImage(MARK.dSig, x0, y0, ms, ms);
    ctx.restore();
  }
  facet(MARK.l, e(seg(t, 0.26, 0.94)), -18, 14, -6, 27, 96);
  facet(MARK.r, e(seg(t, 0.38, 1.06)), 18, 14, 6, 73, 96);
  // имя
  const nameY = cy + ms / 2 + 26 * s;
  const letters = (str, size, ls, y, col, i0) => {
    ctx.save(); ctx.font = font(500, size); ctx.letterSpacing = `${ls}px`;
    const wTot = ctx.measureText(str).width - ls; // без хвостового трекинга
    let x = cx - wTot / 2;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i], wch = ctx.measureText(ch).width;
      const k = e(seg(t, 0.6 + (i0 + i) * 0.038, 0.6 + (i0 + i) * 0.038 + 0.45));
      if (k > 0) text(ctx, ch, x, y + 6 * s * (1 - k), { size, w: 500, color: col, alpha: k });
      x += wch;
    }
    ctx.restore();
  };
  letters('ARMADA', 22 * s, 22 * s * 0.3, nameY + 22 * s * 0.8, C.t1, 0);
  letters('COMMUNITY', 11 * s, 11 * s * 0.62, nameY + 22 * s + 6 * s + 11 * s * 0.8, C.silver, 4);
}

// ── субтитры: по центру, Jost 600, текущее слово — сигналом ──
export function captions(ctx, str, k, y = 1400, o = {}) {
  const size = o.size || 62, maxW = o.maxW || 880, lh = size * 1.16;
  const words = str.split(' ');
  const active = Math.min(words.length - 1, Math.floor(k * words.length));
  ctx.save(); ctx.font = font(600, size); ctx.letterSpacing = '0px';
  const sp = ctx.measureText(' ').width;
  const lines = []; let cur = [], cw = 0;
  words.forEach((wd, i) => { const ww = ctx.measureText(wd).width; if (cur.length && cw + sp + ww > maxW) { lines.push({ cur, cw }); cur = []; cw = 0; } cw += (cur.length ? sp : 0) + ww; cur.push({ wd, ww, i }); });
  lines.push({ cur, cw });
  const y0 = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, li) => {
    let x = W / 2 - ln.cw / 2; const yy = y0 + li * lh;
    ln.cur.forEach(({ wd, ww, i }) => {
      const on = i === active, past = i < active;
      ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 3;
      ctx.fillStyle = on ? (o.activeColor || C.sig) : past ? C.t1 : rgba(C.t1, o.futureAlpha ?? 0.92);
      ctx.fillText(wd, x, yy);
      x += ww + sp;
    });
  });
  ctx.restore();
}

// стрелка вправо (в латинском наборе шрифтов сайта нет «→», рисуем сами)
export function arrow(ctx, x1, y1, x2, y2, o = {}) {
  ctx.save();
  ctx.strokeStyle = o.color || C.t2; ctx.fillStyle = o.color || C.t2; ctx.lineWidth = o.lw || 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1), hs = o.head || 22;
  ctx.beginPath(); ctx.moveTo(x2 + Math.cos(a) * 4, y2 + Math.sin(a) * 4);
  ctx.lineTo(x2 - hs * Math.cos(a - 0.5), y2 - hs * Math.sin(a - 0.5));
  ctx.lineTo(x2 - hs * Math.cos(a + 0.5), y2 - hs * Math.sin(a + 0.5)); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
// счётчик «$4 000» → «$250 000»: пробел-разделитель тысяч
export const money = (v) => '$' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

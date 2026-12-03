// Стиль C «ДОСЬЕ»: расследование блогера на графитовой доске — бумажные карточки, булавки и фиолетовые нити,
// маркер от руки (обводки, стрелки, зачёркивания), выделитель, штампы. Сам ролик — «как Domer считал»,
// поэтому каждая мысль — улика на доске. В финале та же доска становится общей доской сообщества.
import { W, H, C, clamp, lerp, seg, E, siteEase, rng, rgba, text, measure, rich, grain, vignette, captions, logoRow, logoIntro, money } from './common.js';

const PAPER = '#e9eaef', INK = '#22232a', INK2 = '#6d6e78', MARK = '#5b4ce6';
let BGc = null, PAPERTEX = null, STAMPS = {};
function makeBg() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let rg = g.createRadialGradient(540, 520, 80, 540, 900, 1250);
  rg.addColorStop(0, '#2a2b31'); rg.addColorStop(0.5, '#1a1b20'); rg.addColorStop(1, '#0c0d10');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  // фактура доски: мелкие волокна
  const r = rng(21);
  g.globalAlpha = 0.05;
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(r() * W, r() * H, 1 + r() * 6, 1); }
  g.globalAlpha = 1;
  BGc = c;
  // фактура бумаги
  PAPERTEX = document.createElement('canvas'); PAPERTEX.width = PAPERTEX.height = 256;
  const p = PAPERTEX.getContext('2d'), id = p.createImageData(256, 256), r2 = rng(4);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r2() - 0.5) * 40; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  p.putImageData(id, 0, 0);
}
function makeStamp(label, w = 420, h = 120) {
  const c = document.createElement('canvas'); c.width = w + 40; c.height = h + 40;
  const g = c.getContext('2d');
  g.strokeStyle = MARK; g.lineWidth = 9; g.beginPath(); g.roundRect(20, 20, w, h, 18); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.roundRect(34, 34, w - 28, h - 28, 10); g.stroke();
  text(g, label, 20 + w / 2, 20 + h / 2 + 24, { size: 66, w: 600, color: MARK, align: 'center', ls: 5 });
  // «непропечатка» штампа
  g.globalCompositeOperation = 'destination-out';
  const r = rng(label.length * 13);
  for (let i = 0; i < 520; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.beginPath(); g.arc(r() * c.width, r() * c.height, 0.6 + r() * 2.6, 0, 6.283); g.fill(); }
  STAMPS[label] = c;
}

// ── бумага, булавки, нити, маркер ─────────────────────────────
function paper(ctx, x, y, w, h, rot, draw, { color = PAPER, alpha = 1, lift = 0 } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot);
  ctx.save(); ctx.filter = `blur(${12 + lift}px)`; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(-w / 2 + 10 + lift, -h / 2 + 14 + lift, w, h); ctx.restore();
  const gr = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  gr.addColorStop(0, color); gr.addColorStop(1, shade(color, -0.1));
  ctx.fillStyle = gr; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.18;
  ctx.fillStyle = ctx.createPattern(PAPERTEX, 'repeat'); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
  ctx.translate(-w / 2, -h / 2);
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  draw(ctx, w, h);
  ctx.restore();
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(clamp(v * (1 + k), 0, 255)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function pin(ctx, x, y, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.filter = 'blur(4px)'; ctx.beginPath(); ctx.ellipse(x + 8, y + 10, 13, 9, 0, 0, 6.283); ctx.fill(); ctx.filter = 'none';
  const g = ctx.createRadialGradient(x - 5, y - 6, 1, x, y, 16);
  g.addColorStop(0, '#e4dfff'); g.addColorStop(0.35, '#a193ff'); g.addColorStop(1, '#3a2fa0');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 15, 0, 6.283); ctx.fill();
  ctx.restore();
}
function thread(ctx, x1, y1, x2, y2, k = 1, sag = 70) {
  if (k <= 0) return;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag;
  const pt = (u) => [(1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2, (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2];
  ctx.save(); ctx.lineCap = 'round';
  for (const [off, col, lw] of [[6, 'rgba(0,0,0,.45)', 4], [0, '#8d80f6', 3.5]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i <= 40 * k; i++) { const [px, py] = pt(i / 40); i ? ctx.lineTo(px + off, py + off) : ctx.moveTo(px + off, py + off); }
    ctx.stroke();
  }
  ctx.restore();
}
// маркер: ломаная с дрожью, рисуется до доли k
function marker(ctx, pts, k, { w = 7, col = MARK, alpha = 0.92 } = {}) {
  if (k <= 0 || pts.length < 2) return;
  const n = Math.max(2, Math.floor(pts.length * k));
  ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha *= alpha; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
  ctx.stroke(); ctx.restore();
}
function ring(cx, cy, rx, ry, seed = 1, turns = 1.15) {
  const r = rng(seed), ph = r() * 6.28, pts = [];
  for (let i = 0; i <= 90; i++) { const a = ph + (i / 90) * Math.PI * 2 * turns; const j = 1 + 0.04 * Math.sin(i * 0.3 + seed) + (i / 90) * 0.06; pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]); }
  return pts;
}
function line(x1, y1, x2, y2, seed = 1, n = 24) { const r = rng(seed), pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(x1, x2, u) + (r() - 0.5) * 2, lerp(y1, y2, u) + Math.sin(u * 5 + seed) * 3]); } return pts; }
function cross(x, y, s, k, seed) { marker(ctx0, line(x - s, y - s, x + s, y + s, seed, 10), seg(k, 0, 0.5), { w: 5, col: '#5a5b64', alpha: 0.8 }); marker(ctx0, line(x + s, y - s, x - s, y + s, seed + 1, 10), seg(k, 0.5, 1), { w: 5, col: '#5a5b64', alpha: 0.8 }); }
let ctx0 = null;
function highlight(ctx, x, y, w, h, k) {
  if (k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(161,147,255,.75)';
  ctx.beginPath(); ctx.roundRect(x, y, w * k, h, 8); ctx.fill(); ctx.restore();
}
function stamp(ctx, label, x, y, rot, k) {
  if (k <= 0) return;
  const im = STAMPS[label], s = lerp(1.5, 1, E.out(k));
  ctx.save(); ctx.globalAlpha *= clamp(k * 2) * 0.92; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.drawImage(im, -im.width / 2, -im.height / 2); ctx.restore();
}
function silhouette(ctx, cx, cy, s, col) {
  ctx.save(); ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.32, s * 0.2, s * 0.24, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - s * 0.5, cy + s * 0.5); ctx.bezierCurveTo(cx - s * 0.48, cy + s * 0.02, cx - s * 0.2, cy - s * 0.04, cx, cy - s * 0.04); ctx.bezierCurveTo(cx + s * 0.2, cy - s * 0.04, cx + s * 0.48, cy + s * 0.02, cx + s * 0.5, cy + s * 0.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function mitreIcon(ctx, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.5); ctx.lineTo(-s * 0.42, -s * 0.05); ctx.quadraticCurveTo(-s * 0.4, -s * 0.62, 0, -s * 0.92); ctx.quadraticCurveTo(s * 0.4, -s * 0.62, s * 0.42, -s * 0.05); ctx.lineTo(s * 0.42, s * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-s * 0.06, -s * 0.7, s * 0.12, s * 1.2); ctx.fillRect(-s * 0.42, s * 0.28, s * 0.84, s * 0.1);
  ctx.restore();
}
const watermark = (ctx) => logoRow(ctx, 64, 132, 1.9, 0.85);
function finish(ctx, frame, cap, k) { vignette(ctx, 0.45); if (cap) captions(ctx, cap, k, 1430); grain(ctx, frame, 0.06); }
const pop = (t, t0, d = 0.4) => E.out(seg(t, t0, t0 + d));

// ── сцены ──────────────────────────────────────────────────────
function hook(ctx, t, frame) {
  ctx0 = ctx; ctx.drawImage(BGc, 0, 0); watermark(ctx);
  // фото-карточка героя: только силуэт
  const k1 = pop(t, 0.05);
  paper(ctx, 80, 230 + 30 * (1 - k1), 360, 450, -0.07, (g, w, h) => {
    const gr = g.createLinearGradient(0, 30, 0, 360); gr.addColorStop(0, '#30313a'); gr.addColorStop(1, '#1c1d22');
    g.fillStyle = gr; g.fillRect(30, 30, w - 60, 330);
    silhouette(g, w / 2, 250, 260, '#4a4b55');
    text(g, 'DOMER', w / 2, 425, { size: 52, w: 500, color: INK, align: 'center', ls: 6 });
  }, { alpha: k1 });
  // квитанция
  const k2 = pop(t, 0.3);
  const rx = 330, ry = 700, rw = 660, rh = 600, rr = 0.04;
  paper(ctx, rx, ry + 30 * (1 - k2), rw, rh, rr, (g, w, h) => {
    text(g, 'КВИТАНЦИЯ', 50, 80, { f: 'Golos Text', size: 26, w: 600, color: INK2, ls: 6 });
    g.fillStyle = 'rgba(34,35,42,.25)'; for (let x = 50; x < w - 50; x += 16) g.fillRect(x, 108, 8, 3);
    text(g, 'Ставка', 50, 200, { f: 'Golos Text', size: 38, w: 500, color: INK2 });
    text(g, '$4 000', w - 50, 200, { size: 66, w: 500, color: INK, align: 'right' });
    text(g, 'Выплата', 50, 300, { f: 'Golos Text', size: 38, w: 500, color: INK2 });
    const kc = siteEase(seg(t, 0.8, 2.0));
    text(g, money(lerp(4000, 250000, kc)), w - 50, 440, { size: 112, w: 500, color: INK, align: 'right' });
    marker(g, ring(w - 260, 400, 250, 86, 3), seg(t, 2.0, 2.6), { w: 8 });
  }, { alpha: k2 });
  pin(ctx, 260, 248, k1); pin(ctx, 660, 716, k2);
  thread(ctx, 260, 248, 660, 716, seg(t, 0.6, 1.1), 90);
  stamp(ctx, 'НЕ УДАЧА', 330, 1240, -0.16, seg(t, 2.45, 2.7));
  finish(ctx, frame, 'И забрал четверть миллиона.', seg(t, 1.0, 3.4));
}

function contract(ctx, t, frame) {
  ctx0 = ctx; ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const k1 = pop(t, 0);
  paper(ctx, 100, 300 + 30 * (1 - k1), 880, 720, -0.025, (g, w, h) => {
    g.strokeStyle = 'rgba(110,95,240,.18)'; g.lineWidth = 2;
    for (let y = 170; y < h; y += 92) { g.beginPath(); g.moveTo(0, y + 30); g.lineTo(w, y + 30); g.stroke(); }
    g.strokeStyle = 'rgba(110,95,240,.35)'; g.beginPath(); g.moveTo(110, 0); g.lineTo(110, h); g.stroke();
    text(g, 'КОНТРАКТ', 140, 100, { f: 'Golos Text', size: 30, w: 600, color: INK2, ls: 7 });
    text(g, 'Событие случится?', 140, 190, { size: 64, w: 500, color: INK });
    text(g, 'Случилось', 140, 290, { f: 'Golos Text', size: 42, w: 500, color: INK2 });
    text(g, '$1', w - 70, 292, { size: 66, w: 500, color: INK, align: 'right' });
    text(g, 'Не случилось', 140, 382, { f: 'Golos Text', size: 42, w: 500, color: INK2 });
    text(g, '$0', w - 70, 384, { size: 66, w: 500, color: INK2, align: 'right' });
    text(g, 'Цена', 140, 548, { f: 'Golos Text', size: 42, w: 500, color: INK2 });
    text(g, '2¢', 330, 560, { size: 110, w: 500, color: INK });
    marker(g, ring(390, 520, 110, 72, 7), seg(t, 0.9, 1.4), { w: 8 });
    marker(g, line(520, 520, 700, 610, 2, 18), seg(t, 1.35, 1.6), { w: 7 });
    marker(g, line(700, 610, 668, 572, 3, 6), seg(t, 1.55, 1.65), { w: 7 });
    marker(g, line(700, 610, 652, 616, 4, 6), seg(t, 1.6, 1.7), { w: 7 });
  }, { alpha: k1 });
  pin(ctx, 540, 318, k1);
  const k2 = pop(t, 1.6, 0.35);
  if (k2 > 0) paper(ctx, 560, 900 + 40 * (1 - k2), 400, 300, 0.07, (g, w, h) => {
    text(g, 'шанс', 40, 90, { f: 'Golos Text', size: 40, w: 500, color: '#3a2fa0' });
    text(g, '2%', 40, 230, { size: 150, w: 500, color: '#2a2366' });
  }, { color: '#c9c3ff', alpha: k2, lift: 6 * (1 - k2) });
  finish(ctx, frame, 'Стоит два цента — значит, рынок думает, что шанс 2%.', seg(t, 0.2, 2.9));
}

function pope(ctx, t, frame) {
  ctx0 = ctx; ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const kh = pop(t, 0.2);
  ctx.save(); ctx.globalAlpha = kh;
  text(ctx, 'ШАНСЫ НА ПРЕВО', W / 2, 300, { f: 'Golos Text', size: 30, w: 500, color: C.t2, align: 'center', ls: 6 });
  rich(ctx, [['250', C.t1], [' : ', C.t3], ['1', C.sig]], W / 2, 500, { size: 210, w: 500, align: 'center' });
  ctx.restore();
  const k1 = pop(t, 0);
  const cols = 6, rows = 4, hot = 21;
  paper(ctx, 90, 560 + 30 * (1 - k1), 900, 720, 0.018, (g, w, h) => {
    text(g, 'КАРДИНАЛЫ', 50, 72, { f: 'Golos Text', size: 26, w: 600, color: INK2, ls: 6 });
    const r = rng(2);
    for (let i = 0; i < cols * rows; i++) {
      const cx = 110 + (i % cols) * 136, cy = 180 + Math.floor(i / cols) * 132;
      mitreIcon(g, cx, cy, 72, i === hot ? '#6e5ff0' : '#8b8c96');
      if (i !== hot) { ctx0 = g; cross(cx, cy - 8, 40, seg(t, 0.4 + r() * 1.3, 0.75 + r() * 1.3), i * 3 + 1); }
    }
    const cx = 110 + (hot % cols) * 136, cy = 180 + Math.floor(hot / cols) * 132;
    marker(g, ring(cx, cy - 6, 66, 70, 11), seg(t, 1.7, 2.2), { w: 7 });
    text(g, 'Прево', cx, cy + 112, { size: 46, w: 500, color: MARK, align: 'center', alpha: seg(t, 2.0, 2.3) });
  }, { alpha: k1 });
  pin(ctx, 540, 586, k1);
  finish(ctx, frame, 'На кардинала Роберта Прево дают 250 к одному.', seg(t, 0.1, 2.9));
}

function vance(ctx, t, frame) {
  ctx0 = ctx; ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const size = 200;
  [['PENCE', 560, -0.03, 0.0], ['VANCE', 900, 0.025, 0.2]].forEach(([word, y, rot, t0], ri) => {
    const k = pop(t, t0);
    paper(ctx, 110, y + 30 * (1 - k), 860, 250, rot, (g, w, h) => {
      g.save(); g.font = `500 ${size}px Jost`; g.letterSpacing = '14px';
      const wTot = g.measureText(word).width - 14, x0 = w / 2 - wTot / 2;
      const wd2 = g.measureText(word.slice(0, 2)).width - 7;
      g.restore();
      highlight(g, x0 - 14, 52, wd2 + 28, 160, E.inOut(seg(t, 1.0 + ri * 0.35, 1.4 + ri * 0.35)));
      text(g, word, x0, 200, { size, w: 500, color: INK, ls: 14 });
    }, { alpha: k });
    pin(ctx, 160, y + 24, k);
  });
  thread(ctx, 160, 584, 160, 924, seg(t, 0.5, 0.9), 30);
  const kn = seg(t, 1.8, 2.3);
  marker(ctx, line(170, 1200, 470, 1190, 5, 20), kn, { w: 7, col: '#a193ff' });
  text(ctx, 'всего 2 буквы', 180, 1270, { size: 52, w: 500, color: C.sig, alpha: seg(t, 2.0, 2.3) });
  finish(ctx, frame, 'Пенса, всего двумя буквами.', seg(t, 0.2, 2.8));
}

function outro(ctx, t, frame) {
  ctx0 = ctx; ctx.drawImage(BGc, 0, 0);
  ctx.fillStyle = 'rgba(8,9,11,.5)'; ctx.fillRect(0, 0, W, H);
  logoIntro(ctx, t, W / 2, 580, 3.1);
  const ku = pop(t, 1.4, 0.4);
  if (ku > 0) {
    paper(ctx, 270, 1020 + 20 * (1 - ku), 540, 110, -0.02, (g, w, h) => text(g, 'armadacommunity.com', w / 2, 70, { f: 'Golos Text', size: 40, w: 500, color: INK, align: 'center' }), { alpha: ku });
    pin(ctx, 540, 1030, ku);
  }
  finish(ctx, frame, 'Ссылка — в описании.', seg(t, 1.2, 2.8));
}

export async function init() { makeBg(); makeStamp('НЕ УДАЧА'); }
export const SCENES = [
  { id: 'hook', dur: 3.6, key: 3.0, draw: hook },
  { id: 'contract', dur: 3.0, key: 2.6, draw: contract },
  { id: 'pope', dur: 3.0, key: 2.6, draw: pope },
  { id: 'vance', dur: 3.0, key: 2.6, draw: vance },
  { id: 'outro', dur: 3.0, key: 2.6, draw: outro },
];

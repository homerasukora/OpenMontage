// Холсты для текстур: бумага, маркер, штампы, силуэты, надписи «Сигнала».
// Всё рисуется в «дизайн-пикселях» (PPU = 200 на единицу мира) с запасом S = 2 для резкости на наездах.
import { C, HEAD, SANS, rng, lerp, clamp, text, measure, font } from './brand.js';

export const PPU = 200, S = 2;
// VIRUS2027: aged off-white paper, warm black ink, signal-orange grease marker
export const PAPER = '#e6dfd2', INK = '#1d1b19', INK2 = '#6b655d', MARK = '#ff4d00', LAV = '#ffc4a8', NEWS = '#d9d2c4', REDINK = '#e0401a';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return c; }
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(clamp(v * (1 + k), 0, 255));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
let NOISE = null;
function noise() {
  if (NOISE) return NOISE;
  NOISE = canvas(256, 256);
  const p = NOISE.getContext('2d'), id = p.createImageData(256, 256), r = rng(4);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (r() - 0.5) * 46; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  p.putImageData(id, 0, 0);
  return NOISE;
}

// лист бумаги: основа, волокно, лёгкая неравномерность; draw(g, w, h) — содержимое в дизайн-пикселях
export function card(w, h, draw, o = {}) {
  const c = canvas(w * S, h * S), g = c.getContext('2d');
  g.scale(S, S);
  const col = o.color || PAPER;
  const gr = g.createLinearGradient(0, 0, w * 0.4, h);
  gr.addColorStop(0, shade(col, 0.015)); gr.addColorStop(1, shade(col, -0.06));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.2; g.fillStyle = g.createPattern(noise(), 'repeat'); g.fillRect(0, 0, w, h); g.restore();
  // редкие волокна
  const r = rng(o.seed || 3); g.save(); g.globalAlpha = 0.05; g.strokeStyle = '#000'; g.lineWidth = 0.7;
  for (let i = 0; i < (w * h) / 4000; i++) { const x = r() * w, y = r() * h, a = r() * 6.28, l = 4 + r() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.restore();
  draw && draw(g, w, h);
  return c;
}

// лист, который перерисовывается по ходу ролика: draw(g, w, h, st); redraw(st) — с чистой бумаги
export function dcard(w, h, draw, o = {}) {
  const base = card(w, h, null, o), c = canvas(base.width, base.height), g = c.getContext('2d');
  const redraw = (st) => { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(S, 0, 0, S, 0, 0); draw(g, w, h, st || {}); };
  redraw(o.st);
  c.redraw = redraw;
  return c;
}

// ── маркер, выделитель, штампы ──────────────────────────────
export function marker(g, pts, k = 1, { w = 7, col = MARK, alpha = 0.9 } = {}) {
  if (k <= 0 || pts.length < 2) return;
  const n = Math.max(2, Math.floor(pts.length * k));
  g.save(); g.strokeStyle = col; g.globalAlpha *= alpha; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); for (let i = 0; i < n; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]);
  g.stroke(); g.restore();
}
export function ring(cx, cy, rx, ry, seed = 1, turns = 1.12) {
  const r = rng(seed), ph = r() * 6.28, pts = [];
  for (let i = 0; i <= 90; i++) { const a = ph + (i / 90) * Math.PI * 2 * turns; const j = 1 + 0.04 * Math.sin(i * 0.3 + seed) + (i / 90) * 0.07; pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]); }
  return pts;
}
// кольцо маркера, которое гарантированно охватывает прямоугольник текста (cx, cy — центр, hw/hh — полуразмеры);
// fx — доля «запаса» по горизонтали (чем больше, тем площе овал). Если овал не помещается в лист — ошибка, а не обрезанная обводка.
export function ringFit(cx, cy, hw, hh, seed = 1, { fx = 0.72, pad = 10, cw = 1e9, ch = 1e9 } = {}) {
  const k = 1.08, rx = ((hw + pad) / Math.sqrt(fx)) * k, ry = ((hh + pad) / Math.sqrt(1 - fx)) * k;
  const m = 1.12;   // ring() рисует с небольшим «раскручиванием» до +11%
  if (cx - rx * m < 4 || cx + rx * m > cw - 4 || cy - ry * m < 4 || cy + ry * m > ch - 4) throw new Error(`ringFit: овал не помещается (${cx},${cy},${rx | 0}x${ry | 0})`);
  return ring(cx, cy, rx, ry, seed);
}
// обводка текста: измеряет строку и строит кольцо вокруг (Jost-цифры/прописные: высота ≈ 0.74 кегля)
export function ringText(g, s, x, base, o, seed, { align = 'left', fx = 0.72, cw, ch, top = 0.76 } = {}) {
  const tw = measure(g, s, o), x0 = align === 'right' ? x - tw : align === 'center' ? x - tw / 2 : x;
  const hh = (top * o.size) / 2, cy = base - hh + 0.02 * o.size;
  return ringFit(x0 + tw / 2, cy, tw / 2, hh, seed, { fx, cw, ch });
}
export function underText(g, s, x, base, o, seed, { align = 'left', dy = 22 } = {}) {
  const tw = measure(g, s, o), x0 = align === 'right' ? x - tw : align === 'center' ? x - tw / 2 : x;
  return line(x0 - 6, base + dy, x0 + tw + 6, base + dy + 3, seed, 30);
}
export function line(x1, y1, x2, y2, seed = 1, n = 24) {
  const r = rng(seed), pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(x1, x2, u) + (r() - 0.5) * 2, lerp(y1, y2, u) + Math.sin(u * 5 + seed) * 2.5]); }
  return pts;
}
export function cross(g, x, y, s, seed, col = '#55565f') {
  marker(g, line(x - s, y - s, x + s, y + s, seed, 10), 1, { w: 6, col, alpha: 0.85 });
  marker(g, line(x + s, y - s, x - s, y + s, seed + 1, 10), 1, { w: 6, col, alpha: 0.85 });
}
export function highlight(g, x, y, w, h) {
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,106,38,.62)';
  g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill(); g.restore();
}
// чёрная плашка «засекречено» поверх строки
export function redact(g, x, y, w, h, seed = 5) {
  const r = rng(seed); g.save(); g.fillStyle = '#16171b';
  g.beginPath(); g.moveTo(x, y + r() * 3);
  for (let i = 0; i <= 10; i++) g.lineTo(x + (w * i) / 10, y + (r() - 0.5) * 3);
  for (let i = 10; i >= 0; i--) g.lineTo(x + (w * i) / 10, y + h + (r() - 0.5) * 3);
  g.closePath(); g.fill(); g.restore();
}
// штамп: двойная рамка, «непропечатка»
export function stamp(label, { col = MARK, size = 66, padX = 40, h = 120 } = {}) {
  const tmp = canvas(10, 10).getContext('2d');
  const tw = measure(tmp, label, { size, w: 400, ls: 5 });
  const w = tw + padX * 2;
  const c = canvas((w + 40) * S, (h + 40) * S), g = c.getContext('2d'); g.scale(S, S);
  g.strokeStyle = col; g.lineWidth = 9; g.beginPath(); g.roundRect(20, 20, w, h, 18); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.roundRect(34, 34, w - 28, h - 28, 10); g.stroke();
  text(g, label, 20 + w / 2, 20 + h / 2 + size * 0.36, { size, w: 400, color: col, align: 'center', ls: 5 });
  g.globalCompositeOperation = 'destination-out';
  const r = rng(label.length * 13 + 1);
  for (let i = 0; i < (w * h) / 90; i++) { g.globalAlpha = 0.25 + r() * 0.75; g.beginPath(); g.arc(r() * (w + 40), r() * (h + 40), 0.6 + r() * 2.4, 0, 6.283); g.fill(); }
  return c;
}

// ── рисунки ─────────────────────────────────────────────────
export function silhouette(g, cx, cy, s, col) {
  g.save(); g.fillStyle = col;
  g.beginPath(); g.ellipse(cx, cy - s * 0.32, s * 0.19, s * 0.235, 0, 0, 6.283); g.fill();
  g.beginPath(); g.moveTo(cx - s * 0.52, cy + s * 0.56);
  g.bezierCurveTo(cx - s * 0.5, cy + s * 0.04, cx - s * 0.22, cy - s * 0.03, cx, cy - s * 0.03);
  g.bezierCurveTo(cx + s * 0.22, cy - s * 0.03, cx + s * 0.5, cy + s * 0.04, cx + s * 0.52, cy + s * 0.56);
  g.closePath(); g.fill(); g.restore();
}
export function mitre(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.fillStyle = col;
  g.beginPath(); g.moveTo(-s * 0.42, s * 0.5); g.lineTo(-s * 0.42, -s * 0.05); g.quadraticCurveTo(-s * 0.4, -s * 0.62, 0, -s * 0.92);
  g.quadraticCurveTo(s * 0.4, -s * 0.62, s * 0.42, -s * 0.05); g.lineTo(s * 0.42, s * 0.5); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-s * 0.06, -s * 0.7, s * 0.12, s * 1.2); g.fillRect(-s * 0.42, s * 0.28, s * 0.84, s * 0.1);
  g.restore();
}
export function cardinal(g, x, y, s, col, cap) {
  g.save(); g.fillStyle = col;
  g.beginPath(); g.ellipse(x, y - s * 0.2, s * 0.17, s * 0.205, 0, 0, 6.283); g.fill();
  g.beginPath(); g.moveTo(x - s * 0.43, y + s * 0.46);
  g.bezierCurveTo(x - s * 0.41, y + s * 0.08, x - s * 0.2, y + s * 0.04, x, y + s * 0.04);
  g.bezierCurveTo(x + s * 0.2, y + s * 0.04, x + s * 0.41, y + s * 0.08, x + s * 0.43, y + s * 0.46); g.closePath(); g.fill();
  g.fillStyle = cap; g.beginPath(); g.ellipse(x, y - s * 0.33, s * 0.135, s * 0.085, 0, Math.PI, 0); g.closePath(); g.fill();
  g.restore();
}
export function spade(g, cx, cy, s, col = INK) {
  g.save(); g.fillStyle = col; g.beginPath();
  g.moveTo(cx, cy - s * 0.5);
  g.bezierCurveTo(cx + s * 0.12, cy - s * 0.3, cx + s * 0.52, cy - s * 0.12, cx + s * 0.46, cy + s * 0.13);
  g.bezierCurveTo(cx + s * 0.4, cy + s * 0.34, cx + s * 0.12, cy + s * 0.34, cx + s * 0.04, cy + s * 0.18);
  g.quadraticCurveTo(cx + s * 0.06, cy + s * 0.4, cx + s * 0.16, cy + s * 0.5);
  g.lineTo(cx - s * 0.16, cy + s * 0.5);
  g.quadraticCurveTo(cx - s * 0.06, cy + s * 0.4, cx - s * 0.04, cy + s * 0.18);
  g.bezierCurveTo(cx - s * 0.12, cy + s * 0.34, cx - s * 0.4, cy + s * 0.34, cx - s * 0.46, cy + s * 0.13);
  g.bezierCurveTo(cx - s * 0.52, cy - s * 0.12, cx - s * 0.12, cy - s * 0.3, cx, cy - s * 0.5);
  g.fill(); g.restore();
}
// «строки текста» для карточек-декораций (без содержания)
export function ghostLines(g, x, y, w, n, seed = 1, { lh = 30, col = 'rgba(34,35,42,.22)', hh = 9 } = {}) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const lw = w * (i === n - 1 ? 0.35 + r() * 0.3 : 0.72 + r() * 0.28); g.fillStyle = col; g.beginPath(); g.roundRect(x, y + i * lh, lw, hh, hh / 2); g.fill(); }
}
// знак «≈» (в шрифтах сайта его нет): две волны
export function approx(g, x, y, s, col) {
  g.save(); g.strokeStyle = col; g.lineWidth = s * 0.075; g.lineCap = 'round';
  for (const dy of [-s * 0.13, s * 0.13]) {
    g.beginPath(); g.moveTo(x, y + dy);
    g.bezierCurveTo(x + s * 0.18, y + dy - s * 0.12, x + s * 0.3, y + dy + s * 0.12, x + s * 0.5, y + dy);
    g.stroke();
  }
  g.restore();
}
// стрелка (в шрифтах сайта нет «→»)
export function arrow(g, x1, y1, x2, y2, { col = INK, lw = 5, head = 18 } = {}) {
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  g.beginPath(); g.moveTo(x2 + Math.cos(a) * 3, y2 + Math.sin(a) * 3);
  g.lineTo(x2 - head * Math.cos(a - 0.5), y2 - head * Math.sin(a - 0.5));
  g.lineTo(x2 - head * Math.cos(a + 0.5), y2 - head * Math.sin(a + 0.5)); g.closePath(); g.fill();
  g.restore();
}

// ── «Сигнал»: надпись на прозрачном холсте (для плоскостей в 3D) ──
// parts: [[текст, цвет], ...]; возвращает { canvas, w, h, base } в px холста
export function label(parts, { size = 160, w = 400, f = HEAD, ls = 0, pad = 0.35 } = {}) {
  const tmp = canvas(10, 10).getContext('2d');
  const ws = parts.map(([s]) => measure(tmp, s, { size, w, f, ls }));
  const tw = ws.reduce((a, b) => a + b, 0), padPx = size * pad;
  const cw = tw + padPx * 2, ch = size * 1.3 + padPx * 2;
  const c = canvas(cw, ch), g = c.getContext('2d');
  let x = padPx; const base = padPx + size * 0.98;
  parts.forEach(([s, col], i) => { text(g, s, x, base, { size, w, f, color: col, ls }); x += ws[i]; });
  return { canvas: c, w: cw, h: ch, base, pad: padPx, tw, size };
}
// мягкое пятно (ореол точки, контактная тень)
export function blob(size = 128, { inner = 0, col = '255,255,255' } = {}) {
  const c = canvas(size, size), g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, size * inner * 0.5, size / 2, size / 2, size / 2);
  gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.35, `rgba(${col},.35)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}
// размытый прямоугольник — мягкая тень бумаги
export function softRect(pad = 0.18) {
  const n = 256, c = canvas(n, n), g = c.getContext('2d');
  g.filter = `blur(${n * pad * 0.42}px)`; g.fillStyle = '#000';
  g.fillRect(n * pad, n * pad, n * (1 - 2 * pad), n * (1 - 2 * pad));
  return c;
}
// сетка сайта (тонкие линии --line)
export function grid(n = 1024, step = 128, a = 0.07) {
  const c = canvas(n, n), g = c.getContext('2d');
  g.strokeStyle = `rgba(242,242,244,${a})`; g.lineWidth = 2;
  for (let x = 0; x <= n; x += step) { g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + 1, n); g.stroke(); }
  for (let y = 0; y <= n; y += step) { g.beginPath(); g.moveTo(0, y + 1); g.lineTo(n, y + 1); g.stroke(); }
  return c;
}
// фактура доски: тёмный графитовый войлок с мелкими волокнами и следами булавок
export function boardTex(n = 2048) {
  const c = canvas(n, n), g = c.getContext('2d');
  g.fillStyle = '#1a1918'; g.fillRect(0, 0, n, n);
  const id = g.getImageData(0, 0, n, n), d = id.data, r = rng(11);
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 16; d[i] += v; d[i + 1] += v; d[i + 2] += v + 1; }
  g.putImageData(id, 0, 0);
  g.globalAlpha = 0.07;
  for (let i = 0; i < 26000; i++) { g.strokeStyle = r() < 0.5 ? '#ffffff' : '#000000'; g.lineWidth = 0.6 + r(); const x = r() * n, y = r() * n, a = r() * 6.28, l = 3 + r() * 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 0.35; g.fillStyle = '#0a0a0c';
  for (let i = 0; i < 240; i++) { g.beginPath(); g.arc(r() * n, r() * n, 1.2 + r() * 1.6, 0, 6.283); g.fill(); }
  g.globalAlpha = 1;
  return c;
}

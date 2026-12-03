// Одна большая доска улик на весь ролик. Камера ездит по ней от кластера к кластеру.
// Здесь — раскладка: что где висит, чем приколото и чем связано. Только факты из ТЗ; декоративные листы — без содержания.
import * as Wd from './world.js';
import { THREE } from './world.js';
import { C, rng, text, rich, measure, lerp } from './brand.js';
import * as T from './tex.js';
const { PAPER, INK, INK2, MARK, LAV, NEWS } = T;

export const cards = [], pins = {}, threads = [];
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const G = (f = 'Golos Text') => f;
function add(id, cv, o) { const c = Wd.card(cv, o); c.id = id; cards.push(c); return c; }
function pinOn(id, c, px, py, seed = 1) { const p = c.at(px, py, 0.012); Wd.pin(p, { seed }); pins[id] = p; return p; }
// Нить не должна ложиться на текст листов. Для каждой пары листов перебираем точки крепления (углы и середины краёв),
// моделируем провисание и берём самую короткую трассу, которая не проходит над листами с содержанием.
// Пустые декоративные листы (f*) можно пересекать. Если трассы нет — нить не натягиваем (и пишем об этом).
const ANCH = [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]];   // доли листа; булавка — в 20 px от края
export const threadLog = [];
// зона текста листа: всё, кроме полей (верхнее поле 0.2 — там булавки, боковые и нижнее 0.07)
function inCard(c, p) {
  const q = c.grp.worldToLocal(p.clone());
  return Math.abs(q.x) < c.w / 2 - 0.07 && q.y > -c.h / 2 + 0.07 && q.y < c.h / 2 - 0.2;
}
function sagPts(p1, p2, sag, n = 48) {
  const out = []; for (let i = 0; i <= n; i++) { const u = i / n; out.push(V(p1.x + (p2.x - p1.x) * u, p1.y + (p2.y - p1.y) * u - sag * 4 * u * (1 - u), 0)); } return out;
}
const used = {};
const anc = (c, u, v) => { const W = c.w * 200, H = c.h * 200; return u === 0.5 && v === 0 && pins[c.id] ? pins[c.id] : c.at(lerp(20, W - 20, u), lerp(18, H - 20, v), 0.012); };
function link(a, b, sag = 0.25) {
  const cid = (x) => (x === 'receipt2' ? 'receipt' : x), ca = cards.find((c) => c.id === cid(a)), cb = cards.find((c) => c.id === cid(b));
  const solid = cards.filter((c) => !/^f\d/.test(c.id));
  let best = null, blk = null;
  // на листах с содержанием булавка — только у верхнего края (там поля без текста); на пустых листах — где угодно
  const AN = (c) => (/^f\d/.test(c.id) ? ANCH : ANCH.filter(([, v]) => v === 0));
  for (const [ua, va] of AN(ca)) for (const [ub, vb] of AN(cb)) {
    const p1 = anc(ca, ua, va), p2 = anc(cb, ub, vb);
    const L = p1.distanceTo(p2), pts = sagPts(p1, p2, sag);
    let ok = true;
    for (let i = 0; i < pts.length && ok; i++) {
      const p = pts[i];
      for (const c of solid) {
        const d2 = (q) => Math.hypot(p.x - q.x, p.y - q.y);
        if ((c === ca && d2(p1) < 0.13) || (c === cb && d2(p2) < 0.13)) continue;
        if (inCard(c, p)) { ok = false; if (!blk || L < blk.L) blk = { L, id: c.id }; break; }
      }
    }
    if (ok && (!best || L < best.L)) best = { L, ua, va, ub, vb };
  }
  if (!best) { threadLog.push(`нет трассы ${a}–${b} (мешает ${blk && blk.id})`); return null; }
  const end = (c, u, v, seed) => {
    const k = `${c.id}:${u}:${v}`, p = anc(c, u, v);
    if (!used[k]) { used[k] = 1; if (!(u === 0.5 && v === 0)) Wd.pin(p, { seed }); }
    return p;
  };
  const p1 = end(ca, best.ua, best.va, a.length * 7 + 3), p2 = end(cb, best.ub, best.vb, b.length * 5 + 11);
  const t = Wd.thread(V(p1.x, p1.y, p1.z + 0.1), V(p2.x, p2.y, p2.z + 0.1), { sag });
  t.userData.ends = [a, b]; threads.push(t); return t;
}

// ── листы-улики ───────────────────────────────────────────
function polaroid() {
  return T.card(380, 470, (g, w) => {
    const x0 = 24, y0 = 24, pw = w - 48, ph = 334;
    const gr = g.createLinearGradient(0, y0, 0, y0 + ph); gr.addColorStop(0, '#3a3b45'); gr.addColorStop(1, '#121317');
    g.fillStyle = gr; g.fillRect(x0, y0, pw, ph);
    g.save(); g.beginPath(); g.rect(x0, y0, pw, ph); g.clip();
    const rg = g.createRadialGradient(w * 0.66, y0 + ph * 0.3, 8, w * 0.66, y0 + ph * 0.3, 230);
    rg.addColorStop(0, 'rgba(161,147,255,.45)'); rg.addColorStop(1, 'rgba(161,147,255,0)');
    g.fillStyle = rg; g.fillRect(x0, y0, pw, ph);
    g.filter = 'blur(5px)'; T.silhouette(g, w / 2 + 7, y0 + ph * 0.61, 280, 'rgba(176,165,255,.95)'); g.filter = 'none';
    T.silhouette(g, w / 2, y0 + ph * 0.625, 280, '#0e0f12');
    g.restore();
    text(g, 'DOMER', w / 2, 430, { size: 48, w: 500, color: INK, align: 'center', ls: 10 });
  }, { color: '#f2f2f5', seed: 7 });
}
function ace() {
  return T.card(250, 350, (g, w, h) => {
    g.strokeStyle = 'rgba(34,35,42,.18)'; g.lineWidth = 2; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 14); g.stroke();
    const corner = () => { text(g, 'A', 30, 70, { size: 50, w: 600, color: INK }); T.spade(g, 44, 98, 30); };
    corner(); g.save(); g.translate(w, h); g.rotate(Math.PI); corner(); g.restore();
    T.spade(g, w / 2, h / 2 + 4, 120);
  }, { color: '#f5f5f8', seed: 9 });
}
function pokerNote() {
  return T.dcard(600, 232, (g, w, h, st) => {
    g.translate(0, 16);
    text(g, 'Бывший профессиональный', 40, 66, { f: G(), size: 32, w: 500, color: INK2 });
    const o = { size: 80, w: 500, ls: 6 };
    text(g, 'ПОКЕРИСТ', 40, 160, { ...o, color: INK });
    T.marker(g, T.underText(g, 'ПОКЕРИСТ', 40, 160, o, 5, { dy: 20 }), st.k ?? 1, { w: 7 });
  }, { seed: 11 });
}
function sticky2007() {
  return T.card(330, 300, (g) => {
    g.translate(0, 14);
    text(g, 'торгует прогнозами', 30, 62, { f: G(), size: 25, w: 500, color: '#3a2fa0' });
    text(g, 'с 2007', 26, 200, { size: 96, w: 500, color: '#241d63' });
  }, { color: LAV, seed: 13 });
}
function stickyNo1() {
  return T.card(370, 300, (g) => {
    g.translate(0, 16);
    text(g, '№', 30, 132, { f: G(), size: 104, w: 500, color: '#241d63' });
    text(g, '1', 30 + measure(g, '№ ', { f: G(), size: 104 }), 132, { size: 112, w: 500, color: '#241d63' });
    text(g, 'по объёму ставок', 32, 196, { f: G(), size: 28, w: 500, color: '#3a2fa0' });
    text(g, 'на Polymarket', 32, 236, { f: G(), size: 28, w: 500, color: '#3a2fa0' });
  }, { color: LAV, seed: 15 });
}
function cbs() {
  return T.card(560, 450, (g, w) => {
    text(g, 'ИНТЕРВЬЮ CBS', 36, 58, { f: G(), size: 22, w: 600, color: INK2, ls: 5 });
    g.fillStyle = INK; g.fillRect(36, 74, w - 72, 3); g.fillRect(36, 81, w - 72, 1);
    text(g, 'через площадку', 36, 128, { f: G(), size: 26, w: 500, color: INK2 });
    text(g, '$400 млн+', 32, 222, { size: 96, w: 500, color: INK });
    g.fillStyle = 'rgba(34,35,42,.3)'; g.fillRect(36, 250, w - 72, 1.5);
    text(g, 'почти $3 млн', 32, 318, { size: 58, w: 500, color: INK });
    text(g, 'за прошлый год', 36, 356, { f: G(), size: 26, w: 500, color: INK2 });
  }, { color: NEWS, seed: 17 });
}
function receipt() {
  return T.dcard(680, 720, (g, w, h, st) => {
    text(g, 'КВИТАНЦИЯ', 50, 76, { f: G(), size: 24, w: 600, color: INK2, ls: 7 });
    const dash = (y) => { g.fillStyle = 'rgba(34,35,42,.28)'; for (let x = 50; x < w - 50; x += 16) g.fillRect(x, y, 8, 3); };
    dash(100);
    text(g, 'Выплата', 50, 146, { f: G(), size: 30, w: 500, color: INK2 });
    const o = { size: 100, w: 500 };
    text(g, '$250 000', w / 2, 300, { ...o, color: INK, align: 'center' });
    T.marker(g, T.ringText(g, '$250 000', w / 2, 300, o, 3, { align: 'center', fx: 0.8, top: 0.86, cw: w, ch: h }), st.k ?? 1, { w: 8 });
    dash(392);
    text(g, 'Ставка', 50, 452, { f: G(), size: 34, w: 500, color: INK2 });
    text(g, '$4 000', w - 50, 456, { size: 62, w: 500, color: INK, align: 'right' });
    dash(548);
    g.fillStyle = 'rgba(34,35,42,.5)';
    const r = rng(5); let x = w - 210; while (x < w - 50) { const bw = 2 + r() * 5; g.fillRect(x, 628, bw, 44); x += bw + 2 + r() * 4; }
  }, { seed: 19 });
}
function contract() {
  return T.card(880, 640, (g, w, h) => {
    g.strokeStyle = 'rgba(110,95,240,.16)'; g.lineWidth = 2;
    for (let y = 160; y < h; y += 92) { g.beginPath(); g.moveTo(0, y + 30); g.lineTo(w, y + 30); g.stroke(); }
    g.strokeStyle = 'rgba(110,95,240,.32)'; g.beginPath(); g.moveTo(110, 0); g.lineTo(110, h); g.stroke();
    text(g, 'КОНТРАКТ', 140, 92, { f: G(), size: 28, w: 600, color: INK2, ls: 7 });
    text(g, 'Событие случится?', 140, 180, { size: 62, w: 500, color: INK });
    text(g, 'Случилось', 140, 282, { f: G(), size: 40, w: 500, color: INK2 });
    text(g, '$1', w - 70, 284, { size: 64, w: 500, color: INK, align: 'right' });
    text(g, 'Не случилось', 140, 374, { f: G(), size: 40, w: 500, color: INK2 });
    text(g, '$0', w - 70, 376, { size: 64, w: 500, color: INK2, align: 'right' });
    text(g, 'Цена', 140, 540, { f: G(), size: 40, w: 500, color: INK2 });
    text(g, '2¢', 320, 552, { size: 108, w: 500, color: INK });
    T.marker(g, T.ringText(g, '2¢', 320, 552, { size: 108, w: 500 }, 7, { fx: 0.55, top: 0.86, cw: w, ch: h }), 1, { w: 8 });
  }, { seed: 21 });
}
function cardinals() {
  return T.dcard(960, 640, (g, w, h, st) => {
    text(g, 'КАРДИНАЛЫ · 2025', 50, 70, { f: G(), size: 26, w: 600, color: INK2, ls: 6 });
    text(g, 'Прево — 250 : 1', w - 50, 72, { size: 36, w: 500, color: MARK, align: 'right' });
    g.fillStyle = 'rgba(34,35,42,.25)'; g.fillRect(50, 94, w - 100, 2);
    const cols = 7, rows = 3, hot = cols + 4, r = rng(2), nx = st.n ?? 99, kr = st.k ?? 1;
    const order = CROSS_ORDER;
    for (let i = 0; i < cols * rows; i++) {
      const cx = 122 + (i % cols) * 120, cy = 196 + Math.floor(i / cols) * 148, sz = 38 + r() * 6;
      const on = i === hot && kr > 0;
      T.cardinal(g, cx, cy, 92, on ? '#6e5ff0' : '#8b8c96', on ? '#3a2fa0' : '#5d5e68');
      if (i !== hot && order.indexOf(i) < nx) T.cross(g, cx, cy, sz, i * 3 + 1);
    }
    const cx = 122 + (hot % cols) * 120, cy = 196 + Math.floor(hot / cols) * 148;
    T.marker(g, T.ring(cx, cy - 2, 62, 66, 11), kr, { w: 7 });
    if (kr > 0.6) text(g, 'Прево', cx, cy + 92, { size: 34, w: 500, color: MARK, align: 'center' });
  }, { seed: 23 });
}
const CROSS_ORDER = (() => { const a = [...Array(21).keys()].filter((i) => i !== 11), r = rng(77); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
function strip(word) {
  return T.card(880, 250, (g, w) => {
    const size = 190, ls = 16;
    g.save(); g.font = `500 ${size}px Jost`; g.letterSpacing = `${ls}px`;
    const tw = g.measureText(word).width - ls, x0 = w / 2 - tw / 2, w2 = g.measureText(word.slice(0, 2)).width - ls / 2;
    g.restore();
    T.highlight(g, x0 - 14, 50, w2 + 26, 156);
    text(g, word, x0, 196, { size, w: 500, color: INK, ls });
  }, { seed: word.length * 7 });
}
function sticky2pct() {
  return T.card(300, 300, (g) => {
    g.translate(0, 14);
    text(g, 'рынок давал', 30, 64, { f: G(), size: 27, w: 500, color: '#3a2fa0' });
    text(g, '2%', 26, 228, { size: 150, w: 500, color: '#241d63' });
  }, { color: LAV, seed: 29 });
}
function note(lines, w = 420, h = 260, o = {}) {
  return T.card(w, h, (g) => {
    let y = 70;
    for (const [s, sz, f, col] of lines) { text(g, s, 34, y, { f: f || 'Jost', size: sz, w: 500, color: col || INK }); y += sz * 1.25; }
  }, o);
}
function lifeHours() {
  return T.card(440, 270, (g) => {
    T.approx(g, 34, 106, 70, INK);
    text(g, '100 ч', 84, 128, { size: 96, w: 500, color: INK });
    text(g, 'в неделю на Polymarket', 36, 186, { f: G(), size: 27, w: 500, color: INK2 });
    text(g, 'данные за 2024', 36, 228, { f: G(), size: 22, w: 500, color: INK2 });
  }, { seed: 31 });
}
function lifeMarkets() {
  return T.card(440, 250, (g) => {
    T.approx(g, 34, 100, 64, INK);
    text(g, '128 000', 80, 122, { size: 86, w: 500, color: INK });
    text(g, 'рынков под наблюдением', 36, 180, { f: G(), size: 27, w: 500, color: INK2 });
  }, { seed: 33 });
}
function lifeSleep() {
  return T.card(300, 300, (g) => {
    g.translate(0, 14);
    text(g, 'сон', 30, 66, { f: G(), size: 28, w: 500, color: '#3a2fa0' });
    text(g, '4–5 ч', 26, 206, { size: 104, w: 500, color: '#241d63' });
  }, { color: LAV, seed: 35 });
}
function loss(amount, bet, approxSign) {
  return T.card(640, 520, (g, w) => {
    text(g, 'КВИТАНЦИЯ', 40, 64, { f: G(), size: 22, w: 600, color: INK2, ls: 6 });
    g.fillStyle = 'rgba(34,35,42,.28)'; for (let x = 40; x < w - 40; x += 16) g.fillRect(x, 86, 8, 3);
    text(g, 'Ставка', 40, 136, { f: G(), size: 26, w: 500, color: INK2 });
    bet.forEach((ln, i) => text(g, ln, 40, 180 + i * 38, { f: G(), size: 31, w: 500, color: INK }));
    let x = 36;
    if (approxSign) { T.approx(g, 40, 440, 62, C.loss); x = 94; }
    text(g, amount, x, 468, { size: 92, w: 500, color: C.loss });
  }, { seed: amount.length * 5 });
}
function rules() {
  return T.dcard(640, 600, (g, w, h, st) => {
    const n = st.n ?? 4;
    text(g, '4 ПРАВИЛА', 50, 76, { f: G(), size: 26, w: 600, color: INK2, ls: 6 });
    const L = ['Оцени шансы сам', 'Ищи первоисточники', 'Заходи рано', 'Не больше, чем готов потерять'];
    L.forEach((s, i) => {
      const k = Math.max(0, Math.min(1, n - i));
      if (k <= 0) return;
      const y = 170 + i * 110;
      g.save(); g.globalAlpha = Math.min(1, k * 3);
      text(g, String(i + 1), 52, y, { size: 56, w: 500, color: MARK });
      text(g, s, 112, y - 6, { f: G(), size: 34, w: i === 3 ? 600 : 500, color: INK });
      g.restore();
      T.marker(g, T.line(46, y + 26, 96, y + 26, i + 2, 8), Math.max(0, (k - 0.25) / 0.75), { w: 6 });
    });
  }, { seed: 37 });
}
function docCard() {
  return T.dcard(420, 520, (g, w, h, st) => {
    text(g, 'ДОКУМЕНТ', 36, 64, { f: G(), size: 22, w: 600, color: INK2, ls: 6 });
    T.ghostLines(g, 36, 104, w - 72, 4, 41, { lh: 34 });
    if ((st.k ?? 1) > 0) T.highlight(g, 30, 236, (w - 110) * (st.k ?? 1), 30);
    T.ghostLines(g, 36, 244, w - 110, 1, 43, { lh: 34, col: 'rgba(34,35,42,.45)' });
    T.ghostLines(g, 36, 304, w - 72, 5, 45, { lh: 34 });
  }, { seed: 39 });
}
function calCard() {
  return T.dcard(400, 400, (g, w, h, st) => {
    text(g, 'УСЛОВИЯ КОНТРАКТА', 34, 60, { f: G(), size: 20, w: 600, color: INK2, ls: 4 });
    for (let i = 0; i < 35; i++) {
      const x = 40 + (i % 7) * 46, y = 104 + Math.floor(i / 7) * 52;
      g.fillStyle = i === 23 ? 'rgba(110,95,240,.85)' : 'rgba(34,35,42,.16)'; g.beginPath(); g.roundRect(x, y, 34, 34, 6); g.fill();
    }
    T.marker(g, T.ring(40 + 2 * 46 + 17, 104 + 3 * 52 + 17, 34, 32, 47), st.k ?? 1, { w: 6 });
  }, { seed: 49 });
}
function whatIf() {
  return T.card(300, 260, (g) => {
    text(g, 'а если…?', 30, 150, { size: 66, w: 500, color: '#241d63' });
  }, { color: LAV, seed: 51 });
}
function filler(seed) {
  const r = rng(seed), kind = Math.floor(r() * 4);
  const w = 300 + Math.floor(r() * 260), h = 220 + Math.floor(r() * 260);
  return T.card(w, h, (g) => {
    g.fillStyle = 'rgba(34,35,42,.08)';
    if (kind === 0) g.fillRect(30, 46, w * 0.38, 8);
    else if (kind === 1) { g.fillRect(30, h - 44, w - 60, 2); }
  }, { color: kind === 3 ? LAV : PAPER, seed });
}

export const stamps = {};
// состояние «живых» листов (кольца маркера, кресты, пункты) — перерисовка только при изменении
const last = {};
export function setCard(id, st) {
  const c = cards.find((x) => x.id === id), key = JSON.stringify(st);
  if (!c || !c.cv.redraw || last[id] === key) return;
  last[id] = key; c.cv.redraw(st); c.map.needsUpdate = true;
}
export function build() {
  // центр: Domer
  const P = add('polaroid', polaroid(), { x: -0.35, y: 0.45, rot: -0.045, curl: 0.05, seed: 2 });
  pinOn('polaroid', P, 190, 14, 1);
  const A1 = add('ace', ace(), { x: 1.52, y: 1.02, rot: 0.14, curl: 0.05, seed: 3, side: -1 });
  pinOn('ace', A1, 125, 22, 2);
  const N = add('poker', pokerNote(), { x: 0.62, y: -1.42, rot: 0.02, curl: 0.04, seed: 4 });
  pinOn('poker', N, 300, 20, 3);
  const S7 = add('y2007', sticky2007(), { x: -2.62, y: 1.32, rot: -0.07, curl: 0.09, seed: 5 });
  pinOn('y2007', S7, 165, 18, 4);
  const S1 = add('no1', stickyNo1(), { x: -2.78, y: -0.78, rot: 0.05, curl: 0.09, seed: 6, side: -1 });
  pinOn('no1', S1, 185, 18, 5);
  const CB = add('cbs', cbs(), { x: 3.62, y: -0.36, rot: 0.035, curl: 0.06, seed: 7 });
  pinOn('cbs', CB, 470, 18, 6);
  // хук и Вэнс: квитанция
  const R = add('receipt', receipt(), { x: 9.05, y: 0.62, rot: 0.03, curl: 0.06, seed: 8 });
  pinOn('receipt', R, 340, 18, 7);
  stamps.luck = Wd.overlay(R, T.stamp('НЕ УДАЧА'), { x: 262, y: 628, rot: -0.1 });
  // механика: контракт
  const K = add('contract', contract(), { x: -8.7, y: 3.25, rot: -0.03, curl: 0.05, seed: 9 });
  pinOn('contract', K, 440, 18, 8);
  // папа
  const CD = add('cardinals', cardinals(), { x: -8.3, y: -4.3, rot: 0.015, curl: 0.04, seed: 10 });
  pinOn('cardinals', CD, 480, 18, 9);
  stamps.pope = Wd.overlay(CD, T.stamp('+$100 000', { size: 70 }), { x: 690, y: 548, rot: -0.08 });
  // Вэнс
  const PE = add('pence', strip('PENCE'), { x: 8.4, y: -4.35, rot: -0.02, curl: 0.03, seed: 11 });
  pinOn('pence', PE, 60, 125, 10);
  const VA = add('vance', strip('VANCE'), { x: 8.62, y: -5.85, rot: 0.018, curl: 0.03, seed: 12 });
  pinOn('vance', VA, 60, 125, 11);
  const S2 = add('pct', sticky2pct(), { x: 11.75, y: -4.55, rot: 0.08, curl: 0.09, seed: 13 });
  pinOn('pct', S2, 150, 18, 12);
  // как живёт
  const L1 = add('hours', lifeHours(), { x: -0.9, y: -5.0, rot: -0.03, seed: 14 });
  pinOn('hours', L1, 220, 18, 13);
  const L2 = add('markets', lifeMarkets(), { x: 1.75, y: -5.35, rot: 0.025, seed: 15 });
  pinOn('markets', L2, 220, 18, 14);
  const L3 = add('sleep', lifeSleep(), { x: 0.35, y: -7.1, rot: 0.06, curl: 0.09, seed: 16 });
  pinOn('sleep', L3, 150, 18, 15);
  // проигрыши
  const X1 = add('loss1', loss('−$120 000', ['«Регуляторы США не одобрят', 'биржевые фонды на эфириум»'], false), { x: 14.25, y: -1.55, rot: -0.035, seed: 17 });
  pinOn('loss1', X1, 320, 18, 16);
  stamps.l1 = Wd.overlay(X1, T.stamp('ОДОБРИЛИ', { size: 46, h: 88, padX: 28, col: '#4a4b55' }), { x: 452, y: 318, rot: -0.1 });
  const X2 = add('loss2', loss('−$260 000', ['«Трамп не станет кандидатом', 'от республиканцев»'], true), { x: 17.75, y: -2.45, rot: 0.03, seed: 18 });
  pinOn('loss2', X2, 320, 18, 17);
  stamps.l2 = Wd.overlay(X2, T.stamp('СТАЛ', { size: 46, h: 88, padX: 28, col: '#4a4b55' }), { x: 500, y: 318, rot: 0.08 });
  // правила
  const RU = add('rules', rules(), { x: 14.6, y: 3.5, rot: 0.02, seed: 19 });
  pinOn('rules', RU, 320, 18, 18);
  // сообщество
  const D1 = add('doc', docCard(), { x: -15.2, y: 1.6, rot: -0.04, seed: 20 });
  pinOn('doc', D1, 210, 18, 19);
  const D2 = add('cal', calCard(), { x: -13.2, y: -1.6, rot: 0.05, seed: 21 });
  pinOn('cal', D2, 200, 18, 20);
  const D3 = add('whatif', whatIf(), { x: -16.4, y: -1.9, rot: -0.06, curl: 0.09, seed: 22 });
  pinOn('whatif', D3, 150, 18, 21);
  // декорации без содержания
  const F = [[-4.9, 4.3], [-3.0, 6.1], [4.7, 3.7], [3.4, -3.9], [-12.2, 4.7], [-12.7, -5.2], [12.2, 4.9], [11.8, -7.7], [-5.6, -8.7], [5.2, -7.7],
    [0.6, 4.7], [-2.2, -8.0], [17.8, 0.9], [-17.8, 4.4], [-4.6, 1.0], [5.0, 3.3], [-11.9, 0.4], [11.9, 1.8], [-17.6, -5.6], [17.6, -6.8], [6.0, -2.6], [-6.0, -1.6]];
  F.forEach(([x, y], i) => { const c = add('f' + i, filler(100 + i), { x, y, rot: (rng(i + 9)() - 0.5) * 0.16, curl: 0.05, seed: 30 + i }); pinOn('f' + i, c, (c.w * 200) / 2, 18, 40 + i); });
  // нити: сеть расследования
  link('cbs', 'receipt', 0.5); link('polaroid', 'cbs', 0.2); link('polaroid', 'y2007', 0.15);
  link('y2007', 'no1', 0.1); link('cbs', 'poker', 0.2);
  link('polaroid', 'contract', 0.6); link('polaroid', 'cardinals', 0.6); link('receipt2', 'pence', 0.3); link('pence', 'vance', 0.1);
  link('vance', 'pct', 0.2); link('poker', 'hours', 0.3); link('hours', 'markets', 0.15); link('markets', 'sleep', 0.15);
  link('receipt2', 'loss1', 0.4); link('loss1', 'loss2', 0.15); link('receipt', 'rules', 0.5);
  link('contract', 'doc', 0.6); link('doc', 'cal', 0.2); link('doc', 'whatif', 0.2); link('cal', 'cardinals', 0.5);
  link('polaroid', 'ace', 0.12); link('ace', 'cbs', 0.25); link('no1', 'polaroid', 0.2); link('pence', 'pct', 0.25); link('whatif', 'cal', 0.2); link('vance', 'loss1', 0.4);
  link('f4', 'contract', 0.3); link('f6', 'rules', 0.3); link('f7', 'vance', 0.3);
}

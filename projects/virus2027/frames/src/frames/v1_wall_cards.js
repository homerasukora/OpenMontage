// v1_wall — paper items for THE WALL (dossier-led). All drawn in code: memos, calendar sheet, printout, star chart,
// grainy b/w photo prints, sticky notes with hand-drawn marks, shaft section. Design px (T.PPU = 200 per world unit).
import { C, TYPE, MONO, HEAD, SANS, IMG, rng, text, measure, lerp } from '../brand.js';
import * as T from '../tex.js';

export const INK = '#1d1b19', INK2 = '#5f5850', MARK = '#ff4d00';

// ── helpers ───────────────────────────────────────────────
// typewriter line: per-glyph ink density + tiny baseline wobble
export function typed(g, s, x, y, size, o = {}) {
  const { w = 400, col = INK, seed = 1, align = 'left', ls = 0, a = 1 } = o;
  const tw = measure(g, s, { f: TYPE, size, w, ls });
  let cx = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x;
  const r = rng(seed * 97 + s.length);
  for (const ch of s) {
    const cw = measure(g, ch, { f: TYPE, size, w, ls });
    if (ch !== ' ') {
      const k = 0.72 + 0.28 * r();
      text(g, ch, cx + (r() - 0.5) * size * 0.02, y + (r() - 0.5) * size * 0.035, { f: TYPE, size, w, color: col, alpha: k * a });
      // ink spread
      text(g, ch, cx + 0.5, y + 0.3, { f: TYPE, size, w, color: col, alpha: 0.12 * k * a });
    }
    cx += cw;
  }
  return tw;
}
// waxy grease-marker stroke on its own layer, with skips, composited onto the sheet
export function grease(g, pts, { w = 12, col = MARK, seed = 1, alpha = 0.94 } = {}) {
  const cv = g.canvas, L = T.canvas(cv.width, cv.height), x = L.getContext('2d');
  x.setTransform(g.getTransform());
  const path = (dx = 0, dy = 0) => { x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px + dx, py + dy) : x.moveTo(px + dx, py + dy))); };
  x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col;
  x.globalAlpha = alpha; x.lineWidth = w; path(); x.stroke();
  x.globalAlpha = 0.5; x.lineWidth = w * 0.5; path(w * 0.18, -w * 0.12); x.stroke();
  // wax skips: tiny dropouts along the stroke + a darker waxy edge
  const r = rng(seed * 31 + 7);
  x.globalCompositeOperation = 'destination-out';
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    for (let k = 0; k < 9; k++) {
      const u = r(), px = lerp(ax, bx, u), py = lerp(ay, by, u);
      const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
      const o = (r() - 0.5) * w * 1.05;
      x.globalAlpha = 0.35 + r() * 0.65;
      x.beginPath(); x.ellipse(px + (nx / nl) * o, py + (ny / nl) * o, 0.5 + r() * 1.6, 0.4 + r() * 1.0, Math.atan2(by - ay, bx - ax), 0, 6.283); x.fill();
    }
  }
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.22; x.strokeStyle = '#7a1e00'; x.lineWidth = w * 0.22; path(-w * 0.32, w * 0.22); x.stroke();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L, 0, 0); g.restore();
}
// aged paper: burnt edges, foxing, optional coffee ring
export function age(g, w, h, seed = 1, { edge = 0.22, fox = 30, ring = null } = {}) {
  const r = rng(seed * 13 + 5);
  g.save(); g.globalCompositeOperation = 'multiply';
  const e = Math.min(w, h) * 0.16;
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, e, 0, 0, 0, e, h], [w, 0, w - e, 0, w - e, 0, e, h], [0, 0, 0, e, 0, 0, w, e], [0, h, 0, h - e, 0, h - e, w, e]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(120,95,60,${edge})`); gr.addColorStop(1, 'rgba(120,95,60,0)');
    g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
  }
  for (let i = 0; i < fox; i++) {
    const x = r() * w, y = r() * h, s = 1 + r() * 5;
    const gr = g.createRadialGradient(x, y, 0, x, y, s * 2.2);
    gr.addColorStop(0, `rgba(140,100,55,${0.18 + r() * 0.25})`); gr.addColorStop(1, 'rgba(140,100,55,0)');
    g.fillStyle = gr; g.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
  }
  if (ring) {
    const [cx, cy, rr] = ring;
    g.lineWidth = 7; g.strokeStyle = 'rgba(130,92,50,.16)'; g.beginPath(); g.ellipse(cx, cy, rr, rr * 0.97, 0.3, 0.3, 5.9); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(110,75,40,.22)'; g.beginPath(); g.ellipse(cx + 2, cy + 1, rr + 3, rr * 0.97 + 3, 0.3, 0.2, 5.2); g.stroke();
  }
  g.restore();
}
const wob = (pts, amt, seed) => { const r = rng(seed); return pts.map(([x, y]) => [x + (r() - 0.5) * amt, y + (r() - 0.5) * amt]); };
function circlePts(cx, cy, rad, n = 120, a0 = 0, a1 = Math.PI * 2) {
  const p = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } return p;
}
function strokePts(g, pts, { lw = 3, col = INK, a = 1 } = {}) {
  g.save(); g.strokeStyle = col; g.globalAlpha *= a; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
}

// ── hand-drawn single-stroke letters (sticky notes) ───────
const ARC = (cx, cy, r, a0, a1, n = 18) => circlePts(cx, cy, r, n, a0, a1);
const GLY = {
  W: [[[0, 0], [0.14, 1], [0.3, 0.38], [0.46, 1], [0.6, 0]]],
  H: [[[0, 0], [0, 1]], [[0.5, 0], [0.5, 1]], [[0, 0.52], [0.5, 0.5]]],
  E: [[[0.48, 0], [0, 0.02], [0, 1], [0.5, 0.98]], [[0, 0.5], [0.4, 0.5]]],
  N: [[[0, 1], [0, 0], [0.5, 1], [0.5, 0]]],
  '?': [[...ARC(0.25, 0.26, 0.25, Math.PI * 1.05, Math.PI * 2.5), [0.25, 0.7]], [[0.25, 0.93], [0.26, 0.96]]],
  B: [[[0, 1], [0, 0], ...ARC(0.22, 0.25, 0.25, -Math.PI / 2, Math.PI / 2), [0, 0.5], ...ARC(0.26, 0.75, 0.25, -Math.PI / 2, Math.PI / 2), [0, 1]]],
  4: [[[0.42, 1.02], [0.42, 0]], [[0.42, 0], [0, 0.68], [0.6, 0.68]]],
  0: [[...ARC(0.27, 0.5, 0.27, 0, Math.PI * 2.05, 30).map(([x, y]) => [x, 0.5 + (y - 0.5) * 1.85])]],
  1: [[[0.06, 0.22], [0.26, 0], [0.26, 1]]],
  2: [[...ARC(0.27, 0.28, 0.27, Math.PI * 1.05, Math.PI * 2.15), [0, 1], [0.58, 1]]],
  7: [[[0, 0], [0.56, 0], [0.18, 1]]],
  ':': [[[0.08, 0.32], [0.1, 0.34]], [[0.08, 0.78], [0.1, 0.8]]],
  '.': [[[0.08, 0.95], [0.1, 0.97]]],
};
const ADV = { W: 0.78, H: 0.66, E: 0.62, N: 0.66, '?': 0.6, B: 0.66, 4: 0.72, 0: 0.66, 1: 0.44, 2: 0.7, 7: 0.68, ':': 0.3, '.': 0.3, ' ': 0.4 };
export function hand(g, s, x, y, size, { col = INK, lw = 7, seed = 1, slant = 0.12 } = {}) {
  const r = rng(seed); let cx = x;
  for (const ch of s) {
    const strokes = GLY[ch];
    if (strokes) for (const st of strokes) {
      const pts = st.map(([u, v]) => [cx + (u + (1 - v) * slant) * size + (r() - 0.5) * size * 0.03, y + v * size + (r() - 0.5) * size * 0.03]);
      strokePts(g, pts, { lw, col, a: 0.9 });
    }
    cx += (ADV[ch] || 0.6) * size + size * 0.06;
  }
  return cx - x;
}

// ── HERO: index card 01.01.2027 · 00:00 UTC ──────────────
export function heroCard() {
  const W = 900, H = 600;
  return T.card(W, H, (g, w, h) => {
    // index-card rules: one warm top rule, faint grey lines
    g.fillStyle = 'rgba(201,74,30,.55)'; g.fillRect(0, 96, w, 2.2);
    g.fillStyle = 'rgba(60,70,80,.11)'; for (let y = 140; y < h - 10; y += 42) g.fillRect(0, y, w, 1.4);
    typed(g, 'EXHIBIT 01', 44, 70, 26, { w: 700, col: INK2, seed: 3, ls: 3 });
    typed(g, 'POINT OF NO RETURN', w - 44, 70, 26, { w: 700, col: INK2, seed: 4, ls: 3, align: 'right' });
    const s1 = '01.01.2027', s2 = '00:00 UTC', z1 = 104, z2 = 58, b1 = 322, b2 = 412;
    typed(g, s1, w / 2, b1, z1, { w: 700, seed: 7, align: 'center' });
    typed(g, s2, w / 2, b2, z2, { w: 700, seed: 8, align: 'center', ls: 6 });
    // ring around the whole two-line block (cap height of Courier ≈ 0.62 em)
    const t1 = measure(g, s1, { f: TYPE, size: z1, w: 700 }), t2 = measure(g, s2, { f: TYPE, size: z2, w: 700, ls: 6 });
    const top = b1 - 0.64 * z1, bot = b2 + 0.04 * z2, hw = Math.max(t1, t2) / 2, hh = (bot - top) / 2;
    const pts = T.ringFit(w / 2, (top + bot) / 2, hw, hh, 5, { fx: 0.8, pad: 8, cw: w, ch: h });
    grease(g, pts, { w: 16, seed: 5 });
    age(g, w, h, 2, { edge: 0.14, fox: 3 });
  }, { color: '#ece6da', seed: 41 });
}

// ── memos ─────────────────────────────────────────────────
export function memoClassified() {
  return T.card(600, 800, (g, w, h) => {
    typed(g, 'MEMORANDUM', 44, 92, 44, { w: 700, seed: 11, ls: 4 });
    g.fillStyle = 'rgba(29,27,25,.75)'; g.fillRect(44, 112, w - 88, 3); g.fillRect(44, 119, w - 88, 1);
    const rows = [['FILE:', 'V-2027 / B1'], ['SUBJ:', 'SIGNAL'], ['FROM:', '']];
    rows.forEach(([k, v], i) => { typed(g, k, 44, 170 + i * 38, 24, { col: INK2, seed: 20 + i }); typed(g, v, 150, 170 + i * 38, 24, { seed: 30 + i }); });
    T.redact(g, 148, 170 + 2 * 38 - 21, 220, 26, 9);
    const body = ['Something is coming in 2027.', 'The signs are already out there:', 'old calendars, leaked memos,', 'forum threads that vanish', 'overnight.', '', 'Nobody agrees on what it is.', 'Everyone agrees on when.'];
    body.forEach((s, i) => s && typed(g, s, 44, 320 + i * 40, 24, { seed: 50 + i }));
    T.redact(g, 44, 320 + 5 * 40 - 22, 380, 27, 12);
    T.ghostLines(g, 44, 680, w - 140, 2, 61, { lh: 36, col: 'rgba(29,27,25,.16)', hh: 8 });
    age(g, w, h, 7, { edge: 0.24, fox: 26, ring: [470, 640, 62] });
  }, { color: '#e3dccd', seed: 43 });
}
export function memoConfirmed() {
  return T.card(560, 720, (g, w, h) => {
    typed(g, 'PREDICTION ENGINE', 40, 84, 32, { w: 700, seed: 13, ls: 3 });
    typed(g, 'REPORT NO. 27', 40, 124, 22, { col: INK2, seed: 14, ls: 2 });
    g.fillStyle = 'rgba(29,27,25,.6)'; g.fillRect(40, 146, w - 80, 2);
    typed(g, 'Every conspiracy theory', 40, 216, 26, { seed: 15 });
    typed(g, 'is a prediction.', 40, 258, 26, { seed: 16 });
    T.ghostLines(g, 40, 300, w - 90, 6, 63, { lh: 38, col: 'rgba(29,27,25,.15)', hh: 8 });
    typed(g, 'STATUS:', 40, 560, 24, { col: INK2, seed: 17 });
    age(g, w, h, 9, { edge: 0.25, fox: 22 });
  }, { color: '#e1dacb', seed: 45 });
}

// ── calendar sheet with an inked ancient-calendar wheel; 2027 ringed in grease marker ──
function wheel(g, cx, cy, R, seed) {
  const r = rng(seed), ink = '#2b241d';
  const circ = (rad, lw, a = 0.85) => strokePts(g, wob(circlePts(cx, cy, rad, 160), 1.2, seed + rad), { lw, col: ink, a });
  circ(R, 3.4); circ(R - 4, 1.2, 0.6); circ(R - 36, 2.6); circ(R - 72, 2.4); circ(R - 84, 1.4, 0.7); circ(R - 128, 2.6);
  // outer band: 20 day-glyph cartouches
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
    g.save(); g.translate(cx + Math.cos(a) * (R - 18), cy + Math.sin(a) * (R - 18)); g.rotate(a + Math.PI / 2);
    g.strokeStyle = ink; g.globalAlpha = 0.8; g.lineWidth = 1.6;
    g.beginPath(); g.roundRect(-10, -11, 20, 22, 5); g.stroke();
    const k = Math.floor(r() * 4); g.fillStyle = ink;
    if (k === 0) { g.beginPath(); g.arc(0, 0, 3.4, 0, 6.283); g.fill(); }
    else if (k === 1) { g.fillRect(-6, -2, 12, 3); g.fillRect(-6, 3, 12, 2); }
    else if (k === 2) { g.beginPath(); g.arc(-3.5, -3, 2, 0, 6.283); g.arc(3.5, -3, 2, 0, 6.283); g.fill(); g.fillRect(-6, 3, 12, 2.6); }
    else { g.beginPath(); g.moveTo(-5, 5); g.lineTo(0, -6); g.lineTo(5, 5); g.stroke(); }
    g.restore();
    // separators
    const b = a + Math.PI / 20;
    strokePts(g, [[cx + Math.cos(b) * (R - 36), cy + Math.sin(b) * (R - 36)], [cx + Math.cos(b) * R, cy + Math.sin(b) * R]], { lw: 1.4, col: ink, a: 0.75 });
  }
  // middle band: 13 dot-and-bar numerals
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 - Math.PI / 2, n = i + 1, bars = Math.floor(n / 5), dots = n % 5;
    g.save(); g.translate(cx + Math.cos(a) * (R - 54), cy + Math.sin(a) * (R - 54)); g.rotate(a + Math.PI / 2); g.fillStyle = ink; g.globalAlpha = 0.85;
    for (let d = 0; d < dots; d++) { g.beginPath(); g.arc((d - (dots - 1) / 2) * 6, -6, 2.1, 0, 6.283); g.fill(); }
    for (let b2 = 0; b2 < bars; b2++) g.fillRect(-11, -1 + b2 * 5, 22, 3);
    g.restore();
  }
  // sun rays between the inner rings
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, l = i % 2 ? 28 : 40;
    const p0 = [cx + Math.cos(a - 0.08) * (R - 128), cy + Math.sin(a - 0.08) * (R - 128)], p1 = [cx + Math.cos(a) * (R - 128 + l), cy + Math.sin(a) * (R - 128 + l)], p2 = [cx + Math.cos(a + 0.08) * (R - 128), cy + Math.sin(a + 0.08) * (R - 128)];
    strokePts(g, [p0, p1, p2], { lw: 1.8, col: ink, a: 0.8 });
  }
  // centre face: concentric eye
  circ(R - 150, 2.2); circ(R - 168, 1.4, 0.7);
  g.save(); g.fillStyle = ink; g.globalAlpha = 0.85;
  g.beginPath(); g.ellipse(cx, cy, 24, 11, 0, 0, 6.283); g.fill();
  g.fillStyle = '#d9cdb6'; g.beginPath(); g.arc(cx, cy, 6.5, 0, 6.283); g.fill();
  g.restore();
  // ink fade (worn print)
  g.save(); g.globalCompositeOperation = 'lighter'; const rr = rng(seed + 3);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(214,202,180,${0.25 + rr() * 0.35})`; g.beginPath(); g.arc(cx + (rr() - 0.5) * R * 2, cy + (rr() - 0.5) * R * 2, 0.6 + rr() * 1.8, 0, 6.283); g.fill(); }
  g.restore();
}
export function calendarSheet() {
  return T.card(580, 800, (g, w, h) => {
    // binding holes
    g.fillStyle = '#121110'; for (const x of [w * 0.3, w * 0.7]) { g.beginPath(); g.arc(x, 30, 9, 0, 6.283); g.fill(); }
    typed(g, 'CALENDARIUM', w / 2, 96, 30, { w: 700, seed: 21, align: 'center', ls: 9, col: '#3a2f24' });
    g.fillStyle = 'rgba(43,36,29,.7)'; g.fillRect(56, 116, w - 112, 2); g.fillRect(56, 122, w - 112, 1);
    wheel(g, w / 2, 352, 206, 3);
    const o = { size: 150, w: 400, ls: 10 }, base = 690;
    text(g, '2027', w / 2, base, { ...o, color: '#241e18', align: 'center' });
    const pts = T.ringText(g, '2027', w / 2, base, o, 9, { align: 'center', fx: 0.66, cw: w, ch: h, top: 0.72 });
    grease(g, pts, { w: 12, seed: 9 });
    age(g, w, h, 11, { edge: 0.34, fox: 40 });
  }, { color: '#d9ccb3', seed: 47 });
}

// ── printed-out forum thread page ─────────────────────────
export function printout() {
  return T.card(620, 820, (g, w, h) => {
    const mono = (s, x, y, size, o = {}) => text(g, s, x, y, { f: MONO, size, w: o.w || 400, color: o.col || '#3b3936', align: o.align || 'left', ls: o.ls || 0 });
    mono('THEORIES / 2027 / THREAD 0101', 40, 58, 17, { ls: 1, col: '#57534d' });
    mono('1/1', w - 40, 58, 17, { align: 'right', col: '#57534d' });
    g.fillStyle = 'rgba(40,38,35,.35)'; g.fillRect(40, 74, w - 80, 1.5);
    // the removed notice, printed
    g.strokeStyle = 'rgba(29,27,25,.85)'; g.lineWidth = 3; g.strokeRect(40, 116, w - 80, 156);
    mono('THREAD REMOVED', w / 2, 204, 50, { w: 600, align: 'center', col: '#1d1b19', ls: 2 });
    mono('This thread is no longer available.', w / 2, 244, 17, { align: 'center', col: '#57534d' });
    // ghosts of the posts that were there
    for (let i = 0; i < 4; i++) {
      const y = 318 + i * 118;
      g.fillStyle = 'rgba(40,38,35,.2)'; g.fillRect(40, y, 44, 44);
      g.fillStyle = 'rgba(40,38,35,.32)'; g.fillRect(100, y + 4, 120 + (i * 37) % 70, 11);
      mono('[removed]', 100, y + 42, 17, { col: '#7a756d' });
      T.ghostLines(g, 100, y + 58, w - 160, 1, 70 + i, { lh: 24, col: 'rgba(40,38,35,.12)', hh: 7 });
      g.fillStyle = 'rgba(40,38,35,.12)'; g.fillRect(40, y + 96, w - 80, 1);
    }
    mono('page 1 of 1', w / 2, h - 34, 15, { align: 'center', col: '#77726a' });
    // printer banding
    const r = rng(5); g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.06})`; g.fillRect(0, r() * h, w, 2 + r() * 5); }
    g.restore();
    age(g, w, h, 13, { edge: 0.12, fox: 6 });
  }, { color: '#e8e5de', seed: 49 });
}

// ── star chart (dark print) ───────────────────────────────
export function starChart() {
  return T.card(600, 600, (g, w, h) => {
    const cx = w / 2, cy = h / 2 + 10, R = 250, cream = 'rgba(226,216,196,';
    g.lineWidth = 1.2; g.strokeStyle = cream + '.35)';
    for (const rr of [R, R * 0.75, R * 0.5, R * 0.25]) { g.beginPath(); g.arc(cx, cy, rr, 0, 6.283); g.stroke(); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
    g.lineWidth = 2.2; g.strokeStyle = cream + '.65)'; g.beginPath(); g.arc(cx, cy, R + 8, 0, 6.283); g.stroke();
    for (let i = 0; i < 72; i++) { const a = (i / 72) * 6.283, l = i % 6 ? 6 : 14; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 8), cy + Math.sin(a) * (R + 8)); g.lineTo(cx + Math.cos(a) * (R + 8 + l), cy + Math.sin(a) * (R + 8 + l)); g.stroke(); }
    const r = rng(17);
    for (let i = 0; i < 260; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * R, s = Math.pow(r(), 5) * 4.2 + 0.7;
      g.fillStyle = cream + (0.45 + r() * 0.5) + ')'; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, 6.283); g.fill();
    }
    // a constellation, joined in ink
    const C7 = [[-120, -60], [-60, -96], [0, -70], [52, -20], [118, -36], [30, 46], [-40, 90]].map(([x, y]) => [cx + x, cy + y]);
    g.strokeStyle = cream + '.7)'; g.lineWidth = 1.6; g.setLineDash([6, 5]);
    g.beginPath(); [0, 1, 2, 3, 4].forEach((k, i) => (i ? g.lineTo(...C7[k]) : g.moveTo(...C7[k]))); g.moveTo(...C7[3]); g.lineTo(...C7[5]); g.lineTo(...C7[6]); g.stroke(); g.setLineDash([]);
    C7.forEach(([x, y], i) => { g.fillStyle = cream + '.95)'; g.beginPath(); g.arc(x, y, i === 3 ? 6 : 4, 0, 6.283); g.fill(); });
    g.strokeStyle = cream + '.85)'; g.lineWidth = 1.5; g.beginPath(); g.arc(C7[3][0], C7[3][1], 15, 0, 6.283); g.stroke();
    text(g, 'N', cx, 40, { f: MONO, size: 20, color: cream + '.8)', align: 'center' });
    text(g, 'EPOCH 2027.0', 30, h - 26, { f: MONO, size: 17, color: cream + '.75)', ls: 2 });
    text(g, 'DEC +27', w - 30, h - 26, { f: MONO, size: 17, color: cream + '.6)', align: 'right', ls: 2 });
  }, { color: '#1d1c1a', seed: 51 });
}

// ── grainy b/w photo prints ───────────────────────────────
function grainFx(x, w, h, seed, amt = 34) {
  const id = x.getImageData(0, 0, w, h), d = id.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * amt; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  x.putImageData(id, 0, 0);
}
function scene(kind, w, h, seed) {
  const c = T.canvas(w, h), x = c.getContext('2d'), r = rng(seed);
  const vg = (a = 0.75) => { const gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); x.fillStyle = gr; x.fillRect(0, 0, w, h); };
  if (kind === 'tower') {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1f1f1f'); sky.addColorStop(0.62, '#7c7b77'); sky.addColorStop(0.8, '#4a4a48'); sky.addColorStop(1, '#111');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    const hz = x.createRadialGradient(w * 0.52, h * 0.66, 10, w * 0.52, h * 0.66, w * 0.6); hz.addColorStop(0, 'rgba(210,210,205,.55)'); hz.addColorStop(1, 'rgba(210,210,205,0)'); x.fillStyle = hz; x.fillRect(0, 0, w, h);
    const bx = w * 0.52, by = h * 0.86, tw0 = w * 0.17, ty = h * 0.13, tw1 = w * 0.02;
    x.strokeStyle = '#0c0c0c'; x.lineWidth = w * 0.009;
    const L = (u) => [bx - lerp(tw0, tw1, u), lerp(by, ty, u)], Rr = (u) => [bx + lerp(tw0, tw1, u), lerp(by, ty, u)];
    x.beginPath(); x.moveTo(...L(0)); x.lineTo(...L(1)); x.moveTo(...Rr(0)); x.lineTo(...Rr(1)); x.stroke();
    x.lineWidth = w * 0.004;
    for (let i = 0; i < 12; i++) { const u0 = Math.pow(i / 12, 0.85), u1 = Math.pow((i + 1) / 12, 0.85); x.beginPath(); x.moveTo(...L(u0)); x.lineTo(...Rr(u1)); x.moveTo(...Rr(u0)); x.lineTo(...L(u1)); x.moveTo(...L(u1)); x.lineTo(...Rr(u1)); x.stroke(); }
    x.lineWidth = w * 0.006; x.beginPath(); x.moveTo(bx, ty); x.lineTo(bx, h * 0.03); x.stroke();
    x.lineWidth = 1.2; x.strokeStyle = 'rgba(12,12,12,.7)';
    for (const [u, gx] of [[0.55, -0.42], [0.55, 0.45], [0.8, -0.3], [0.8, 0.33]]) { x.beginPath(); x.moveTo(bx, lerp(by, ty, u)); x.lineTo(bx + gx * w, by + 4); x.stroke(); }
    const lt = x.createRadialGradient(bx, h * 0.035, 0, bx, h * 0.035, w * 0.06); lt.addColorStop(0, 'rgba(255,255,255,1)'); lt.addColorStop(0.2, 'rgba(255,255,255,.5)'); lt.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = lt; x.fillRect(0, 0, w, h * 0.12);
    x.fillStyle = '#0b0b0b'; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= 40; i++) { const px = (i / 40) * w; x.lineTo(px, h * 0.84 - (i % 2 ? r() * h * 0.09 : r() * h * 0.02)); }
    x.lineTo(w, h); x.fill();
  } else if (kind === 'crowd') {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2b2b2a'); sky.addColorStop(0.55, '#a8a7a2'); sky.addColorStop(1, '#3a3a38');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    const bm = x.createLinearGradient(w * 0.42, 0, w * 0.58, 0); bm.addColorStop(0, 'rgba(235,235,230,0)'); bm.addColorStop(0.5, 'rgba(235,235,230,.55)'); bm.addColorStop(1, 'rgba(235,235,230,0)');
    x.fillStyle = bm; x.beginPath(); x.moveTo(w * 0.47, 0); x.lineTo(w * 0.53, 0); x.lineTo(w * 0.62, h * 0.6); x.lineTo(w * 0.38, h * 0.6); x.fill();
    for (let row = 0; row < 5; row++) {
      const s = lerp(w * 0.09, w * 0.3, row / 4), y = lerp(h * 0.6, h * 1.02, row / 4), n = Math.round(lerp(16, 5, row / 4));
      const shade = Math.round(lerp(70, 8, row / 4));
      for (let i = 0; i < n; i++) T.silhouette(x, ((i + 0.5 + (r() - 0.5) * 0.5) / n) * w, y + (r() - 0.5) * s * 0.1, s, `rgb(${shade},${shade},${shade})`);
    }
  } else if (kind === 'pyramid') {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#3c3c3a'); sky.addColorStop(0.64, '#b9b7b0'); sky.addColorStop(0.66, '#8d8b85'); sky.addColorStop(1, '#55534f');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    const sun = x.createRadialGradient(w * 0.72, h * 0.3, 0, w * 0.72, h * 0.3, w * 0.35); sun.addColorStop(0, 'rgba(255,255,255,.9)'); sun.addColorStop(0.08, 'rgba(255,255,255,.6)'); sun.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sun; x.fillRect(0, 0, w, h);
    const ax = w * 0.44, ay = h * 0.24, gy = h * 0.68;
    x.fillStyle = '#5b5a56'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(w * 0.86, gy); x.lineTo(w * 0.5, gy + h * 0.03); x.closePath(); x.fill();
    x.fillStyle = '#1b1b1a'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(w * 0.5, gy + h * 0.03); x.lineTo(w * 0.04, gy); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1;
    for (let i = 1; i < 16; i++) { const u = i / 16, y = lerp(ay, gy, u); x.beginPath(); x.moveTo(lerp(ax, w * 0.04, u), y); x.lineTo(lerp(ax, w * 0.5, u), y + h * 0.03 * u); x.lineTo(lerp(ax, w * 0.86, u), y); x.stroke(); }
    x.fillStyle = '#111'; for (let i = 0; i < 3; i++) { const fx = w * (0.2 + i * 0.05), fy = h * 0.86; x.fillRect(fx, fy - h * 0.05, w * 0.012, h * 0.05); x.beginPath(); x.arc(fx + w * 0.006, fy - h * 0.058, w * 0.009, 0, 6.283); x.fill(); }
  } else if (kind === 'hatch') {
    x.fillStyle = '#4a4946'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.12})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
    const cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.38;
    const rim = x.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R * 1.1); rim.addColorStop(0, '#9a9893'); rim.addColorStop(1, '#262523');
    x.fillStyle = '#121211'; x.beginPath(); x.arc(cx, cy, R * 1.12, 0, 6.283); x.fill();
    x.fillStyle = rim; x.beginPath(); x.arc(cx, cy, R, 0, 6.283); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, R * 0.82, 0, 6.283); x.stroke();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; x.fillStyle = '#1a1a19'; x.beginPath(); x.arc(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92, R * 0.035, 0, 6.283); x.fill(); x.fillStyle = 'rgba(220,220,215,.5)'; x.beginPath(); x.arc(cx + Math.cos(a) * R * 0.92 - 1, cy + Math.sin(a) * R * 0.92 - 1, R * 0.012, 0, 6.283); x.fill(); }
    x.strokeStyle = '#151514'; x.lineWidth = R * 0.07; x.beginPath(); x.arc(cx, cy, R * 0.36, 0, 6.283); x.stroke();
    x.lineWidth = R * 0.05; for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R * 0.36, cy + Math.sin(a) * R * 0.36); x.stroke(); }
    x.fillStyle = '#151514'; x.beginPath(); x.arc(cx, cy, R * 0.09, 0, 6.283); x.fill();
  }
  vg();
  grainFx(x, w, h, seed + 1, kind === 'hatch' ? 40 : 30);
  const out = T.canvas(w, h), o = out.getContext('2d'); o.filter = 'blur(0.8px)'; o.drawImage(c, 0, 0); o.filter = 'none';
  return out;
}
export function photo(kind, w = 420, h = 340, seed = 1, { imprint = null, vira = false } = {}) {
  return T.card(w, h, (g) => {
    const b = 16, iw = w - 2 * b, ih = h - 2 * b - 30;
    g.drawImage(scene(kind, iw * 2, ih * 2, seed), b, b, iw, ih);
    if (imprint) {
      g.save(); g.shadowColor = 'rgba(255,90,20,.8)'; g.shadowBlur = 6;
      text(g, imprint, b + iw - 14, b + ih - 14, { f: MONO, size: 17, w: 500, color: '#ff6a26', align: 'right', ls: 1.5 });
      g.restore();
    }
    g.fillStyle = 'rgba(29,27,25,.12)'; g.fillRect(b, b + ih + 14, iw * 0.3, 6);
    age(g, w, h, seed + 3, { edge: 0.16, fox: 8 });
    if (vira) viraSticker(g, w - 112, -6, 112, 0.2);
  }, { color: '#e7e3da', seed: 60 + seed });
}

// ── sticky notes with hand-drawn marks ────────────────────
export function sticky(kind, seed = 1) {
  return T.card(300, 300, (g, w, h) => {
    g.fillStyle = 'rgba(120,90,50,.08)'; g.fillRect(0, 0, w, 44);   // adhesive strip, slightly darker
    if (kind === 'when') {
      hand(g, 'WHEN?', 36, 104, 78, { lw: 7, seed });
      strokePts(g, wob(T.line(34, 214, 262, 206, seed, 20), 2, seed), { lw: 5, col: INK, a: 0.85 });
      strokePts(g, wob(T.line(44, 232, 220, 228, seed + 1, 20), 2, seed + 1), { lw: 4, col: INK, a: 0.7 });
    } else if (kind === 'b4') {
      hand(g, 'B4', 46, 84, 112, { lw: 9, seed });
      T.arrow(g, 228, 90, 232, 222, { col: INK, lw: 6, head: 26 });
    } else {
      hand(g, '00:00', 30, 112, 70, { lw: 7, seed });
      strokePts(g, wob(T.ring(150, 148, 128, 66, seed, 1.05), 1.5, seed), { lw: 4, col: INK, a: 0.6 });
    }
    age(g, w, h, seed + 9, { edge: 0.12, fox: 4 });
  }, { color: '#d8c3a1', seed: 80 + seed });
}

// ── shaft section drawing + Vira sticker easter egg ───────
export function shaftSection() {
  return T.card(520, 720, (g, w, h) => {
    text(g, 'SECTION A-A', 36, 62, { f: MONO, size: 20, w: 500, color: INK2, ls: 3 });
    g.fillStyle = 'rgba(29,27,25,.5)'; g.fillRect(36, 78, w - 72, 1.5);
    const x0 = 150, x1 = 270, top = 120, bot = 640;
    // hatched rock either side
    g.save(); g.beginPath(); g.rect(60, top, x0 - 60, bot - top); g.rect(x1, top, 70, bot - top); g.clip();
    g.strokeStyle = 'rgba(29,27,25,.35)'; g.lineWidth = 1.2; for (let k = -800; k < 800; k += 12) { g.beginPath(); g.moveTo(k, top); g.lineTo(k + 600, top + 600); g.stroke(); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, top); g.lineTo(x0, bot); g.moveTo(x1, top); g.lineTo(x1, bot); g.stroke();
    const F = [['B1', 'SIGNAL'], ['B2', 'VIRA'], ['B3', 'CORE'], ['B4', '2027']];
    F.forEach(([b, n], i) => {
      const y = top + 90 + i * 120;
      g.fillStyle = INK; g.fillRect(x0, y, x1 - x0, 3);
      text(g, b, x0 + 14, y - 12, { f: MONO, size: 20, w: 600, color: INK });
      text(g, n, x1 + 86, y + 7, { f: MONO, size: 19, w: 500, color: INK2, ls: 2 });
      g.fillStyle = 'rgba(29,27,25,.5)'; g.fillRect(x1 + 6, y + 1, 74, 1.2);
    });
    // depth arrow
    T.arrow(g, 210, 150, 210, bot - 8, { col: 'rgba(29,27,25,.55)', lw: 2, head: 12 });
    typed(g, 'THE SHAFT ONLY GOES ONE WAY.', 36, h - 30, 17, { col: INK2, seed: 23 });
    age(g, w, h, 15, { edge: 0.22, fox: 16 });
  }, { color: '#e2dbcc', seed: 53 });
}

// Vira sticker: the official mascot-think.png, unaltered, die-cut with a paper-white border
export function viraSticker(g, x, y, s, rot = 0.16) {
  g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(rot);
  const t = T.canvas(s * 2, s * 2), tx = t.getContext('2d');
  for (let a = 0; a < 16; a++) tx.drawImage(IMG.viraThink, Math.cos((a / 16) * 6.283) * 8, Math.sin((a / 16) * 6.283) * 8, s * 2, s * 2);
  tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#f1ece3'; tx.fillRect(0, 0, s * 2, s * 2);
  tx.globalCompositeOperation = 'source-over'; tx.drawImage(IMG.viraThink, 0, 0, s * 2, s * 2);
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4; g.shadowOffsetY = 1.5;
  g.drawImage(t, -s / 2, -s / 2, s, s);
  g.restore();
}

// ── fillers ───────────────────────────────────────────────
export function filler(seed, w, h, kind = 0) {
  const cols = ['#d9d1c1', '#b39f7e', '#cfc8ba'];
  return T.card(w, h, (g) => {
    if (kind === 0) T.ghostLines(g, 34, 60, w - 68, Math.floor((h - 90) / 30), seed, { lh: 30, col: 'rgba(29,27,25,.13)', hh: 7 });
    if (kind === 2) { for (let c2 = 0; c2 < 3; c2++) T.ghostLines(g, 24 + c2 * ((w - 30) / 3), 40, (w - 30) / 3 - 16, Math.floor((h - 60) / 22), seed + c2, { lh: 22, col: 'rgba(29,27,25,.16)', hh: 6 }); }
    age(g, w, h, seed, { edge: 0.26, fox: 14 });
  }, { color: cols[kind], seed });
}

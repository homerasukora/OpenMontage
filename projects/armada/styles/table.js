// Стиль B «СТОЛ»: 2.5D-натюрморт сверху под углом — графитовое сукно стола аналитика, лампа, фишки-контракты,
// карты-события, ценники. Физичные предметы с мягкими тенями; фиолетовым — только то, что важно.
// Домер — бывший покерист: «как в покере» показываем предметами, а не казино-антуражем (сукно графитовое, не зелёное).
import { W, H, C, clamp, lerp, seg, E, siteEase, rng, rgba, text, measure, rich, grain, vignette, captions, logoRow, logoIntro, money, MARK } from './common.js';

const K = 0.58; // «наклон» стола: сжатие плоскости по вертикали
let BGc = null;
function makeBg() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#0c0d10'; g.fillRect(0, 0, W, H);
  // сукно под лампой
  let rg = g.createRadialGradient(540, 930, 40, 540, 980, 1050);
  rg.addColorStop(0, '#30313a'); rg.addColorStop(0.45, '#1d1e24'); rg.addColorStop(1, '#0b0c0f');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  // фактура сукна
  const id = g.getImageData(0, 0, W, H), r = rng(3);
  for (let i = 0; i < id.data.length; i += 4) { const n = (r() - 0.5) * 14; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n + 1; }
  g.putImageData(id, 0, 0);
  // борт стола сверху: тёмная кожа и тонкая фиолетовая линия света
  g.save();
  g.beginPath(); g.ellipse(540, 1720, 1250, 1480, 0, 0, Math.PI * 2);
  g.rect(W + 400, -400, -W - 800, H + 800);
  let lg = g.createLinearGradient(0, 0, 0, 300);
  lg.addColorStop(0, '#08090b'); lg.addColorStop(1, '#131418');
  g.fillStyle = lg; g.fill('evenodd');
  g.restore();
  g.save();
  g.beginPath(); g.ellipse(540, 1720, 1250, 1480, 0, Math.PI * 1.15, Math.PI * 1.85);
  g.strokeStyle = 'rgba(161,147,255,.85)'; g.lineWidth = 3; g.shadowColor = C.sig; g.shadowBlur = 24; g.stroke();
  g.strokeStyle = 'rgba(161,147,255,.25)'; g.lineWidth = 12; g.shadowBlur = 50; g.stroke();
  g.restore();
  BGc = c;
}

// ── предметы ─────────────────────────────────────────────────
const CHIP = {
  silver: { side: ['#6d6e78', '#c0c1cc', '#6d6e78'], top: '#d3d4de', inner: '#c3c4cf', ins: '#2a2b31', ink: '#24252b' },
  graph: { side: ['#1b1c21', '#3e3f47', '#1b1c21'], top: '#3a3b43', inner: '#32333a', ins: '#c9cad6', ink: '#c9cad6' },
  vio: { side: ['#3a2fa0', '#7b6df2', '#3a2fa0'], top: '#8778f5', inner: '#7466ee', ins: '#ecedf1', ink: '#ffffff' },
};
function shadow(ctx, x, y, rx, ry, a = 0.55, blur = 14) {
  ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.fillStyle = `rgba(0,0,0,${a})`;
  ctx.beginPath(); ctx.ellipse(x + 10, y + 8, rx, ry, 0, 0, 6.283); ctx.fill(); ctx.restore();
}
// фишка: (x, y) — точка касания стола, r — радиус, h — толщина
function chipOne(ctx, x, y, r, h, kind, label) {
  const c = CHIP[kind], ry = r * K;
  // бок
  const sg = ctx.createLinearGradient(x - r, 0, x + r, 0);
  sg.addColorStop(0, c.side[0]); sg.addColorStop(0.42, c.side[1]); sg.addColorStop(1, c.side[2]);
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.moveTo(x - r, y - h); ctx.lineTo(x - r, y); ctx.ellipse(x, y, r, ry, 0, Math.PI, 0, true); ctx.lineTo(x + r, y - h); ctx.closePath(); ctx.fill();
  // полоски на боку
  ctx.save(); ctx.beginPath(); ctx.moveTo(x - r, y - h); ctx.lineTo(x - r, y); ctx.ellipse(x, y, r, ry, 0, Math.PI, 0, true); ctx.lineTo(x + r, y - h); ctx.closePath(); ctx.clip();
  ctx.fillStyle = c.ins;
  for (let i = 0; i < 6; i++) { const a = Math.PI * (0.12 + i * 0.16); const sx = x - r * Math.cos(a); ctx.globalAlpha = 0.85 * Math.sin(a); ctx.fillRect(sx - r * 0.06 * Math.sin(a), y - h, r * 0.12 * Math.sin(a), h + ry); }
  ctx.restore();
  // верх
  const ty = y - h;
  ctx.save(); ctx.translate(x, ty); ctx.scale(1, K);
  ctx.fillStyle = c.top; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  ctx.fillStyle = c.ins;
  for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate((i * Math.PI) / 4 + 0.2); ctx.fillRect(-r * 0.09, -r, r * 0.18, r * 0.2); ctx.restore(); }
  ctx.fillStyle = c.inner; ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, 6.283); ctx.fill();
  ctx.strokeStyle = rgba(c.ink === '#ffffff' ? '#ffffff' : '#000000', 0.18); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, 6.283); ctx.stroke();
  if (label) text(ctx, label, 0, r * 0.2, { size: r * 0.52, w: 500, color: c.ink, align: 'center' });
  ctx.restore();
}
function stack(ctx, x, y, n, r, kind, label, h = 12) {
  if (n <= 0) return;
  shadow(ctx, x, y, r * 1.05, r * K * 1.05 + 4);
  for (let i = 0; i < n; i++) chipOne(ctx, x + Math.sin(i * 7.1) * 1.6, y - i * h, r, h, kind, i === n - 1 ? label : null);
}
// карта, лежащая на столе: (x, y) центр, rot — поворот на плоскости, lift — подъём над столом
function card(ctx, x, y, w, h, rot, face, lift = 0, alpha = 1, sq = K) {
  ctx.save(); ctx.globalAlpha *= alpha;
  // тень
  ctx.save(); ctx.filter = `blur(${10 + lift * 0.5}px)`; ctx.fillStyle = `rgba(0,0,0,${0.55 - lift * 0.004})`;
  ctx.translate(x + 8 + lift * 0.4, y + 8 + lift * 0.3); ctx.scale(1, K); ctx.rotate(rot); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 16); ctx.fill(); ctx.restore();
  ctx.translate(x, y - lift); ctx.scale(1, sq); ctx.rotate(rot);
  if (face === 'back') {
    const bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); bg.addColorStop(0, '#3a3b44'); bg.addColorStop(1, '#25262c');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(236,237,241,.28)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 10); ctx.stroke();
    // узор: шевроны клином, как в сцене «Возможности» на сайте
    ctx.fillStyle = 'rgba(236,237,241,.16)';
    for (let iy = -3; iy <= 3; iy++) for (let ix = -2; ix <= 2; ix++) {
      const cx = ix * (w / 5.2), cy = iy * (h / 7.4); ctx.beginPath(); ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 8, cy + 7); ctx.lineTo(cx, cy + 3); ctx.lineTo(cx - 8, cy + 7); ctx.closePath(); ctx.fill();
    }
  } else {
    const gr = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    gr.addColorStop(0, '#f3f3f7'); gr.addColorStop(1, '#d6d7e0');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 16); ctx.fill();
    face(ctx, w, h);
  }
  ctx.restore();
}
function mitre(ctx, x, y, s, col) {
  // митра анфас: стрельчатая арка, вертикальная и нижняя ленты, две ленты-лопасти снизу
  ctx.save(); ctx.translate(x, y);
  const arch = () => { ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.5); ctx.lineTo(-s * 0.42, -s * 0.05); ctx.quadraticCurveTo(-s * 0.4, -s * 0.62, 0, -s * 0.92); ctx.quadraticCurveTo(s * 0.4, -s * 0.62, s * 0.42, -s * 0.05); ctx.lineTo(s * 0.42, s * 0.5); ctx.closePath(); };
  const gr = ctx.createLinearGradient(0, -s, 0, s * 0.5); gr.addColorStop(0, '#a193ff'); gr.addColorStop(1, col);
  ctx.fillStyle = gr; arch(); ctx.fill();
  ctx.save(); arch(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(-s * 0.07, -s, s * 0.14, s * 1.6); ctx.fillRect(-s * 0.5, s * 0.3, s, s * 0.12);
  ctx.restore();
  ctx.fillStyle = col; ctx.fillRect(-s * 0.3, s * 0.5, s * 0.12, s * 0.34); ctx.fillRect(s * 0.18, s * 0.5, s * 0.12, s * 0.34);
  ctx.restore();
}
function tile(ctx, x, y, s, ch, hot, glow = 1) {
  const d = 16;
  shadow(ctx, x, y + 6, s * 0.56, s * K * 0.5, 0.5, 10);
  ctx.save();
  // торец
  ctx.fillStyle = hot ? '#3d32a8' : '#8b8c97';
  ctx.beginPath(); ctx.roundRect(x - s / 2, y - (s * K) / 2, s, (s * K) + d, 14); ctx.fill();
  // верх
  const tg = ctx.createLinearGradient(x - s / 2, y - s / 2, x + s / 2, y + s / 2);
  if (hot) { tg.addColorStop(0, '#a193ff'); tg.addColorStop(1, '#6e5ff0'); } else { tg.addColorStop(0, '#f1f2f6'); tg.addColorStop(1, '#c9cad6'); }
  ctx.fillStyle = tg;
  if (hot) { ctx.shadowColor = C.sig; ctx.shadowBlur = 40 * glow; }
  ctx.beginPath(); ctx.roundRect(x - s / 2, y - (s * K) / 2, s, s * K, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.translate(x, y); ctx.scale(1, K);
  text(ctx, ch, 0, s * 0.27, { size: s * 0.72, w: 500, color: hot ? '#ffffff' : '#24252b', align: 'center' });
  ctx.restore();
}
function tag(ctx, x, y, rot, label, fromX, fromY) {
  // ценник на нитке
  ctx.save(); ctx.strokeStyle = 'rgba(236,237,241,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.quadraticCurveTo((fromX + x) / 2, Math.max(fromY, y) + 40, x - 70, y - 4); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.save(); ctx.filter = 'blur(8px)'; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.translate(8, 10);
  ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(-56, -44); ctx.lineTo(100, -44); ctx.lineTo(100, 44); ctx.lineTo(-56, 44); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#ecedf1';
  ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(-56, -44); ctx.lineTo(100, -44); ctx.lineTo(100, 44); ctx.lineTo(-56, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c1d23'; ctx.beginPath(); ctx.arc(-62, 0, 8, 0, 6.283); ctx.fill();
  text(ctx, label, 22, 24, { size: 66, w: 500, color: '#1c1d23', align: 'center' });
  ctx.restore();
}
const watermark = (ctx) => logoRow(ctx, 64, 132, 1.9, 0.85);
function finish(ctx, frame, cap, k) {
  vignette(ctx, 0.45);
  if (cap) captions(ctx, cap, k, 1430);
  grain(ctx, frame, 0.06);
}
const head = (ctx, t, t0, fn) => { const k = E.out(seg(t, t0, t0 + 0.45)); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.translate(0, 24 * (1 - k)); fn(); ctx.restore(); };

// ── сцены ──────────────────────────────────────────────────────
function hook(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  head(ctx, t, 0.1, () => text(ctx, '$4 000', W / 2, 400, { size: 100, w: 500, color: C.t2, align: 'center' }));
  if (t > 0.7) {
    const kc = siteEase(seg(t, 0.7, 2.3)), done = seg(t, 2.25, 2.6);
    text(ctx, money(lerp(4000, 250000, kc)), W / 2, 590, { size: 190 + 12 * Math.sin(Math.PI * done), w: 500, color: C.t1, align: 'center', shadow: done > 0 ? rgba(C.sig, 0.55 * done) : null, blur: 50 });
  }
  // ставка: 4 серебряные фишки
  const ks = E.back(seg(t, 0.15, 0.6));
  stack(ctx, 220, 1210 + 30 * (1 - ks), 4, 78, 'silver', '1000', 13);
  // выигрыш: башни фиолетовых фишек растут вместе со счётчиком
  const kc = siteEase(seg(t, 0.7, 2.3));
  const towers = [[470, 940], [600, 950], [730, 945], [860, 955], [985, 960], [430, 1110], [565, 1120], [700, 1115], [835, 1125], [965, 1130]];
  towers.forEach(([x, y], i) => {
    const n = Math.round(clamp(kc * 10 - i * 0.6 + 1, 0, 1) * 25 * clamp(kc * 1.6, 0, 1));
    stack(ctx, x, y, n, 58, i % 3 === 1 ? 'silver' : 'vio', null, 10);
  });
  finish(ctx, frame, 'И забрал четверть миллиона.', seg(t, 1.0, 3.4));
}

function contract(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  head(ctx, t, 1.2, () => rich(ctx, [['2¢', C.t1], ['  =  ', C.t3], ['2%', C.sig]], W / 2, 520, { size: 150, w: 500, align: 'center' }));
  const kc = E.out(seg(t, 0, 0.5));
  card(ctx, 540, 900 + 40 * (1 - kc), 430, 560, -0.05, (g, w, h) => {
    text(g, 'КОНТРАКТ', -w / 2 + 40, -h / 2 + 64, { f: 'Golos Text', size: 24, w: 600, color: '#6d6e78', ls: 5 });
    text(g, 'Событие', -w / 2 + 40, -h / 2 + 140, { size: 58, w: 500, color: '#1c1d23' });
    text(g, 'случится?', -w / 2 + 40, -h / 2 + 205, { size: 58, w: 500, color: '#1c1d23' });
    g.fillStyle = 'rgba(28,29,35,.15)'; g.fillRect(-w / 2 + 40, -h / 2 + 250, w - 80, 2);
    text(g, 'Да', -w / 2 + 40, -h / 2 + 330, { f: 'Golos Text', size: 38, w: 600, color: '#5b4ce6' });
    text(g, '$1', w / 2 - 40, -h / 2 + 330, { size: 52, w: 500, color: '#1c1d23', align: 'right' });
    text(g, 'Нет', -w / 2 + 40, -h / 2 + 410, { f: 'Golos Text', size: 38, w: 600, color: '#6d6e78' });
    text(g, '$0', w / 2 - 40, -h / 2 + 410, { size: 52, w: 500, color: '#6d6e78', align: 'right' });
  }, 0, kc);
  const k1 = E.back(seg(t, 0.4, 0.8)), k2 = E.back(seg(t, 0.55, 0.95));
  if (k1 > 0) stack(ctx, 250, 1215 - 20 * (1 - k1), 3, 82, 'vio', '$1', 13);
  if (k2 > 0) stack(ctx, 835, 1225 - 20 * (1 - k2), 1, 82, 'graph', '$0', 13);
  const kt = E.back(seg(t, 0.9, 1.3));
  if (kt > 0) { ctx.save(); ctx.globalAlpha = clamp(kt); tag(ctx, 800, 760 + 20 * (1 - kt), 0.18, '2¢', 700, 700); ctx.restore(); }
  finish(ctx, frame, 'Стоит два цента — значит, рынок думает, что шанс 2%.', seg(t, 0.2, 2.9));
}

function pope(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  head(ctx, t, 0.3, () => {
    text(ctx, 'ШАНСЫ НА ПРЕВО', W / 2, 350, { f: 'Golos Text', size: 30, w: 500, color: C.t2, align: 'center', ls: 6 });
    rich(ctx, [['250', C.t1], [' : ', C.t3], ['1', C.sig]], W / 2, 560, { size: 220, w: 500, align: 'center' });
  });
  // кардиналы — карты рубашкой вверх; Domer отсеивает лишних, одна карта переворачивается
  const r = rng(9);
  const kf = E.inOut(seg(t, 0.2, 1.6));
  for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
    const i = row * 5 + col, keep = i === 7;
    const x0 = 160 + col * 190, y0 = 830 + row * 150;
    const out = !keep && r() < 0.75;
    const dx = out ? (x0 < 540 ? -1 : 1) * 120 * kf : 0;
    if (keep) continue;
    card(ctx, x0 + dx, y0 + (out ? 30 * kf : 0), 160, 230, (r() - 0.5) * 0.16, 'back', 0, out ? 1 - 0.55 * kf : 1);
  }
  const kp = E.out(seg(t, 1.0, 1.7));
  card(ctx, 540, 1010 - 10 * kp, lerp(160, 300, kp), lerp(230, 420, kp), lerp(0.04, -0.06, kp), kp < 0.5 ? 'back' : (g, w, h) => {
    mitre(g, 0, -h * 0.08, w * 0.5, '#6e5ff0');
    text(g, 'ПРЕВО', 0, h * 0.3, { size: w * 0.17, w: 500, color: '#1c1d23', align: 'center', ls: 2 });
    text(g, '250:1', -w / 2 + 22, -h / 2 + 40, { size: 26, w: 500, color: '#6d6e78' });
  }, 40 * Math.sin(Math.PI * kp) + 18 * kp, 1, lerp(K, 0.9, kp));
  finish(ctx, frame, 'На кардинала Роберта Прево дают 250 к одному.', seg(t, 0.1, 2.9));
}

function vance(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const glow = E.out(seg(t, 1.0, 1.4));
  head(ctx, t, 1.3, () => text(ctx, 'ВСЕГО ДВЕ БУКВЫ', W / 2, 520, { f: 'Golos Text', size: 34, w: 500, color: C.t2, align: 'center', ls: 7 }));
  const s = 158, gap = 20;
  [['PENCE', 860], ['VANCE', 1110]].forEach(([word, y], ri) => {
    for (let i = 0; i < 5; i++) {
      const k = E.back(seg(t, 0.1 + ri * 0.25 + i * 0.06, 0.5 + ri * 0.25 + i * 0.06));
      if (k <= 0) continue;
      const x = W / 2 + (i - 2) * (s + gap) + Math.sin(i * 3 + ri) * 3;
      const hot = ri === 1 && i < 2 && glow > 0;
      ctx.save(); ctx.globalAlpha = clamp(k) * (ri === 0 && i < 2 ? 0.55 : 1);
      tile(ctx, x, y - 30 * (1 - k), s, word[i], hot, glow);
      ctx.restore();
    }
  });
  finish(ctx, frame, 'Пенса, всего двумя буквами.', seg(t, 0.2, 2.8));
}

function outro(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0);
  ctx.fillStyle = 'rgba(8,9,11,.45)'; ctx.fillRect(0, 0, W, H);
  stack(ctx, 200, 1260, 3, 70, 'silver', null, 12);
  stack(ctx, 330, 1300, 6, 70, 'vio', null, 12);
  stack(ctx, 880, 1270, 4, 70, 'graph', null, 12);
  logoIntro(ctx, t, W / 2, 600, 3.1);
  const ku = E.out(seg(t, 1.5, 2.0));
  text(ctx, 'armadacommunity.com', W / 2, 1085, { f: 'Golos Text', size: 44, w: 500, color: C.t2, align: 'center', alpha: ku });
  finish(ctx, frame, 'Ссылка — в описании.', seg(t, 1.2, 2.8));
}

export async function init() { makeBg(); }
export const SCENES = [
  { id: 'hook', dur: 3.6, key: 2.75, draw: hook },
  { id: 'contract', dur: 3.0, key: 2.6, draw: contract },
  { id: 'pope', dur: 3.0, key: 2.5, draw: pope },
  { id: 'vance', dur: 3.0, key: 2.4, draw: vance },
  { id: 'outro', dur: 3.0, key: 2.6, draw: outro },
];

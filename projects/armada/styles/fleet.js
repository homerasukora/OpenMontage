// Стиль A «ФЛОТ»: 2.5D-мир первого экрана сайта — столб света, туман над водой, флот планеров клином.
// Каждый планер — это знак Armada в объёме (контур граней и ромб — из SVG логотипа).
// Маскот «Скаут» — флагманский планер в цветах знака; ромб-ядро пульсирует в такт голосу, инверсионный след рисует
// подчёркивания, стрелки и графики.
import { W, H, C, clamp, lerp, seg, E, siteEase, rng, rgba, text, measure, rich, grain, vignette, captions, logoRow, logoIntro, money } from './common.js';

const F = 1500;
const mkCam = (o = {}) => ({ x: 0, y: 2.6, z: 0, hy: 600, cx: W / 2, ...o });
const proj = (p, cm) => { const dz = Math.max(0.05, p[2] - cm.z); return [cm.cx + (F * (p[0] - cm.x)) / dz, cm.hy - (F * (p[1] - cm.y)) / dz, dz]; };
const unproj = (sx, sy, z, cm) => [cm.x + ((sx - cm.cx) * (z - cm.z)) / F, cm.y - ((sy - cm.hy) * (z - cm.z)) / F, z];

// ── планер из контура знака: (x,y) логотипа → (X, Z) крыла; центральное ребро приподнято ──
const DZ = 0.12;
const GP = {
  N: [0, 0.03, 1.0 + DZ], K: [0, 0.17, -0.26 + DZ],
  L1: [-0.783, -0.05, -1.0 + DZ], L2: [-1.0, -0.05, -0.87 + DZ],
  R1: [0.783, -0.05, -1.0 + DZ], R2: [1.0, -0.05, -0.87 + DZ],
};
const FACES = [
  { side: 'l', v: ['N', 'K', 'L1'] }, { side: 'l', v: ['N', 'L1', 'L2'] },
  { side: 'r', v: ['N', 'R2', 'R1'] }, { side: 'r', v: ['N', 'R1', 'K'] },
];
const DIA = [[0, 0.07, -0.435 + DZ], [0.217, 0.03, -0.652 + DZ], [0, 0.07, -0.87 + DZ], [-0.217, 0.03, -0.652 + DZ]];
const LIGHT = (() => { const v = [-0.45, 1, 0.3], n = Math.hypot(...v); return v.map((x) => x / n); })();

function rot(p, yaw, pitch, roll) {
  let [x, y, z] = p, c, s;
  c = Math.cos(roll); s = Math.sin(roll); [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(pitch); s = Math.sin(pitch); [y, z] = [y * c + z * s, -y * s + z * c];
  c = Math.cos(yaw); s = Math.sin(yaw); [x, z] = [x * c + z * s, -x * s + z * c];
  return [x, y, z];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const mix = (h1, h2, k) => {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const r = Math.round(lerp(a >> 16, b >> 16, k)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, k)), bl = Math.round(lerp(a & 255, b & 255, k));
  return `rgb(${r},${g},${bl})`;
};

// g: { pos, yaw, pitch, roll, s, kind: 'fleet'|'lead'|'lone'|'scout', alpha, core }
function glider(ctx, cm, g) {
  const { pos, yaw = 0, pitch = 0, roll = 0, s = 1, kind = 'fleet', alpha = 1, core = 1 } = g;
  const W3 = {}, P2 = {};
  for (const k in GP) { const r = rot(GP[k], yaw, pitch, roll); W3[k] = [pos[0] + r[0] * s, pos[1] + r[1] * s, pos[2] + r[2] * s]; P2[k] = proj(W3[k], cm); }
  const up = rot([0, 1, 0], yaw, pitch, roll);
  const camP = [cm.x, cm.y, cm.z];
  const faces = FACES.map((f) => {
    const [a, b, c] = f.v.map((k) => W3[k]);
    let n = norm(cross(sub(b, a), sub(c, a)));
    if (dot(n, up) < 0) n = n.map((x) => -x);
    const ctr = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const top = dot(n, sub(ctr, camP)) < 0;
    const k = Math.max(0, dot(n, LIGHT));
    return { ...f, n, top, k, depth: ctr[2] };
  }).sort((p, q) => q.depth - p.depth);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.lineJoin = 'round';
  for (const f of faces) {
    const pts = f.v.map((k) => P2[k]);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.closePath();
    let fill;
    if (kind === 'scout' && f.top) {
      // грани знака: слева g1 (белый → серебро → лаванда), справа g2 (лаванда → фиолет)
      const tip = f.side === 'l' ? P2.L2 : P2.R2, nose = P2.N;
      const gr = ctx.createLinearGradient(nose[0], nose[1], tip[0], tip[1]);
      const b = 0.62 + 0.38 * f.k;
      if (f.side === 'l') { gr.addColorStop(0, mix('#000000', '#FFFFFF', b)); gr.addColorStop(0.5, mix('#000000', '#C9CAD6', b)); gr.addColorStop(1, mix('#000000', '#ADA8F0', b)); }
      else { gr.addColorStop(0, mix('#000000', '#ADA8F0', b)); gr.addColorStop(1, mix('#000000', '#6E5FF0', b)); }
      fill = gr;
    } else if (f.top) {
      const base = kind === 'lone' ? ['#3a3b42', '#f1f2f7'] : kind === 'lead' ? ['#211f30', '#9d93e6'] : ['#18191d', '#8e8f9a'];
      fill = mix(base[0], base[1], 0.08 + 0.92 * f.k);
    } else {
      fill = kind === 'scout' ? '#241f3d' : '#16171b';
    }
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineWidth = 1;
    ctx.fill(); ctx.stroke();
  }
  // кромка света по переднему ребру
  const eN = P2.N, eK = P2.K;
  ctx.strokeStyle = kind === 'scout' ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.18)';
  ctx.lineWidth = kind === 'scout' ? 2 : 1;
  ctx.beginPath(); ctx.moveTo(eN[0], eN[1]); ctx.lineTo(eK[0], eK[1]); ctx.stroke();
  // ромб
  const dp = DIA.map((p) => { const r = rot(p, yaw, pitch, roll); return proj([pos[0] + r[0] * s, pos[1] + r[1] * s, pos[2] + r[2] * s], cm); });
  ctx.beginPath(); dp.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  if (kind === 'scout') {
    const cx = (dp[0][0] + dp[2][0]) / 2, cy = (dp[0][1] + dp[2][1]) / 2, rr = Math.hypot(dp[1][0] - dp[3][0], dp[1][1] - dp[3][1]);
    const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr * 2.6);
    gl.addColorStop(0, `rgba(161,147,255,${0.55 * core})`); gl.addColorStop(1, 'rgba(161,147,255,0)');
    ctx.save(); ctx.fillStyle = gl; ctx.fillRect(cx - rr * 3, cy - rr * 3, rr * 6, rr * 6); ctx.restore();
    ctx.shadowColor = C.sig; ctx.shadowBlur = 18 * core; ctx.fillStyle = mix('#7d70f0', '#e9e6ff', 0.25 + 0.6 * core);
  } else ctx.fillStyle = kind === 'lone' ? '#cfd0da' : '#4a4b53';
  ctx.fill();
  ctx.restore();
  return P2;
}

// ── фон: столб света, дымка, вода с бликами (статичная часть — заранее) ──
const BG = {};
function makeBg(key, { bx = W / 2, hy = 660, beam = 1, dark = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let lg = g.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, mix('#3d3e44', '#141519', dark)); lg.addColorStop(0.34, mix('#2c2d32', '#111216', dark)); lg.addColorStop(1, '#0f1013');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.filter = 'blur(70px)';
  let bgr = g.createLinearGradient(0, -200, 0, hy + 80);
  bgr.addColorStop(0, `rgba(222,223,236,${0.95 * beam})`); bgr.addColorStop(0.6, `rgba(178,179,194,${0.6 * beam})`); bgr.addColorStop(1, `rgba(150,151,166,${0.32 * beam})`);
  g.fillStyle = bgr;
  g.beginPath(); g.moveTo(bx - 160, -250); g.lineTo(bx + 160, -250); g.lineTo(bx + 310, hy + 80); g.lineTo(bx - 310, hy + 80); g.closePath(); g.fill();
  // ядро столба
  bgr = g.createLinearGradient(0, -200, 0, hy);
  bgr.addColorStop(0, `rgba(240,240,250,${0.55 * beam})`); bgr.addColorStop(1, `rgba(200,200,215,${0.05 * beam})`);
  g.fillStyle = bgr;
  g.beginPath(); g.moveTo(bx - 70, -250); g.lineTo(bx + 70, -250); g.lineTo(bx + 150, hy); g.lineTo(bx - 150, hy); g.closePath(); g.fill();
  // отражение столба на воде
  bgr = g.createLinearGradient(0, hy, 0, H);
  bgr.addColorStop(0, `rgba(170,171,186,${0.34 * beam})`); bgr.addColorStop(1, `rgba(120,121,135,${0.1 * beam})`);
  g.fillStyle = bgr;
  g.beginPath(); g.moveTo(bx - 300, hy + 20); g.lineTo(bx + 300, hy + 20); g.lineTo(bx + 360, H); g.lineTo(bx - 360, H); g.closePath(); g.fill();
  // дымка горизонта
  g.filter = 'blur(40px)';
  g.fillStyle = `rgba(150,151,165,${0.16 * beam})`; g.fillRect(-100, hy - 40, W + 200, 90);
  g.filter = 'none';
  BG[key] = c;
}
const STREAKS = (() => { const r = rng(11); return Array.from({ length: 260 }, () => ({ x: (r() + r() + r() - 1.5) * 9, z0: r(), len: 0.4 + r() * 2.2, a: 0.4 + r() * 0.6 })); })();
function water(ctx, cm, t, { bx = W / 2, speed = 3.2, beam = 1, wy = -1.4 } = {}) {
  ctx.save();
  for (const s of STREAKS) {
    const z = 4 + ((((s.z0 * 56 - t * speed) % 56) + 56) % 56);
    const xw = s.x + (bx - W / 2) * z / F * 0.6;
    const [sx, sy] = proj([xw, wy, z], cm);
    const len = (F * s.len) / z, th = Math.max(1, (F * 0.022) / z);
    const near = Math.exp(-Math.pow((sx - bx) / 260, 2));
    const fade = seg(z, 56, 40) * seg(z, 4, 7);
    const a = (0.05 + 0.6 * near * beam) * s.a * fade;
    if (a < 0.01 || sy < cm.hy) continue;
    const gr = ctx.createLinearGradient(sx - len / 2, 0, sx + len / 2, 0);
    gr.addColorStop(0, 'rgba(230,231,240,0)'); gr.addColorStop(0.5, `rgba(230,231,240,${a})`); gr.addColorStop(1, 'rgba(230,231,240,0)');
    ctx.fillStyle = gr; ctx.fillRect(sx - len / 2, sy - th / 2, len, th);
  }
  ctx.restore();
}
function vFormation(ctx, cm, t, { apexZ = 22, n = 6, s = 0.9, spread = 1.7, back = 2.4, x0 = 0, y0 = 0, yaw = 0, pitch = 0.5, alpha = 1, lead = true, skipApex = false } = {}) {
  const list = [];
  for (let k = n; k >= 0; k--) for (const sgn of k ? [-1, 1] : [0]) {
    if (k === 0 && skipApex) continue;
    const bob = Math.sin(t * 1.3 + k * 0.9 + sgn) * 0.05;
    const lx = sgn * spread * k, lz = -back * k;
    const wx = x0 + lx * Math.cos(yaw) + lz * Math.sin(yaw), wz = apexZ - lx * Math.sin(yaw) + lz * Math.cos(yaw);
    list.push({ pos: [wx, y0 - 0.02 * k + bob, wz], yaw, pitch, roll: Math.sin(t * 0.9 + k) * 0.04, s, kind: k === 0 && lead ? 'lead' : 'fleet', alpha });
  }
  list.sort((a, b) => b.pos[2] - a.pos[2]).forEach((g) => glider(ctx, cm, g));
}
// инверсионный след маскота: точки в экранных координатах
function trail(ctx, pts, { w = 10, glow = 1 } = {}) {
  if (pts.length < 2) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = C.sig; ctx.shadowBlur = 26 * glow;
  for (let i = 1; i < pts.length; i++) {
    const k = i / (pts.length - 1);
    ctx.strokeStyle = `rgba(161,147,255,${0.15 + 0.85 * k})`;
    ctx.lineWidth = w * (0.35 + 0.65 * k);
    ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
  }
  ctx.restore();
}
const watermark = (ctx, a = 0.85) => logoRow(ctx, 64, 132, 1.9, a);
// «голос»: псевдоогибающая для пульса ядра
const voice = (t) => 0.55 + 0.45 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1));
function finish(ctx, frame, cap, k) {
  vignette(ctx, 0.5);
  if (cap) captions(ctx, cap, k, 1430);
  grain(ctx, frame, 0.07);
}

// ── сцены ──────────────────────────────────────────────────────
const camHook = mkCam();
function hook(ctx, t, frame) {
  const cm = camHook;
  ctx.drawImage(BG.full, 0, 0);
  water(ctx, cm, t);
  vFormation(ctx, cm, t, { apexZ: 34 });
  watermark(ctx);
  // «$4 000» → счётчик «$250 000»
  const a1 = E.out(seg(t, 0.1, 0.6));
  text(ctx, '$4 000', W / 2, 1000 + 20 * (1 - a1), { size: 104, w: 500, color: C.t2, align: 'center', alpha: a1 });
  // стрелка вниз, тонкая
  const a2 = E.out(seg(t, 0.5, 0.9));
  if (a2 > 0) {
    ctx.save(); ctx.globalAlpha = a2; ctx.strokeStyle = C.t3; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W / 2, 1036); ctx.lineTo(W / 2, 1036 + 44 * a2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2 - 14, 1066); ctx.lineTo(W / 2, 1082); ctx.lineTo(W / 2 + 14, 1066); ctx.stroke(); ctx.restore();
  }
  const kc = siteEase(seg(t, 0.7, 2.3));
  if (t > 0.7) {
    const v = lerp(4000, 250000, kc);
    const done = seg(t, 2.25, 2.6);
    const sz = 196 + 14 * Math.sin(Math.PI * done);
    text(ctx, money(v), W / 2, 1250, { size: sz, w: 500, color: C.t1, align: 'center', shadow: done > 0 ? rgba(C.sig, 0.6 * done) : null, blur: 50 });
  }
  // Скаут проносится под суммой и оставляет подчёркивание
  const ks = seg(t, 2.25, 3.05);
  if (ks > 0) {
    const ww = measure(ctx, '$250 000', { size: 196, w: 500 });
    const xa = W / 2 - ww / 2 - 40, xb = W / 2 + ww / 2 + 30, yU = 1296;
    const path = (u) => [lerp(xa, xb, u), yU + 26 * Math.sin(Math.PI * u) - 40 * Math.pow(u, 3)];
    const u = E.inOut(ks);
    const pts = []; for (let i = 0; i <= 40; i++) pts.push(path((u * i) / 40));
    trail(ctx, pts, { w: 9 });
    const [sx, sy] = path(u), [px, py] = path(Math.max(0, u - 0.02));
    const ang = Math.atan2(sy - py, sx - px);
    const p = unproj(sx, sy, 5.2, cm);
    glider(ctx, cm, { pos: p, yaw: Math.PI / 2 - ang * 0.6, pitch: 0.35, roll: -0.5, s: 0.42, kind: 'scout', core: voice(t) });
  }
  finish(ctx, frame, 'И забрал четверть миллиона.', seg(t, 1.0, 3.4));
}

const camC = mkCam({ hy: 260, y: 1.6 });
function contract(ctx, t, frame) {
  const cm = mkCam({ hy: 660 });
  ctx.drawImage(BG.dim, 0, 0);
  water(ctx, cm, t, { beam: 0.7 });
  vFormation(ctx, cm, t, { apexZ: 44, alpha: 0.75, skipApex: true });
  watermark(ctx);
  // большой Скаут — «живой знак»: нос вверх, грани к камере
  const ka = E.out(seg(t, 0, 0.7));
  const hover = Math.sin(t * 1.6) * 0.05;
  const p = unproj(W / 2, 400 + 40 * (1 - ka), 4.2, camC);
  glider(ctx, camC, { pos: [p[0], p[1] + hover, p[2]], yaw: Math.sin(t * 0.9) * 0.08, pitch: 1.18, roll: Math.sin(t * 1.1) * 0.07, s: 0.56, kind: 'scout', core: voice(t), alpha: ka });
  // карточка контракта (стеклянная плашка сайта)
  const kc = E.out(seg(t, 0.25, 0.85));
  const x = 110, y = 700 + 30 * (1 - kc), w = 860, h = 400;
  ctx.save(); ctx.globalAlpha = kc;
  ctx.fillStyle = 'rgba(24,25,31,.86)'; ctx.strokeStyle = 'rgba(236,237,241,.14)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.fill(); ctx.stroke();
  text(ctx, 'КОНТРАКТ', x + 52, y + 74, { f: 'Golos Text', size: 26, w: 500, color: C.t3, ls: 5 });
  text(ctx, 'Событие случится?', x + 52, y + 156, { size: 64, w: 500, color: C.t1 });
  // два исхода
  const half = (w - 52 * 2 - 24) / 2;
  [['Да', '$1', true], ['Нет', '$0', false]].forEach(([lb, v, on], i) => {
    const bx = x + 52 + i * (half + 24), by = y + 210, bh = 150;
    const kk = E.out(seg(t, 0.6 + i * 0.15, 1.1 + i * 0.15));
    ctx.save(); ctx.globalAlpha *= kk;
    ctx.fillStyle = on ? 'rgba(161,147,255,.10)' : 'rgba(236,237,241,.04)';
    ctx.strokeStyle = on ? 'rgba(161,147,255,.55)' : 'rgba(236,237,241,.12)';
    ctx.beginPath(); ctx.roundRect(bx, by, half, bh, 20); ctx.fill(); ctx.stroke();
    text(ctx, lb, bx + 34, by + 58, { f: 'Golos Text', size: 30, w: 500, color: on ? C.sig : C.t3 });
    text(ctx, v, bx + 34, by + 122, { size: 64, w: 500, color: on ? C.t1 : C.t3 });
    ctx.restore();
  });
  ctx.restore();
  // цена = вероятность
  const kp = E.back(seg(t, 1.2, 1.7));
  if (kp > 0) {
    ctx.save(); ctx.globalAlpha = clamp(kp);
    rich(ctx, [['2¢', C.t1], ['  =  ', C.t3], ['2%', C.sig]], W / 2, 1285, { size: 150 * (0.85 + 0.15 * kp), w: 500, align: 'center' });
    ctx.restore();
  }
  finish(ctx, frame, 'Стоит два цента — значит, рынок думает, что шанс 2%.', seg(t, 0.2, 2.9));
}

function vatican(ctx, hy, chx) {
  // силуэт на горизонте: купол собора слева, капелла с трубой под столбом света
  ctx.save(); ctx.fillStyle = '#141519';
  const dy = hy - 6;
  ctx.fillRect(-10, dy - 10, W + 20, 18);
  const dx = chx - 400;
  ctx.fillRect(dx - 250, dy - 52, 500, 52);
  ctx.fillRect(dx - 92, dy - 120, 184, 70);
  ctx.beginPath(); ctx.ellipse(dx, dy - 118, 96, 104, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(dx - 14, dy - 252, 28, 36);
  ctx.beginPath(); ctx.moveTo(dx - 9, dy - 250); ctx.lineTo(dx, dy - 282); ctx.lineTo(dx + 9, dy - 250); ctx.fill();
  const c0 = chx - 150;
  ctx.beginPath(); ctx.moveTo(c0, dy); ctx.lineTo(c0, dy - 96); ctx.lineTo(c0 + 150, dy - 118); ctx.lineTo(c0 + 300, dy - 96); ctx.lineTo(c0 + 300, dy); ctx.fill();
  ctx.fillRect(chx - 7, dy - 160, 14, 48);
  ctx.restore();
  return [chx, dy - 160];
}
function pope(ctx, t, frame) {
  const cm = mkCam({ hy: 640, y: 1.6 });
  const bx = 700;
  ctx.drawImage(BG.smoke, 0, 0);
  water(ctx, cm, t, { bx, beam: 0.9 });
  const [sx0, sy0] = vatican(ctx, cm.hy, bx);
  // белый дым: клубы поднимаются из трубы и сливаются со светом
  ctx.save(); ctx.filter = 'blur(16px)';
  const r = rng(5);
  for (let i = 0; i < 34; i++) {
    const ph = (r() + t * 0.18) % 1, sx = sx0 + Math.sin(ph * 6 + i) * 26 * ph + ph * 40, sy = sy0 - 10 - ph * 560;
    const rad = 18 + ph * 110;
    ctx.fillStyle = `rgba(248,248,252,${0.75 * Math.pow(1 - ph, 1.2) * (0.55 + 0.45 * r())})`;
    ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 6.283); ctx.fill();
  }
  ctx.restore();
  // толпа уходит влево, прочь от света
  vFormation(ctx, cm, t, { apexZ: 26, x0: -6.5 - t * 0.5, yaw: -0.6, n: 5, alpha: 0.9, lead: false, s: 1.0 });
  // Domer — один планер поворачивает к дыму
  const kd = E.inOut(seg(t, 0, 2.6));
  const gp = [lerp(-1.2, 2.2, kd), 0.1 + 0.25 * kd, lerp(9, 18, kd)];
  const P = glider(ctx, cm, { pos: gp, yaw: lerp(-0.2, 0.55, kd), roll: lerp(0.1, -0.45, Math.sin(kd * Math.PI)), pitch: 0.55, s: 0.95, kind: 'lone' });
  // подпись
  const la = E.out(seg(t, 0.6, 1.1));
  const [nx, ny] = P.L2;
  ctx.save(); ctx.globalAlpha = la; ctx.strokeStyle = 'rgba(236,237,241,.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(nx - 8, ny + 8); ctx.lineTo(nx - 70, ny + 70); ctx.lineTo(nx - 190, ny + 70); ctx.stroke();
  text(ctx, 'DOMER', nx - 190, ny + 56, { f: 'Golos Text', size: 30, w: 600, color: C.t1, ls: 4 });
  ctx.restore();
  watermark(ctx);
  // 250 : 1
  const kn = E.back(seg(t, 0.25, 0.85));
  if (kn > 0) {
    ctx.save(); ctx.globalAlpha = clamp(kn);
    text(ctx, 'ШАНСЫ НА ПРЕВО', W / 2, 1060, { f: 'Golos Text', size: 30, w: 500, color: C.t2, align: 'center', ls: 6 });
    rich(ctx, [['250', C.t1], [' : ', C.t3], ['1', C.sig]], W / 2, 1275, { size: 230 * (0.9 + 0.1 * kn), w: 500, align: 'center' });
    ctx.restore();
  }
  finish(ctx, frame, 'На кардинала Роберта Прево дают 250 к одному.', seg(t, 0.1, 2.9));
}

function vance(ctx, t, frame) {
  const cm = mkCam({ hy: 560 });
  ctx.drawImage(BG.dim, 0, 0);
  water(ctx, cm, t, { beam: 0.6 });
  vFormation(ctx, cm, t, { apexZ: 50, alpha: 0.6, n: 5 });
  watermark(ctx);
  const size = 220, ls = 18;
  const rows = [['PENCE', 860, C.t3], ['VANCE', 1130, C.sig]];
  const glow = E.out(seg(t, 1.0, 1.4));
  rows.forEach(([word, y, hi], ri) => {
    const kr = E.out(seg(t, 0.1 + ri * 0.2, 0.6 + ri * 0.2));
    ctx.save(); ctx.font = `500 ${size}px "Jost"`; ctx.letterSpacing = `${ls}px`;
    const wTot = ctx.measureText(word).width - ls;
    let x = W / 2 - wTot / 2;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i], cw = ctx.measureText(ch).width;
      const diff = i < 2;
      const col = diff ? (glow > 0 ? hi : C.t1) : ri === 0 ? C.t2 : C.t1;
      text(ctx, ch, x, y + 40 * (1 - kr), { size, w: 500, color: col, alpha: kr * (ri === 0 && !diff ? 0.8 : 1), shadow: diff && ri === 1 ? rgba(C.sig, 0.8 * glow) : null, blur: 40 });
      x += cw;
    }
    ctx.restore();
  });
  // Скаут подчёркивает две буквы
  const ks = seg(t, 1.2, 2.2);
  if (ks > 0) {
    const ww = measure(ctx, 'VANCE', { size, w: 500, ls }) - ls;
    const xa = W / 2 - ww / 2 - 20, wVA = measure(ctx, 'VA', { size, w: 500, ls });
    const path = (u) => [xa + (wVA + 30) * u, 1176 + 18 * Math.sin(Math.PI * u)];
    const u = E.inOut(clamp(ks * 1.25));
    const pts = []; for (let i = 0; i <= 30; i++) pts.push(path((u * i) / 30));
    trail(ctx, pts, { w: 10 });
    const fly = seg(ks, 0.8, 1);
    const [sx0, sy0] = path(u), sx = sx0 + fly * 380, sy = sy0 - fly * 260;
    glider(ctx, cm, { pos: unproj(sx, sy, 5, cm), yaw: Math.PI / 2 - 0.3 - fly * 0.4, pitch: 0.3 + fly * 0.3, roll: -0.5, s: 0.4, kind: 'scout', core: voice(t) });
  }
  const kb = E.out(seg(t, 1.5, 1.9));
  text(ctx, 'ВСЕГО ДВЕ БУКВЫ', W / 2, 1290, { f: 'Golos Text', size: 30, w: 500, color: C.t2, align: 'center', ls: 6, alpha: kb });
  finish(ctx, frame, 'Пенса, всего двумя буквами.', seg(t, 0.2, 2.8));
}

function outro(ctx, t, frame) {
  const cm = mkCam({ hy: 1110 });
  ctx.drawImage(BG.outro, 0, 0);
  water(ctx, cm, t, { beam: 0.45, speed: 2 });
  vFormation(ctx, cm, t, { apexZ: 30, s: 0.8, alpha: 0.8 });
  logoIntro(ctx, t, W / 2, 600, 3.1);
  const ku = E.out(seg(t, 1.5, 2.0));
  text(ctx, 'armadacommunity.com', W / 2, 1085, { f: 'Golos Text', size: 44, w: 500, color: C.t2, align: 'center', alpha: ku });
  finish(ctx, frame, 'Ссылка — в описании.', seg(t, 1.2, 2.8));
}

export async function init() {
  makeBg('full', {});
  makeBg('dim', { beam: 0.62, dark: 0.35 });
  makeBg('smoke', { bx: 700, hy: 640, beam: 0.85, dark: 0.2 });
  makeBg('outro', { hy: 1110, beam: 0.42, dark: 0.75 });
}
export const SCENES = [
  { id: 'hook', dur: 3.6, key: 2.75, draw: hook },
  { id: 'contract', dur: 3.0, key: 2.6, draw: contract },
  { id: 'pope', dur: 3.0, key: 2.5, draw: pope },
  { id: 'vance', dur: 3.0, key: 2.0, draw: vance },
  { id: 'outro', dur: 3.0, key: 2.6, draw: outro },
];

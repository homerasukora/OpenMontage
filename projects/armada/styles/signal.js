// Стиль D «СИГНАЛ»: чистая кинетическая типографика и инфографика языком сайта — графит, гигантские цифры Jost,
// точки с ореолом и пунктир прогноза (как график объёма рынка), поле серых точек, где фиолетовая — то, что важно.
// Самый быстрый в производстве и самый «брендовый»; без персонажа.
import { W, H, C, clamp, lerp, seg, E, siteEase, rng, rgba, text, measure, rich, grain, vignette, captions, logoRow, logoIntro, money } from './common.js';

let BGc = null;
function makeBg() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = C.bg1; g.fillRect(0, 0, W, H);
  const rg = g.createRadialGradient(540, 760, 50, 540, 800, 1100);
  rg.addColorStop(0, 'rgba(161,147,255,.07)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  // сетка сайта: тонкие линии --line
  g.strokeStyle = 'rgba(236,237,241,.045)'; g.lineWidth = 1;
  for (let x = 90; x < W; x += 150) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
  for (let y = 60; y < H; y += 150) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
  BGc = c;
}
// точка как на графике сайта: белая/фиолетовая с ореолом
function dot(ctx, x, y, r, col, halo = 0.12, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = rgba(col, halo); ctx.beginPath(); ctx.arc(x, y, r * 2, 0, 6.283); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  ctx.restore();
}
const watermark = (ctx) => logoRow(ctx, 64, 132, 1.9, 0.85);
function finish(ctx, frame, cap, k) { vignette(ctx, 0.4); if (cap) captions(ctx, cap, k, 1430); grain(ctx, frame, 0.06); }
const pop = (t, t0, d = 0.45) => E.out(seg(t, t0, t0 + d));

function hook(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const A = [190, 1150], B = [900, 500];
  const curve = (u) => [lerp(A[0], B[0], u), A[1] - (A[1] - B[1]) * Math.pow(u, 3.2)];
  ctx.strokeStyle = 'rgba(236,237,241,.15)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(90, 1200); ctx.lineTo(990, 1200); ctx.stroke();
  // шум точек собирается в линию (сцена «Инструменты» с сайта)
  const kd = siteEase(seg(t, 0.6, 2.3));
  const r = rng(8);
  for (let i = 0; i < 46; i++) {
    const u = i / 45, [cx, cy] = curve(u), j = (r() - 0.5) * 380 * (1 - kd);
    dot(ctx, cx + (r() - 0.5) * 30 * (1 - kd), cy + j, 4, '#aaacb8', 0, 0.25 + 0.4 * kd);
  }
  // площадь и пунктир прогноза
  const n = Math.floor(80 * kd);
  if (n > 1) {
    ctx.save();
    const ag = ctx.createLinearGradient(0, B[1], 0, 1200); ag.addColorStop(0, 'rgba(236,237,241,.08)'); ag.addColorStop(1, 'rgba(236,237,241,0)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.moveTo(A[0], 1200);
    for (let i = 0; i <= n; i++) { const [x, y] = curve(i / 80); ctx.lineTo(x, y); }
    ctx.lineTo(curve(n / 80)[0], 1200); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.sig; ctx.lineWidth = 5; ctx.setLineDash([2, 12]); ctx.lineCap = 'round';
    ctx.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = curve(i / 80); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    ctx.restore();
  }
  const ka = pop(t, 0.1);
  dot(ctx, A[0], A[1], 12, C.t1, 0.1, ka);
  text(ctx, '$4 000', A[0] - 20, A[1] - 90, { size: 74, w: 500, alpha: ka });
  text(ctx, 'ставка', A[0] - 20, A[1] - 44, { f: 'Golos Text', size: 30, w: 400, color: C.t3, alpha: ka });
  const [hx, hy] = curve(kd);
  if (kd > 0) {
    const fin = seg(t, 2.25, 2.6);
    dot(ctx, hx, hy, 14 + 4 * Math.sin(Math.PI * fin), C.sig, 0.18);
    text(ctx, money(lerp(4000, 250000, kd)), 990, B[1] - 120, { size: 150, w: 500, color: C.sig, align: 'right', alpha: seg(t, 0.7, 1.0) });
    text(ctx, 'выигрыш', 990, B[1] - 66, { f: 'Golos Text', size: 30, w: 400, color: C.t3, align: 'right', alpha: seg(t, 0.7, 1.0) });
  }
  finish(ctx, frame, 'И забрал четверть миллиона.', seg(t, 1.0, 3.4));
}

function contract(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const kh = pop(t, 0);
  text(ctx, 'КОНТРАКТ  =  $1  =  100¢', W / 2, 330, { f: 'Golos Text', size: 34, w: 500, color: C.t2, align: 'center', ls: 5, alpha: kh });
  // 100 точек = 100 центов; две — фиолетовые: цена 2¢
  const x0 = 252, y0 = 430, st = 64;
  for (let i = 0; i < 100; i++) {
    const cx = x0 + (i % 10) * st, cy = y0 + Math.floor(i / 10) * st;
    const k = E.back(seg(t, 0.1 + ((i % 10) + Math.floor(i / 10)) * 0.025, 0.4 + ((i % 10) + Math.floor(i / 10)) * 0.025));
    if (k <= 0) continue;
    const hot = i < 2 && t > 1.0;
    dot(ctx, cx, cy, (hot ? 15 : 12) * clamp(k, 0, 1.3), hot ? C.sig : '#4a4b55', hot ? 0.22 : 0);
  }
  if (t > 1.0) {
    const kb = pop(t, 1.0, 0.35);
    ctx.save(); ctx.globalAlpha = kb; ctx.strokeStyle = C.sig; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x0 - 34, y0 - 34, st + 68, 68, 34); ctx.stroke(); ctx.restore();
  }
  const kp = E.back(seg(t, 1.3, 1.75));
  if (kp > 0) { ctx.save(); ctx.globalAlpha = clamp(kp); rich(ctx, [['2¢', C.t1], ['  =  ', C.t3], ['2%', C.sig]], W / 2, 1270, { size: 150 * (0.85 + 0.15 * kp), w: 500, align: 'center' }); ctx.restore(); }
  finish(ctx, frame, 'Стоит два цента — значит, рынок думает, что шанс 2%.', seg(t, 0.2, 2.9));
}

function pope(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const kh = E.back(seg(t, 0.1, 0.55));
  ctx.save(); ctx.globalAlpha = clamp(kh);
  rich(ctx, [['250', C.t1], [' : ', C.t3], ['1', C.sig]], W / 2, 470, { size: 230 * (0.9 + 0.1 * kh), w: 500, align: 'center' });
  ctx.restore();
  // 251 точка: 250 против одной
  const cols = 18, st = 46, x0 = W / 2 - ((cols - 1) * st) / 2, y0 = 600, hot = 6 * cols + 11;
  for (let i = 0; i < 251; i++) {
    const c = i % cols, r = Math.floor(i / cols), x = x0 + c * st, y = y0 + r * st;
    const k = E.out(seg(t, 0.2 + (c + r) * 0.03, 0.5 + (c + r) * 0.03));
    if (k <= 0) continue;
    if (i === hot && t > 1.4) continue;
    dot(ctx, x, y, 9 * k, '#3d3e47', 0);
  }
  if (t > 1.4) {
    const c = hot % cols, r = Math.floor(hot / cols), x = x0 + c * st, y = y0 + r * st;
    const kk = E.back(seg(t, 1.4, 1.8));
    dot(ctx, x, y, 16 * kk, C.sig, 0.25);
    const kl = pop(t, 1.7, 0.4);
    ctx.save(); ctx.globalAlpha = kl; ctx.strokeStyle = rgba(C.sig, 0.7); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 22, y - 22); ctx.lineTo(x + 70, y - 70); ctx.lineTo(x + 150, y - 70); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = kl; ctx.fillStyle = C.bg1; ctx.fillRect(x + 150, y - 106, 156, 68); ctx.restore();
    text(ctx, 'Прево', x + 160, y - 56, { size: 46, w: 500, color: C.sig, alpha: kl });
  }
  finish(ctx, frame, 'На кардинала Роберта Прево дают 250 к одному.', seg(t, 0.1, 2.9));
}

function vance(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0); watermark(ctx);
  const big = 260, ls = 10;
  ctx.save(); ctx.font = `500 ${big}px Jost`; ctx.letterSpacing = `${ls}px`;
  const ws = [...'VANCE'].map((ch) => ctx.measureText(ch).width);
  ctx.restore();
  const tot = ws.reduce((a, b) => a + b, 0) - ls;
  let x = W / 2 - tot / 2;
  const kv = pop(t, 0.5, 0.5), glow = E.out(seg(t, 1.0, 1.4));
  for (let i = 0; i < 5; i++) {
    const cx = x + (ws[i] - ls) / 2;
    // верхний ряд — PENCE, мельче и серым; две буквы зачёркнуты и «падают» вниз
    const k0 = pop(t, 0.05 + i * 0.05);
    const diff = i < 2;
    text(ctx, 'PENCE'[i], cx, 640, { size: 120, w: 500, color: diff ? C.t3 : C.t2, align: 'center', alpha: k0 * (diff ? 1 - 0.4 * glow : 0.7) });
    if (diff && glow > 0) {
      ctx.save(); ctx.strokeStyle = rgba(C.t2, glow); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 44, 600); ctx.lineTo(cx - 44 + 88 * glow, 600); ctx.stroke();
      ctx.strokeStyle = rgba(C.sig, 0.7 * glow); ctx.lineWidth = 2; ctx.setLineDash([2, 8]); ctx.beginPath(); ctx.moveTo(cx, 680); ctx.lineTo(cx, 680 + 70 * glow); ctx.stroke(); ctx.restore();
    }
    text(ctx, 'VANCE'[i], cx, 1000 + 40 * (1 - kv), { size: big, w: 500, color: diff ? (glow > 0 ? C.sig : C.t1) : C.t1, align: 'center', alpha: kv, shadow: diff ? rgba(C.sig, 0.6 * glow) : null, blur: 50 });
    x += ws[i];
  }
  text(ctx, 'ВСЕГО ДВЕ БУКВЫ', W / 2, 1160, { f: 'Golos Text', size: 32, w: 500, color: C.t2, align: 'center', ls: 7, alpha: pop(t, 1.5) });
  finish(ctx, frame, 'Пенса, всего двумя буквами.', seg(t, 0.2, 2.8));
}

function outro(ctx, t, frame) {
  ctx.drawImage(BGc, 0, 0);
  logoIntro(ctx, t, W / 2, 600, 3.1);
  text(ctx, 'armadacommunity.com', W / 2, 1085, { f: 'Golos Text', size: 44, w: 500, color: C.t2, align: 'center', alpha: pop(t, 1.5) });
  finish(ctx, frame, 'Ссылка — в описании.', seg(t, 1.2, 2.8));
}

export async function init() { makeBg(); }
export const SCENES = [
  { id: 'hook', dur: 3.6, key: 2.9, draw: hook },
  { id: 'contract', dur: 3.0, key: 2.6, draw: contract },
  { id: 'pope', dur: 3.0, key: 2.6, draw: pope },
  { id: 'vance', dur: 3.0, key: 2.6, draw: vance },
  { id: 'outro', dur: 3.0, key: 2.6, draw: outro },
];

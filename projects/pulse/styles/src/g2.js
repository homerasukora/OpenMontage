// Кадр 2 · РЫНОК (2.5D): карточка рынка как на сайте, разобранная на слои — тело, график, кнопки исходов висят на разной глубине.
// Камера почти фронтальная: всё ровно, глубину дают параллакс, тени, отражение и расфокус задних слоёв.
import { THREE, C, F, cv, txt, rr, rng, ECG, watermark, section, subs, grain } from './common.js';
import { panelBase, layer, glossFloor, glowPlane, siteLines } from './ui.js';

export const ENGINE = { bg: '#08090B', fov: 22 };
const FLOOR = -3.3, PX = 190;

function series(seed, n, end, vol = 0.05) {
  const R = rng(seed); let a = 0.3; const s = [];
  for (let i = 0; i <= n; i++) { a += (R() - 0.5) * vol + (end - a) * 0.02; a = Math.min(0.9, Math.max(0.1, a)); s.push(a); }
  s[n] = end; return s;
}
function cardBase() {
  const [c, g] = panelBase(1400, 880, 'Рынки');
  txt(g, 'Решение ФРС в сентябре?', 60, 180, { w: 600, size: 66, col: C.t1, track: -0.02 });
  txt(g, 'Объём $2.0M  ·  до 15 сен', 60, 836, { w: 400, size: 28, fam: F.text, col: C.t3 });
  const x0 = 60, x1 = 1220, yT = 300, yB = 740;
  g.setLineDash([3, 9]); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { const y = yT + (yB - yT) * k / 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); txt(g, `${100 - k * 25}%`, 1340, y + 9, { w: 400, size: 24, fam: F.text, col: C.t3, align: 'right' }); }
  g.setLineDash([]);
  return c;
}
function chartLayer() {
  const c = cv(1400, 880), g = c.getContext('2d');
  const x0 = 60, x1 = 1220, yT = 300, yB = 740, a = series(7, 150, 0.54, 0.055);
  const line = (s, col, lw, fill) => {
    g.beginPath(); s.forEach((v, i) => { const x = x0 + (x1 - x0) * i / (s.length - 1), y = yB - (yB - yT) * v; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
    if (fill) { g.lineTo(x1, yB); g.lineTo(x0, yB); g.closePath(); const gr = g.createLinearGradient(0, yT, 0, yB); gr.addColorStop(0, 'rgba(255,77,0,.30)'); gr.addColorStop(1, 'rgba(255,77,0,0)'); g.fillStyle = gr; g.fill(); }
  };
  line(a.map((v) => 1 - v), 'rgba(163,165,173,.75)', 5, false);
  line(a, '#FF4D00', 7, true);
  const yE = yB - (yB - yT) * 0.54; g.fillStyle = '#FFB089'; g.beginPath(); g.arc(x1, yE, 12, 0, 7); g.fill();
  return c;
}
function pill(label, price, hot) {
  const c = cv(520, 150), g = c.getContext('2d');
  if (hot) { const gr = g.createLinearGradient(0, 0, 520, 0); gr.addColorStop(0, '#FF4D00'); gr.addColorStop(1, '#FF6A1F'); g.fillStyle = gr; }
  else g.fillStyle = '#202126';
  rr(g, 0, 0, 520, 150, 34); g.fill();
  if (!hot) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; rr(g, 1.5, 1.5, 517, 147, 33); g.stroke(); }
  txt(g, label, 48, 98, { w: 600, size: 56, fam: F.disp, col: hot ? C.ink : C.t1, track: -0.02 });
  txt(g, price, 472, 98, { w: 700, size: 56, fam: F.disp, col: hot ? C.ink : C.t2, align: 'right', track: -0.02 });
  return c;
}
function ghost(title, rows) {
  const [c, g] = panelBase(900, 620, title, { glow: false });
  rows.forEach((v, i) => { const y = 170 + i * 100; g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, 44, y, 812, 38, 10); g.fill(); g.fillStyle = i ? 'rgba(255,255,255,.4)' : C.or; rr(g, 44, y, 812 * v, 38, 10); g.fill(); });
  return c;
}

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  scene.environment = env;
  glowPlane(scene, renderer, { x: 0.6, y: 0.4, z: -9, w: 30, h: 16, opacity: 0.8 });
  siteLines(scene, { z: -10.5 });
  // задний план: «призраки» других панелей в расфокусе
  const g1 = layer(scene, ghost('Скринер', [0.7, 0.45, 0.8, 0.3]), renderer, { x: -9.6, y: 1.6, z: -9.0, px: PX, body: true, bright: 0.55 });
  const g2 = layer(scene, ghost('Аналитика', [0.55, 0.35, 0.62, 0.25]), renderer, { x: 10.4, y: 0.9, z: -8.5, px: PX, body: true, bright: 0.55 });
  // светящаяся линия пульса между задним планом и карточкой
  const pts = [], yL = -0.6, zL = -3.6;
  pts.push(new THREE.Vector3(-20, yL, zL), new THREE.Vector3(-8.6 - 1.1, yL, zL));
  for (const [u, v] of ECG) pts.push(new THREE.Vector3(-8.6 + u * 1.1, yL - v * 1.2, zL));
  pts.push(new THREE.Vector3(20, yL, zL));
  const pc = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) pc.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(pc, 900, 0.028, 8, false), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(2.6), toneMapped: false })));
  // карточка: тело → график (+0.3) → кнопки исходов (+1.3)
  const card = layer(scene, cardBase(), renderer, { x: -0.6, y: 0.15, z: 0, px: PX, body: true, thick: 0.14 });
  const chart = layer(scene, chartLayer(), renderer, { x: -0.6, y: 0.15, z: 0.32, px: PX, bright: 1.0 });
  const yes = layer(scene, pill('Да', '54¢', true), renderer, { x: 2.0, y: -2.25, z: 1.1, px: PX, bright: 1.0 });
  const no = layer(scene, pill('Нет', '46¢', false), renderer, { x: 4.95, y: -2.25, z: 1.1, px: PX, bright: 1.0 });
  glossFloor(scene, [card, chart, yes, no, g1, g2], { y: FLOOR, center: [0, -1], warm: [1.0, -3], refl: 0.16 });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.8); top.position.set(-4, 10, 6); scene.add(top);
  const rim = new THREE.DirectionalLight(C.or, 5); rim.position.set(0, 3, -10); scene.add(rim);

  camera.position.set(1.6, 1.1, 24); camera.lookAt(0.6, -0.15, 0);
  const focus = camera.position.distanceTo(new THREE.Vector3(0.6, -0.5, 0.55));
  return {
    post: { focus, aperture: 260, maxBlur: 14, bloom: [0.6, 0.55, 0.92], vig: 0.55, ca: 0.9, tm: 0, lock: 1 },
    overlay(ctx) {
      watermark(ctx); section(ctx, '02 / Рынок');
      subs(ctx, ['Каждый', 'рынок', '—', 'вопрос', 'с', 'двумя', 'исходами'], 5);
      grain(ctx, 0.06);
    },
  };
}

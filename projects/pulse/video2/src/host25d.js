// Ведущий в 2.5D — три варианта на пробу (рисованная «марионетка» из плоских частей с шарнирами, как в cut-out анимации):
//   A «Вырезка»  — бумажный силуэт-аппликация: графит с зерном, голова в профиль, оранжевый контровой край, тени между слоями.
//   B «Визор»    — плоско-заливочный персонаж в худи с капюшоном; вместо лица чёрный визор, в нём бьётся оранжевая линия пульса.
//   C «Стекло»   — фигура из толстого стекла (экструдированные пластины), внутри головы светится линия пульса.
// API как у avatar(): root.userData.pose({ look, hands:[R,L] мир, point, open, nod, breath, yaw, tilt }); руки — 2D-IK в плоскости фигуры.
import { THREE, C, cv, tex, logoImg, ECG } from './fx.js';
import { glassM } from './kit.js';

const PX = 240;
const L1 = 1.85, L2 = 1.7, SH = [1.48, 2.62], NECK = 3.5;

// холст части в единицах мира (y вверх), опорная точка (0,0) — шарнир
function canvasPart(w, h, x0, y0) {
  const c = cv(Math.round(w * PX), Math.round(h * PX)), g = c.getContext('2d');
  g.setTransform(PX, 0, 0, -PX, -x0 * PX, (y0 + h) * PX);
  return [c, g];
}
const unit = (c, g, x0, y0, h) => g.setTransform(PX, 0, 0, -PX, -x0 * PX, (y0 + h) * PX);
function img(g, im, cx, cy, h) { const w = h * im.width / im.height; g.save(); g.translate(cx, cy); g.scale(1, -1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
function grain(g, W, H, k = 0.05, seed = 3) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < W * H / 40; i++) { const v = R() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${k * R()})`; g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2); }
  g.restore();
}
// часть: shape(g) заливает силуэт, fill(g) — материал, detail(g) — детали внутри, rim — контровой край (сдвиг силуэта)
function part({ w, h, x0, y0, shape, fill, detail, rim = [0.9, 0.45], rimW = 0.07, soft = 2, rimCol = '#E8692E' }) {
  const [S, sg] = canvasPart(w, h, x0, y0); sg.fillStyle = '#fff'; shape(sg);
  const [O, og] = canvasPart(w, h, x0, y0);
  fill(og, O.width, O.height);
  og.save(); og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = 'destination-in'; og.drawImage(S, 0, 0); og.restore();
  if (detail) { og.save(); og.globalCompositeOperation = 'source-atop'; detail(og); og.restore(); }
  // контровой край: силуэт минус он же, сдвинутый внутрь → серп по краю
  [[1, rim[0]], [-1, rim[1]]].forEach(([dir, a]) => {
    if (a <= 0) return;
    const R = cv(O.width, O.height), rg = R.getContext('2d');
    rg.drawImage(S, 0, 0); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(S, -dir * rimW * PX, rimW * PX * 0.35);
    rg.globalCompositeOperation = 'source-in'; rg.fillStyle = rimCol; rg.fillRect(0, 0, R.width, R.height);
    og.save(); og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = 'source-atop'; og.globalAlpha = a; if (soft) og.filter = `blur(${soft}px)`; og.drawImage(R, 0, 0); og.restore();
  });
  return { O, S, w, h, x0, y0 };
}
function planeOf(P, renderer, { basic = false, emi = 0.35 } = {}) {
  const t = tex(P.O, renderer);
  const geo = new THREE.PlaneGeometry(P.w, P.h); geo.translate(P.x0 + P.w / 2, P.y0 + P.h / 2, 0);
  const mat = basic ? new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4 })
    : new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, roughness: 0.9, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: emi, envMapIntensity: 0.2 });
  return new THREE.Mesh(geo, mat);
}
// тень слоя на слой позади (аппликация)
function shadowOf(P, renderer, o = 0.55) {
  const c = cv(P.S.width, P.S.height), g = c.getContext('2d'); g.filter = 'blur(6px)'; g.drawImage(P.S, 0, 0);
  g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  const geo = new THREE.PlaneGeometry(P.w, P.h); geo.translate(P.x0 + P.w / 2 + 0.07, P.y0 + P.h / 2 - 0.09, 0);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, opacity: o, depthWrite: false }));
}

// ── силуэты (общие для A и B) ──
const torsoPath = (g, k = 1) => {
  g.beginPath(); g.moveTo(-1.32, -2.4); g.lineTo(-1.38, 0.6);
  g.bezierCurveTo(-1.42, 1.7, -1.95 * k, 2.1, -1.8 * k, 2.72); g.bezierCurveTo(-1.62 * k, 3.1, -0.95, 3.08, -0.44, 3.18);
  g.lineTo(-0.36, 3.8); g.lineTo(0.36, 3.8); g.lineTo(0.44, 3.18);
  g.bezierCurveTo(0.95, 3.08, 1.62 * k, 3.1, 1.8 * k, 2.72); g.bezierCurveTo(1.95 * k, 2.1, 1.42, 1.7, 1.38, 0.6); g.lineTo(1.32, -2.4); g.closePath(); g.fill();
};
const limb = (g, L, wd, w2 = wd) => { g.beginPath(); g.moveTo(-wd / 2, 0.05); g.lineTo(-w2 / 2, -L); g.arc(0, -L, w2 / 2, Math.PI, 0, false); g.lineTo(wd / 2, 0.05); g.arc(0, 0.05, wd / 2, 0, Math.PI, false); g.closePath(); g.fill(); };
// кисть, «вниз» от запястья; side зеркалит большой палец; mode: 0 — расслаблена, 1 — указывает, 2 — раскрыта
function handPath(g, mode, sc = 1) {
  g.save(); g.scale(sc, sc);
  g.beginPath(); g.roundRect(-0.27, -0.62, 0.54, 0.6, 0.16); g.fill();                         // ладонь
  g.beginPath(); g.save(); g.translate(0.25, -0.18); g.rotate(mode === 2 ? 0.75 : 0.35); g.roundRect(-0.07, -0.42, 0.15, 0.44, 0.075); g.fill(); g.restore();   // большой
  const F = [[-0.19, 0.33], [-0.065, 0.38], [0.065, 0.36], [0.19, 0.3]];
  F.forEach(([fx, fl], k) => {
    const ext = mode === 2 ? 1 : mode === 1 ? (k === 3 ? 1.15 : 0.32) : 0.5;   // k=3 — указательный (рядом с большим)
    g.save(); g.translate(fx, -0.58); if (mode === 2) g.rotate((fx) * 1.1);
    g.beginPath(); g.roundRect(-0.06, -fl * ext - 0.04, 0.12, fl * ext + 0.08, 0.06); g.fill(); g.restore();
  });
  g.restore();
}

// ── A · «Вырезка» ──
function buildA(renderer) {
  const paper = (top, bot) => (g, W, H) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); grain(g, W, H, 0.09); };
  const torso = part({ w: 4.4, h: 6.4, x0: -2.2, y0: -2.5, shape: (g) => torsoPath(g), fill: paper('#33353C', '#1C1D22'),
    detail: (g) => {
      g.fillStyle = '#4C4F57'; g.beginPath(); g.moveTo(-0.44, 3.18); g.lineTo(0, 1.55); g.lineTo(0.44, 3.18); g.closePath(); g.fill();   // рубашка в вырезе
      g.fillStyle = '#17181C'; [[-1, 1], [1, -1]].forEach(([s]) => { g.beginPath(); g.moveTo(s * 0.44, 3.18); g.lineTo(s * 0.02, 1.55); g.lineTo(s * 0.2, 1.4); g.lineTo(s * 0.86, 2.55); g.lineTo(s * 0.7, 3.12); g.closePath(); g.fill(); });   // лацканы
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-0.02, -2.4, 0.04, 3.95);
      img(g, logoImg(), 0.98, 2.2, 0.26);   // значок на лацкане — оригинальный знак
    } });
  // голова анфас: череп, скулы-челюсть, уши, короткая шея; отдельная светлая «маска» лица сдвигается туда, куда смотрит ведущий
  const head = part({ w: 2.2, h: 2.6, x0: -1.1, y0: -0.3, rim: [0.95, 0.6],
    shape: (g) => {
      g.beginPath(); g.ellipse(0, 1.22, 0.8, 0.94, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-0.7, 1.0); g.bezierCurveTo(-0.66, 0.5, -0.32, 0.2, 0, 0.18); g.bezierCurveTo(0.32, 0.2, 0.66, 0.5, 0.7, 1.0); g.closePath(); g.fill();
      g.beginPath(); g.roundRect(-0.3, -0.25, 0.6, 0.75, 0.12); g.fill();
      [-1, 1].forEach((k) => { g.beginPath(); g.ellipse(k * 0.8, 1.06, 0.13, 0.24, 0, 0, Math.PI * 2); g.fill(); });
    }, fill: paper('#3A3C43', '#26272D'),
    detail: (g) => { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 0.2, 0.32, 0.1, 0, 0, Math.PI * 2); g.fill(); } });
  const face = part({ w: 1.5, h: 1.8, x0: -0.75, y0: 0.15, rim: [0, 0],
    shape: (g) => { g.beginPath(); g.moveTo(-0.56, 1.25); g.bezierCurveTo(-0.58, 1.72, 0.58, 1.72, 0.56, 1.25); g.bezierCurveTo(0.54, 0.7, 0.28, 0.34, 0, 0.32); g.bezierCurveTo(-0.28, 0.34, -0.54, 0.7, -0.56, 1.25); g.closePath(); g.fill(); },
    fill: paper('#4E5058', '#3E4047'),
    detail: (g) => {
      g.fillStyle = 'rgba(0,0,0,.26)'; g.beginPath(); g.ellipse(0, 1.36, 0.46, 0.085, 0, 0, Math.PI * 2); g.fill();          // тень под бровями
      g.fillStyle = 'rgba(0,0,0,.30)'; g.beginPath(); g.moveTo(0.01, 1.22); g.lineTo(-0.08, 0.9); g.lineTo(0.09, 0.88); g.closePath(); g.fill();   // нос
      g.fillStyle = 'rgba(0,0,0,.26)'; g.beginPath(); g.roundRect(-0.15, 0.62, 0.3, 0.045, 0.02); g.fill();                    // рот
    } });
  const up = part({ w: 0.9, h: L1 + 0.9, x0: -0.45, y0: -L1 - 0.45, shape: (g) => limb(g, L1, 0.68, 0.58), fill: paper('#3C3E46', '#30323A'), rim: [0.85, 0.55] });
  const fo = part({ w: 0.8, h: L2 + 0.8, x0: -0.4, y0: -L2 - 0.4, shape: (g) => limb(g, L2, 0.58, 0.5), fill: paper('#3A3C44', '#30323A'), rim: [0.6, 0.6],
    detail: (g) => { g.fillStyle = '#5A5D66'; g.fillRect(-0.4, -L2 + 0.02, 0.8, 0.13); } });
  const hands = [0, 1, 2].map((m) => part({ w: 1.4, h: 1.5, x0: -0.7, y0: -1.3, shape: (g) => handPath(g, m, 0.8), fill: paper('#8A8D95', '#6E7179'), rim: [0.7, 0.2] }));
  return { torso, head, face, up, fo, hands, opt: { basic: false, emi: 0.55, shadow: true } };
}
// ── B · «Визор» ──
function buildB(renderer) {
  const flat = (base, lit) => (g, W, H) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = base; g.fillRect(0, 0, W, H); g.fillStyle = lit; g.beginPath(); g.ellipse(W * 0.12, H * 0.25, W * 0.55, H * 0.85, 0.15, 0, Math.PI * 2); g.fill(); g.restore(); };
  const torso = part({ w: 4.6, h: 6.6, x0: -2.3, y0: -2.5, rimW: 0.06, soft: 0, rim: [0.85, 0.5],
    shape: (g) => { torsoPath(g, 1.05); g.beginPath(); g.ellipse(0, 4.4, 1.22, 1.3, 0, 0, Math.PI * 2); g.fill(); },
    fill: flat('#33353D', '#3E414A'),
    detail: (g) => {
      g.fillStyle = '#26282E'; g.beginPath(); g.ellipse(0, 4.35, 1.02, 1.12, 0, 0, Math.PI * 2); g.fill();                       // капюшон сзади головы
      g.fillStyle = '#2A2C33'; g.beginPath(); g.roundRect(-1.0, -0.8, 2.0, 1.25, 0.3); g.fill();                                 // карман-кенгуру
      g.strokeStyle = '#D8D6D2'; g.lineWidth = 0.05; g.lineCap = 'round';
      [[-0.32, 2.05], [0.32, 2.2]].forEach(([x, y1]) => { g.beginPath(); g.moveTo(x, 3.15); g.lineTo(x * 1.05, y1); g.stroke(); g.fillStyle = '#D8D6D2'; g.fillRect(x * 1.05 - 0.04, y1 - 0.12, 0.08, 0.14); });   // шнурки
      g.fillStyle = '#141519'; g.beginPath(); g.arc(0.95, 2.15, 0.28, 0, Math.PI * 2); g.fill(); img(g, logoImg(), 0.95, 2.15, 0.26);   // значок
    } });
  const head = part({ w: 2.8, h: 2.8, x0: -1.4, y0: -0.2, rimW: 0.06, soft: 0, rim: [0.85, 0.5],
    shape: (g) => { g.beginPath(); g.ellipse(0, 1.15, 1.04, 1.18, 0, 0, Math.PI * 2); g.fill(); },
    fill: flat('#373942', '#434650'),
    detail: (g) => {
      g.fillStyle = '#111215'; g.beginPath(); g.ellipse(0, 1.08, 0.8, 0.94, 0, 0, Math.PI * 2); g.fill();                         // проём капюшона
      g.fillStyle = '#060608'; g.beginPath(); g.roundRect(-0.66, 0.78, 1.32, 0.66, 0.3); g.fill();                                  // визор
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.05; g.lineCap = 'round'; g.beginPath(); g.arc(-0.05, 0.6, 0.78, 1.95, 2.45); g.stroke();   // блик
    } });
  const up = part({ w: 1.0, h: L1 + 1.0, x0: -0.5, y0: -L1 - 0.5, shape: (g) => limb(g, L1, 0.86, 0.74), fill: flat('#33353D', '#3C3F48'), rimW: 0.06, soft: 0, rim: [0.8, 0.3] });
  const fo = part({ w: 0.9, h: L2 + 0.9, x0: -0.45, y0: -L2 - 0.45, shape: (g) => limb(g, L2, 0.72, 0.62), fill: flat('#33353D', '#3C3F48'), rimW: 0.06, soft: 0, rim: [0.8, 0.3],
    detail: (g) => { g.fillStyle = '#26282E'; g.fillRect(-0.45, -L2 - 0.02, 0.9, 0.24); } });
  const hands = [0, 1, 2].map((m) => part({ w: 1.4, h: 1.5, x0: -0.7, y0: -1.3, shape: (g) => handPath(g, m, 1.05), fill: flat('#8E9199', '#A2A5AD'), rimW: 0.05, soft: 0, rim: [0.7, 0.2] }));
  return { torso, head, up, fo, hands, opt: { basic: true, shadow: false, visor: true } };
}

// линия пульса (знак ЭКГ) — светящаяся плоскость
function ecgPlane(renderer, w = 1.15, h = 0.5, k = 2.2) {
  const c = cv(600, 260), g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 16; g.lineJoin = 'round'; g.lineCap = 'round';
  g.shadowColor = '#fff'; g.shadowBlur = 14; g.beginPath(); ECG.forEach(([x, y], i) => { const px = 300 + x * 270, py = 130 + y * 150; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c, renderer), color: new THREE.Color(C.or).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  return m;
}

// ── C · «Стекло»: экструзия силуэтов ──
function shapeFrom(draw) {   // тот же API canvas (с трансформациями) → набор THREE.Shape
  let M = [1, 0, 0, 1, 0, 0]; const st = [];
  const T = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
  const mul = (n) => { const [a, b, c, d, e, f] = M; M = [a * n[0] + c * n[1], b * n[0] + d * n[1], a * n[2] + c * n[3], b * n[2] + d * n[3], a * n[4] + c * n[5] + e, b * n[4] + d * n[5] + f]; };
  const subs = []; let cur = null;
  const mv = (x, y) => { cur = new THREE.Path(); cur.moveTo(...T(x, y)); subs.push(cur); };
  const ln = (x, y) => { if (!cur) return mv(x, y); cur.lineTo(...T(x, y)); };
  const api = {
    save() { st.push(M.slice()); }, restore() { M = st.pop(); },
    translate(x, y) { mul([1, 0, 0, 1, x, y]); }, scale(x, y) { mul([x, 0, 0, y, 0, 0]); }, rotate(a) { const c = Math.cos(a), s = Math.sin(a); mul([c, s, -s, c, 0, 0]); },
    beginPath() { cur = null; }, closePath() {}, fill() {},
    moveTo: mv, lineTo: ln,
    bezierCurveTo(a, b, c, d, e, f) { cur.bezierCurveTo(...T(a, b), ...T(c, d), ...T(e, f)); },
    quadraticCurveTo(a, b, c, d) { cur.quadraticCurveTo(...T(a, b), ...T(c, d)); },
    ellipse(x, y, rx, ry) { const N = 48; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; (i ? ln : mv)(x + Math.cos(a) * rx, y + Math.sin(a) * ry); } },
    roundRect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); mv(x + r, y); ln(x + w - r, y); api.quadraticCurveTo(x + w, y, x + w, y + r); ln(x + w, y + h - r); api.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ln(x + r, y + h); api.quadraticCurveTo(x, y + h, x, y + h - r); ln(x, y + r); api.quadraticCurveTo(x, y, x + r, y); },
    arc(x, y, r, a0, a1, ccw) { const span = (((ccw ? a0 - a1 : a1 - a0) + Math.PI * 4) % (Math.PI * 2)) || Math.PI * 2, N = 20; for (let i = 0; i <= N; i++) { const a = a0 + (ccw ? -1 : 1) * span * i / N; ln(x + Math.cos(a) * r, y + Math.sin(a) * r); } },
  };
  draw(api);
  return subs.map((p) => new THREE.Shape(p.getPoints(10)));
}
function glassSlab(draw, mat, depth = 0.22) {
  const geo = new THREE.ExtrudeGeometry(shapeFrom(draw), { depth, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 4, curveSegments: 24 });
  geo.translate(0, 0, -depth / 2); return new THREE.Mesh(geo, mat);
}

export function host25d(kind, renderer) {
  const root = new THREE.Group();
  const rig = { torso: new THREE.Group(), head: new THREE.Group(), arms: [] };
  root.add(rig.torso); rig.torso.add(rig.head); rig.head.position.set(0, NECK, 0.02);
  let visor = null, def = null;
  if (kind === 'C') {
    const gm = glassM({ rough: 0.26, att: '#FFC6A3', attD: 6, thick: 0.5, irid: 0.45, ior: 1.45 });
    const gm2 = glassM({ rough: 0.22, att: '#FFD3B8', attD: 7, thick: 0.4, irid: 0.4 });
    // светящийся контур силуэта перед стеклом (fill → stroke)
    const edge = (draw, w, h, x0, y0, z, k = 1.6) => {
      const [c, g] = canvasPart(w, h, x0, y0); g.strokeStyle = '#fff'; g.lineWidth = 0.055; g.lineJoin = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 12;
      const pg = new Proxy(g, { get: (t, k2) => (k2 === 'fill' ? () => t.stroke() : typeof t[k2] === 'function' ? t[k2].bind(t) : t[k2]), set: (t, k2, v) => { t[k2] = v; return true; } });
      draw(pg);
      const geo = new THREE.PlaneGeometry(w, h); geo.translate(x0 + w / 2, y0 + h / 2, z);
      return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(c, renderer), color: new THREE.Color(C.or).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    };
    rig.torso.add(glassSlab((g) => torsoPath(g), gm, 0.42), edge((g) => torsoPath(g), 4.4, 6.4, -2.2, -2.5, 0.3, 0.8));
    rig.head.add(glassSlab((g) => { g.ellipse(0, 1.2, 0.86, 1.0); }, gm, 0.5), glassSlab((g) => g.roundRect(-0.3, -0.25, 0.6, 0.7, 0.2), gm2, 0.3),
      edge((g) => { g.beginPath(); g.ellipse(0, 1.2, 0.86, 1.0, 0, 0, Math.PI * 2); g.fill(); }, 2.0, 2.4, -1.0, 0.0, 0.34, 0.95));
    visor = ecgPlane(renderer, 1.2, 0.52, 2.6); visor.position.set(0, 1.12, 0.36); rig.head.add(visor);
    const L = logoImg(), lc = cv(L.width, L.height); lc.getContext('2d').drawImage(L, 0, 0);
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.34 * L.width / L.height, 0.34), new THREE.MeshBasicMaterial({ map: tex(lc, renderer), transparent: true, toneMapped: false }));
    badge.position.set(0.95, 2.2, 0.3); rig.torso.add(badge);
    const limbE = (L, wd, w2, z) => edge((g) => limb(g, L, wd, w2), wd + 0.3, L + wd + 0.3, -(wd + 0.3) / 2, -L - (wd + 0.3) / 2, z, 0.8);
    const grp = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
    def = { up: () => grp(glassSlab((g) => limb(g, L1, 0.74, 0.64), gm2, 0.4), limbE(L1, 0.74, 0.64, 0.3)), fo: () => grp(glassSlab((g) => limb(g, L2, 0.62, 0.52), gm2, 0.36), limbE(L2, 0.62, 0.52, 0.28)),
      hands: () => [0, 1, 2].map((m) => glassSlab((g) => handPath(g, m), gm2, 0.22)) };
  } else {
    const P = kind === 'B' ? buildB(renderer) : buildA(renderer);
    const mk = (p, z = 0) => { const g = new THREE.Group(); const m = planeOf(p, renderer, P.opt); g.add(m); if (P.opt.shadow) { const s = shadowOf(p, renderer); s.position.z = -0.01; g.add(s); } g.position.z = z; return g; };
    rig.torso.add(mk(P.torso)); rig.head.add(mk(P.head));
    if (P.face) { rig.face = mk(P.face, 0.02); rig.head.add(rig.face); }
    if (P.opt.visor) { visor = ecgPlane(renderer, 1.05, 0.46, 2.2); visor.position.set(0, 1.11, 0.1); rig.head.add(visor); }
    def = { up: () => mk(P.up), fo: () => mk(P.fo), hands: () => P.hands.map((h) => mk(h)) };
  }
  [-1, 1].forEach((side, i) => {
    const up = def.up(), fo = def.fo(), hs = def.hands();
    const dz = kind === 'C' ? 0.5 : 0.06;
    up.position.z = dz; fo.position.z = dz * 1.6; root.add(up, fo);
    const hand = new THREE.Group(); hand.position.z = dz * 2.2; hs.forEach((h) => hand.add(h)); root.add(hand);
    rig.arms.push({ side, up, fo, hand, hs });
  });

  const tmp = new THREE.Vector3();
  root.userData.pose = (P) => {
    root.updateMatrixWorld(true);
    const br = P.breath || 0;
    rig.torso.scale.set(1 + 0.004 * br, 1 + 0.008 * br, 1);
    rig.torso.position.x = (P.yaw || 0) * 0.3;
    // голова: наклон + кивок; A поворачивает профиль в сторону взгляда, B/C сдвигают «пульс» в визоре
    tmp.copy(P.look); root.worldToLocal(tmp); const lx = tmp.x - rig.torso.position.x;
    rig.head.rotation.z = (P.tilt || 0) - (P.nod || 0) * 0.6 * Math.sign(lx || 1) - Math.max(-0.12, Math.min(0.12, lx * 0.02));
    rig.head.position.y = (kind === 'A' ? NECK - 0.3 : NECK) - (P.nod || 0) * 0.4;
    if (rig.face) {   // маска лица: поворот к цели и наклон вниз (на стол)
      const hz = tmp.z - 0.1, hy = tmp.y - (NECK + 1.0), yawA = Math.atan2(lx, Math.max(0.5, hz)), pitA = Math.atan2(hy, Math.hypot(lx, hz));
      const fx = Math.max(-0.2, Math.min(0.2, yawA * 0.28)), fy = Math.max(-0.17, Math.min(0.05, pitA * 0.3 - (P.nod || 0) * 0.8));
      rig.face.position.set(fx, fy, 0.02); rig.face.scale.set(1 - Math.abs(fx) * 0.9, 1 + Math.min(0, fy) * 0.5, 1);
      rig.head.rotation.z = (P.tilt || 0) * 0.6 - fx * 0.15;
    }
    if (visor) visor.position.x = Math.max(-0.16, Math.min(0.16, lx * 0.03));
    if (kind === 'A') {   // руки на столе: плечо — наклонная плоскость к локтю на столе, предплечье и кисть лежат на столе
      const tx0 = rig.torso.position.x, V3 = (x, y, z) => new THREE.Vector3(x, y, z), m4 = new THREE.Matrix4();
      rig.arms.forEach((A, i) => {
        const s = A.side; tmp.copy(P.hands[i]); root.worldToLocal(tmp);
        const pt = P.point?.[i] ?? 0, op = P.open?.[i] ?? 0, y0 = 0.045 + i * 0.006;
        const S = V3(s * 1.5 + tx0, 2.3, 0.06), B0 = V3(s * 1.62 + tx0, y0, 0.6);   // рукав начинается под линией плеч
        const rest = V3(s * 0.72 + tx0, y0, 2.55), opn = V3(s * 3.1 + tx0, y0, 2.0);
        const T = rest.clone().lerp(V3(tmp.x, y0, tmp.z), pt).lerp(opn, op * (1 - pt));
        const R = L2 + 0.78, dv = T.clone().sub(B0); dv.y = 0; const d = dv.length(), dir = dv.normalize();
        const E = d > R ? T.clone().addScaledVector(dir, -R) : B0.clone(); E.y = y0;
        const ud = E.clone().sub(S), ul = ud.length(), yA = ud.multiplyScalar(-1 / ul);
        const zA = V3(0, 0.25, 1); zA.addScaledVector(yA, -zA.dot(yA)).normalize(); const xA = new THREE.Vector3().crossVectors(yA, zA);
        A.up.position.copy(S); A.up.quaternion.setFromRotationMatrix(m4.makeBasis(xA, yA, zA)); A.up.scale.set(1, ul / L1, 1);
        const fyA = dir.clone().negate(), fzA = V3(0, 1, 0), fxA = new THREE.Vector3().crossVectors(fyA, fzA);
        const q = new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(fxA, fyA, fzA));
        A.fo.position.copy(E); A.fo.quaternion.copy(q);
        A.hand.position.copy(E).addScaledVector(dir, L2); A.hand.position.y = y0 + 0.004; A.hand.quaternion.copy(q); A.hand.scale.set(-s, 1, 1);
        const mode = pt > 0.5 ? 1 : op > 0.5 ? 2 : 0; A.hs.forEach((m, k) => { m.visible = k === mode; });
      });
      return;
    }
    rig.arms.forEach((A, i) => {
      tmp.copy(P.hands[i]); root.worldToLocal(tmp);
      const sx = A.side * SH[0] * (kind === 'B' ? 1.03 : 1) + rig.torso.position.x, sy = SH[1];
      let dx = tmp.x - sx, dy = tmp.y - sy, d = Math.hypot(dx, dy); const ux = dx / d, uy = dy / d;
      d = Math.min(Math.max(d, 0.6), (L1 + L2) * 0.985);
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      const bx = sx + ux * a, by = sy + uy * a;
      const c1 = [bx - uy * h, by + ux * h], c2 = [bx + uy * h, by - ux * h];
      const score = (e) => e[1] - A.side * e[0] * 0.6;   // локоть — ниже и наружу
      const [ex, ey] = score(c1) < score(c2) ? c1 : c2;
      const tx = sx + ux * d, ty = sy + uy * d;
      const ang = (x0, y0, x1, y1) => Math.atan2(x1 - x0, -(y1 - y0));
      A.up.position.set(sx, sy, A.up.position.z); A.up.rotation.z = ang(sx, sy, ex, ey);
      A.fo.position.set(ex, ey, A.fo.position.z); const a2 = ang(ex, ey, tx, ty); A.fo.rotation.z = a2;
      const pt = P.point?.[i] ?? 0, op = P.open?.[i] ?? 0, mode = pt > 0.5 ? 1 : op > 0.5 ? 2 : 0;
      A.hand.position.set(tx, ty, A.hand.position.z); A.hand.rotation.z = a2 + A.side * 0.45 * op; A.hand.scale.x = -A.side;
      A.hs.forEach((m, k) => { m.visible = k === mode; });
    });
  };
  return root;
}

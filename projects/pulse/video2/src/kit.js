// Общие детали ролика 2: тёмная сцена, плашки-наклейки, монеты, «станции» площадок (только текст, без логотипов),
// кошелёк и ключ, подписи над 3D-объектами. Правило против мерцания: никаких тонких линий; появление — масштабом,
// сдвигом или цветом, а не прозрачностью с переключением записи глубины.
import { THREE, RoundedBoxGeometry, C, F, W, H, cv, tex, txt, rr, font, logoImg, lerp, seg, ramp, E as EZ } from './fx.js';
import { glossFloor, glowPlane, toScreen } from '../styles/src/ui.js';

export const PX = 190;
export const graphite = (c = '#1C1D22') => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.55 });
export const glassMat = () => new THREE.MeshPhysicalMaterial({ color: '#101115', roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.5 });
export const glowMat = (k = 2.2, col = C.or) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), toneMapped: false });
export const whiteMat = (e = 0.6) => new THREE.MeshLambertMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: e });

// плоскость с холстом; fade — всегда прозрачная, глубину не пишет (для плавного проявления)
export function face(c, renderer, px = PX, { fade = false, bright = 1, shadow = false } = {}) {
  const map = tex(c, renderer);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / px, c.height / px),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: !fade, alphaTest: fade ? 0 : 0.5, toneMapped: false }));
  m.material.color = new THREE.Color(bright, bright, bright);
  if (fade) m.renderOrder = 5;
  if (shadow) { m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 }); }
  m.userData.cv = c;
  return m;
}
export const redraw = (m) => { m.material.map.needsUpdate = true; };
// стеклянная плита с лицом-холстом
export function slab(c, renderer, { px = PX, thick = 0.14, r = 0.2, bright = 1 } = {}) {
  const w = c.width / px, h = c.height / px, g = new THREE.Group();
  const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, thick, 6, Math.min(r, h / 2 - 0.01)), glassM({ rough: 0.2, att: '#AEB6C8', attD: 6 }));
  const f = face(c, renderer, px, { bright }); f.position.z = thick / 2 + 0.004;
  g.add(b, f); g.userData.face = f; g.userData.body = b; g.userData.w = w; g.userData.h = h;
  return g;
}
// тёмный холст-карточка как на сайте
export function darkCard(w, h, { r = 30, hot = false, bg = '#1A1B20', a = 0.58 } = {}) {
  const c = cv(w, h), g = c.getContext('2d');
  g.globalAlpha = a; g.fillStyle = bg; rr(g, 0, 0, w, h, r); g.fill(); g.globalAlpha = 1;
  const hl = g.createLinearGradient(0, 0, 0, h * 0.5); hl.addColorStop(0, 'rgba(255,255,255,.07)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; rr(g, 0, 0, w, h, r); g.fill();
  g.strokeStyle = hot ? 'rgba(255,110,40,.6)' : 'rgba(255,255,255,.2)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, r - 1); g.stroke();
  return [c, g];
}
// чёрная плашка для оранжевого режима
export function inkCard(w, h, r = 56) {
  const c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = C.ink; rr(g, 0, 0, w, h, r); g.fill();
  return [c, g];
}
// «● ЯРЛЫК» моно
export function tagCv(s, { hot = false, size = 38, dark = false } = {}) {
  const m = cv(4, 4).getContext('2d'); font(m, 500, size, F.mono); m.letterSpacing = `${0.08 * size}px`;
  const tw = Math.ceil(m.measureText(s).width), w = tw + Math.round(size * 2.2), h = Math.round(size * 2.3), c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = dark ? 'rgba(11,11,12,.92)' : 'rgba(30,31,38,.72)'; rr(g, 0, 0, w, h, h / 2); g.fill();
  const hl = g.createLinearGradient(0, 0, 0, h); hl.addColorStop(0, 'rgba(255,255,255,.12)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = hl; rr(g, 0, 0, w, h, h / 2); g.fill();
  g.strokeStyle = hot ? 'rgba(255,110,40,.7)' : 'rgba(255,255,255,.22)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, h / 2 - 1); g.stroke();
  txt(g, s, w / 2, h / 2 + size * 0.36, { w: 500, size, fam: F.mono, col: hot ? C.or : C.t1, align: 'center', track: 0.08 });
  return c;
}

// тёмная студия: зарево, глянцевый пол, верхний и контровой свет
export function darkStage(scene, renderer, env, { y = -3.1, glow = [0, 0.6, -9, 34, 17, 0.6], warm = [0, -3], grid = true, dustOn = true } = {}) {
  scene.background = new THREE.Color('#08090B'); scene.environment = env;
  glowPlane(scene, renderer, { x: glow[0], y: glow[1], z: glow[2], w: glow[3], h: glow[4], opacity: glow[5] });
  glossFloor(scene, [], { y, center: [0, -1], warm });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.9); top.position.set(-4, 10, 6); scene.add(top);
  const key = new THREE.DirectionalLight('#ffffff', 1.4); key.position.set(7, 6, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(C.or, 4); rim.position.set(0, 3, -10); scene.add(rim);
  solidBack(scene);
  if (grid) floorGrid(scene, renderer, { y, cx: glow[0] });
  if (dustOn) dust(scene, renderer, { center: [glow[0], y + 4.5, -2] });
  return { top, key, rim };
}
// зарево и пол — «непрозрачные» (рисуются в проходе, который видит стекло с преломлением), иначе стекло за ними серое
export function solidBack(scene) {
  scene.children.forEach((m) => {
    if (!m.material) return;
    if (m.material.isShaderMaterial) { m.material.transparent = false; m.material.depthWrite = true; }
    else if (m.material.blending === THREE.AdditiveBlending) { m.material.transparent = false; m.renderOrder = -1; }
  });
}

// ── монета: тело-цилиндр + лицо-холст спереди (читается, когда группа не повёрнута) ──
const COINS = {};
function coinFace(label, col, ink) {
  const k = label + col; if (COINS[k]) return COINS[k];
  const c = cv(256, 256), g = c.getContext('2d');
  g.fillStyle = col; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
  const size = label.length > 2 ? 64 : 120;
  txt(g, label, 128, 128 + size * 0.36, { w: 800, size, col: ink, align: 'center', track: -0.02 });
  return (COINS[k] = c);
}
export function coin(renderer, label, { r = 0.5, col = C.or, ink = C.ink, side = '#C23A00', thick = 0.12 } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, thick, 40), new THREE.MeshPhysicalMaterial({ color: side, roughness: 0.35, metalness: 0.6, envMapIntensity: 0.8 }));
  body.rotation.x = Math.PI / 2; body.castShadow = true;
  const ft = tex(coinFace(label, col, ink), renderer);
  const f1 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, 40), new THREE.MeshBasicMaterial({ map: ft, toneMapped: false })); f1.position.z = thick / 2 + 0.003;
  const f2 = f1.clone(); f2.rotation.y = Math.PI; f2.position.z = -thick / 2 - 0.003;
  g.add(body, f1, f2);
  return g;
}
export const usdc = (renderer, r = 0.5) => coin(renderer, 'USDC', { r, col: '#2775CA', ink: '#FFFFFF', side: '#1D5A9E' });
export const usdt = (renderer, r = 0.5) => coin(renderer, 'USDT', { r, col: '#26A17B', ink: '#FFFFFF', side: '#1B7A5C' });
export const dollar = (renderer, r = 0.5) => coin(renderer, '$', { r, col: '#E9E4D8', ink: '#2B2B2B', side: '#A9A397' });

// ── станции площадок (только названия текстом) ──
function nameCv(name, sub) {
  const [c, g] = darkCard(900, 230, { r: 40, bg: '#141519' });
  txt(g, name, 450, sub ? 128 : 148, { w: 700, size: 96, col: C.t1, align: 'center', track: -0.02 });
  if (sub) txt(g, sub, 450, 192, { w: 500, size: 34, fam: F.mono, col: C.t3, align: 'center', track: 0.1 });
  return c;
}
// Kalshi: монолит-«биржа» с печатью «CFTC · США» и стопкой долларовых монет
export function kalshiStation(renderer) {
  const root = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.2, 3.6, 2.2, 5, 0.12), graphite()); body.position.y = 1.8; body.castShadow = body.receiveShadow = true;
  // колонны на фасаде
  const colM = graphite('#26272D');
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.2, 20), colM); p.position.set(-1.05 + i * 0.7, 1.4, 1.16); p.castShadow = true; root.add(p); }
  const roof = new THREE.Mesh(new RoundedBoxGeometry(3.5, 0.3, 2.5, 3, 0.06), graphite('#24252B')); roof.position.y = 3.75;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.07, 2.52), glowMat(1.4)); belt.position.y = 3.58;
  // печать регулятора
  const sc = cv(512, 512), sg = sc.getContext('2d');
  sg.fillStyle = '#16171B'; sg.beginPath(); sg.arc(256, 256, 250, 0, 7); sg.fill();
  sg.strokeStyle = C.or; sg.lineWidth = 16; sg.beginPath(); sg.arc(256, 256, 226, 0, 7); sg.stroke();
  sg.lineWidth = 5; sg.beginPath(); sg.arc(256, 256, 190, 0, 7); sg.stroke();
  txt(sg, 'CFTC', 256, 262, { w: 800, size: 118, col: C.t1, align: 'center', track: 0.02 });
  txt(sg, 'США', 256, 352, { w: 600, size: 58, fam: F.mono, col: C.or, align: 'center', track: 0.2 });
  const seal = new THREE.Group();
  const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 48), graphite('#141519')); sb.rotation.x = Math.PI / 2;
  const sf = new THREE.Mesh(new THREE.CircleGeometry(0.93, 48), new THREE.MeshBasicMaterial({ map: tex(sc, renderer), toneMapped: false })); sf.position.z = 0.075;
  seal.add(sb, sf); seal.position.set(0, 2.05, 1.5);
  // стопка монет $
  const stack = new THREE.Group(); stack.position.set(2.6, 0, 0.9);
  for (let i = 0; i < 6; i++) { const m = dollar(renderer, 0.55); m.rotation.x = -Math.PI / 2; m.position.y = 0.07 + i * 0.13; m.rotation.z = i * 0.7; stack.add(m); }
  root.add(body, roof, belt, seal, stack);
  root.userData = { seal, stack, body };
  return root;
}
// Polymarket: цепочка блоков (блокчейн) + монета USDC
export function polyStation(renderer) {
  const root = new THREE.Group(), blocks = [];
  // стеклянные блоки с синеватым оттенком, внутри — светящееся ядро; звенья — оранжевое стекло
  const bm = glassM({ rough: 0.1, att: '#2E5CFF', attD: 2.2, thick: 1.2 }), core = glowMat(1.1, '#6F8BFF');
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group();
    const cube = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.2, 1.2, 6, 0.18), bm);
    const k = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.42, 0.42, 3, 0.08), core);
    b.add(cube, k); b.position.set(-2.4 + i * 1.6, 0.6 + (i % 2) * 0.0, 0); root.add(b); blocks.push(b);
    if (i < 3) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.45, 16), orangeGlass({ rough: 0.1, attD: 0.5 })); l.rotation.z = Math.PI / 2; l.position.set(-2.4 + i * 1.6 + 0.8, 0.6, 0); root.add(l); }
  }
  const u = usdc(renderer, 0.62); u.position.set(0.2, 0.62, 1.4); root.add(u);
  root.userData = { blocks, coin: u };
  return root;
}
// Pulse Market: стеклянный экран-терминал (знак — оригинальный PNG) с рядами рынков
export function pulseScreenCv(w = 1500, h = 860) {
  const [c, g] = darkCard(w, h, { r: 40, hot: true, bg: '#15161A' });
  const L = logoImg(), lh = 70, lw = lh * L.width / L.height; g.drawImage(L, 56, 50, lw, lh);
  const w1 = txt(g, 'Pulse', 56 + lw + 22, 108, { w: 700, size: 58, col: C.t1, track: -0.02 }); txt(g, 'Market', 56 + lw + 22 + w1 + 14, 108, { w: 700, size: 58, col: C.or, track: -0.02 });
  g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 156, w, 3);
  const rows = [[0.72, 64], [0.55, 31], [0.8, 48], [0.62, 12]];
  rows.forEach(([len, p], i) => {
    const y = 200 + i * 152;
    g.fillStyle = '#1F2026'; rr(g, 56, y, w - 112, 124, 24); g.fill();
    g.fillStyle = 'rgba(242,243,245,.75)'; rr(g, 96, y + 36, (w - 520) * len, 22, 11); g.fill();
    g.fillStyle = 'rgba(242,243,245,.25)'; rr(g, 96, y + 74, (w - 520) * len * 0.55, 16, 8); g.fill();
    txt(g, `${p}%`, w - 100, y + 82, { w: 700, size: 58, col: i === 0 ? C.or : C.t2, align: 'right' });
  });
  return c;
}
export function pulseScreen(renderer, { w = 1500, h = 860 } = {}) {
  const s = slab(pulseScreenCv(w, h), renderer, { px: 300, thick: 0.12 });
  return s;
}
export function nameplate(renderer, name, sub) { return slab(nameCv(name, sub), renderer, { px: 300, thick: 0.1, r: 0.12 }); }

// ── кошелёк и ключ ──
export function wallet(renderer) {
  const root = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.0, 2.0, 0.7, 6, 0.26), glassM({ rough: 0.14, att: '#AEB6C8', attD: 3, thick: 1.2 }));
  const flap = new THREE.Group();
  const fl = new THREE.Mesh(new RoundedBoxGeometry(3.04, 0.9, 0.76, 5, 0.22), orangeGlass({ rough: 0.12 })); fl.position.y = -0.3; flap.add(fl);
  const strap = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.42, 0.2, 3, 0.08), graphite('#2A2B31')); strap.position.set(1.1, -0.42, 0.34); flap.add(strap);
  flap.position.y = 0.75; root.add(body, flap);
  root.userData = { flap, body };
  return root;
}
export function keyObj() {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: '#FF6A1F', emissive: '#FF4D00', emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.7 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 16, 40), m);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.7, 16), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = 1.35;
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.14), m); t1.position.set(1.85, -0.22, 0);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.14), m); t2.position.set(2.1, -0.17, 0);
  [ring, shaft, t1, t2].forEach((x) => { x.castShadow = true; g.add(x); });
  return g;
}

// подпись под/над 3D-точкой (2D-оверлей): крупное имя + моно-строка
export function label(ctx, camera, pos, name, sub, { a = 1, size = 54, col = C.t1, subCol = C.t3, dy = 0 } = {}) {
  if (a <= 0.01) return;
  const [x, y] = toScreen(camera, pos);
  ctx.save(); ctx.globalAlpha *= a;
  txt(ctx, name, x, y + dy, { w: 700, size, col, align: 'center', track: -0.02 });
  if (sub) txt(ctx, sub, x, y + dy + size * 0.82, { w: 500, size: Math.round(size * 0.46), fam: F.mono, col: subCol, align: 'center', track: 0.1 });
  ctx.restore();
}
// заголовок-строка сверху по центру (моно, разрядка)
export function kicker(ctx, s, a = 1, { y = 104, col = C.t2, size = 30 } = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; txt(ctx, s, W / 2, y, { w: 500, size, fam: F.mono, col, align: 'center', track: 0.14 }); ctx.restore();
}
// крупная строка в кадре
export function headline(ctx, s, a = 1, { y = 190, size = 72, col = C.t1, x = W / 2, align = 'center', w = 700 } = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; txt(ctx, s, x, y, { w, size, col, align, track: -0.02 }); ctx.restore();
}
// счётчик «1 / 5» с подписью шага
export function counter(ctx, n, name, a = 1) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a;
  const x = 72, y = 190;
  txt(ctx, String(n), x, y, { w: 800, size: 96, col: C.or, track: -0.03 });
  font(ctx, 800, 96, F.disp); const w = ctx.measureText(String(n)).width;
  txt(ctx, '/ 5', x + w + 14, y, { w: 600, size: 52, col: C.t3 });
  txt(ctx, name, x, y + 56, { w: 500, size: 30, fam: F.mono, col: C.t2, track: 0.14 });
  ctx.restore();
}
export { toScreen, lerp, seg, ramp, EZ };

// ════════ liquid glass ════════
// прозрачное стекло с преломлением (transmission): фон за ним размывается и подкрашивается
export function glassM({ tint = '#ffffff', rough = 0.22, thick = 0.8, att = '#ffffff', attD = 6, ior = 1.45, env = 1.0, irid = 0.25 } = {}) {
  return new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness: rough, transmission: 1, thickness: thick, ior,
    attenuationColor: new THREE.Color(att), attenuationDistance: attD, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1,
    envMapIntensity: env, iridescence: irid, iridescenceIOR: 1.3, iridescenceThicknessRange: [120, 420] });
}
export const orangeGlass = (o = {}) => glassM({ tint: '#FFB08A', att: '#FF4D00', attD: 1.6, rough: 0.2, ...o });
// надпись на стекле: прозрачный фон, мягкие края, глубину не пишет
export function ink(c, renderer, px = PX, bright = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / px, c.height / px),
    new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, depthWrite: false, toneMapped: false }));
  m.material.color = new THREE.Color(bright, bright, bright); m.renderOrder = 10; m.userData.cv = c; return m;
}
// стеклянная карточка: тело-стекло + надпись-холст на лицевой стороне
export function glassCard(c, renderer, { px = PX, thick = 0.18, r = 0.22, mat = null, bright = 1, w = null, h = null } = {}) {
  const W0 = w ?? c.width / px, H0 = h ?? c.height / px, g = new THREE.Group();
  const b = new THREE.Mesh(new RoundedBoxGeometry(W0, H0, thick, 6, Math.min(r, H0 / 2 - 0.01)), mat || glassM());
  const f = ink(c, renderer, px, bright); f.position.z = thick / 2 + 0.006;
  g.add(b, f); g.userData = { body: b, face: f, w: W0, h: H0 }; return g;
}
// холст под стекло (без фона): только текст и графика
export const clearCv = (w, h) => { const c = cv(w, h); return [c, c.getContext('2d')]; };

// логотипы площадок: официальные файлы (assets/brands), без изменений
const BR = {};
export const BRANDS = BR;
export async function brands() {
  if (BR.done) return BR;
  const load = async (k, src) => { const im = new Image(); im.src = src; await im.decode(); BR[k] = im; };
  await Promise.all([load('poly', 'assets/brands/polymarket-logo-white.png'), load('polyIcon', 'assets/brands/polymarket-icon-white.png')]);
  BR.pulse = logoImg(); BR.done = true; return BR;
}
// холст с логотипом: poly — белый логотип Polymarket; kalshi — плитка Kalshi; pulse — знак + «Pulse Market»
export function logoCv(kind, { w = 1200, h = 520 } = {}) {
  const [c, g] = clearCv(w, h);
  if (kind === 'poly') { const im = BR.poly, s = Math.min((w * 0.86) / im.width, (h * 0.5) / im.height); g.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2, im.width * s, im.height * s); }
  if (kind === 'kalshi') kalshiWord(g, w / 2, h / 2, Math.min(h * 0.42, w * 0.86 / 2.75));
  if (kind === 'pulse') {
    const L = BR.pulse || logoImg(); let lh = h * 0.3;
    const meas = (lh) => { font(g, 700, lh * 0.82, F.disp); g.letterSpacing = `${-0.02 * lh * 0.82}px`; const a = g.measureText('Pulse').width, b = g.measureText('Market').width; g.letterSpacing = '0px'; return [a, b, lh * L.width / L.height + lh * 0.3 + a + lh * 0.22 + b]; };
    let [w1, w2, tot] = meas(lh); if (tot > w * 0.86) { lh *= w * 0.86 / tot; [w1, w2, tot] = meas(lh); }
    const lw = lh * L.width / L.height, x0 = (w - tot) / 2, yb = h / 2 + lh * 0.3;
    g.drawImage(L, x0, h / 2 - lh / 2, lw, lh);
    txt(g, 'Pulse', x0 + lw + lh * 0.3, yb, { w: 700, size: lh * 0.82, col: C.t1, track: -0.02 });
    txt(g, 'Market', x0 + lw + lh * 0.3 + w1 + lh * 0.22, yb, { w: 700, size: lh * 0.82, col: C.or, track: -0.02 });
    void w2;
  }
  return c;
}

// ── 2D-стекло (оверлей): размытая подложка из уже нарисованного кадра + тон + блик + кромка ──
export function glass2D(ctx, x, y, w, h, r, { tint = 'rgba(255,255,255,.07)', blur = 16, hot = false, dark = false } = {}) {
  const k = ctx.getTransform().a, a = ctx.globalAlpha;
  if (a <= 0.01) return;
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = `blur(${(blur * k).toFixed(1)}px)`;
  const m = blur * 2, sx = Math.max(0, (x - m) * k), sy = Math.max(0, (y - m) * k), sw = Math.min(ctx.canvas.width - sx, (w + 2 * m) * k), sh = Math.min(ctx.canvas.height - sy, (h + 2 * m) * k);
  ctx.drawImage(ctx.canvas, sx, sy, sw, sh, sx, sy, sw, sh);
  ctx.filter = 'none'; ctx.setTransform(k, 0, 0, ctx.canvas.height / H, 0, 0);
  ctx.fillStyle = dark ? 'rgba(11,11,12,.55)' : hot ? 'rgba(255,77,0,.16)' : tint; ctx.fillRect(x, y, w, h);
  const gl = ctx.createLinearGradient(0, y, 0, y + h); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(0.45, 'rgba(255,255,255,.02)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.save(); rr(ctx, x + 1, y + 1, w - 2, h - 2, r - 1);
  const e = ctx.createLinearGradient(x, y, x + w * 0.6, y + h); e.addColorStop(0, hot ? 'rgba(255,140,80,.85)' : 'rgba(255,255,255,.42)'); e.addColorStop(0.5, 'rgba(255,255,255,.06)'); e.addColorStop(1, hot ? 'rgba(255,90,20,.45)' : 'rgba(255,255,255,.18)');
  ctx.strokeStyle = e; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}
// стеклянная пилюля с текстом
export function pill2D(ctx, s, cx, cy, { size = 26, hot = false, a = 1, mono = true, col = null } = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a;
  font(ctx, mono ? 500 : 600, size, mono ? F.mono : F.disp); ctx.letterSpacing = mono ? `${0.1 * size}px` : '0px';
  const tw = ctx.measureText(s).width; ctx.letterSpacing = '0px';
  const h = size * 2.1, w = tw + size * 2.4;
  glass2D(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, { hot });
  txt(ctx, s, cx, cy + size * 0.36, { w: mono ? 500 : 600, size, fam: mono ? F.mono : F.disp, col: col || (hot ? '#FFD2BC' : C.t1), align: 'center', track: mono ? 0.1 : -0.01 });
  ctx.restore();
}
// индикатор этапов 1–5: стеклянная полоса сверху, по ней переезжает оранжевый «ползунок»
export const STEPS5 = ['ВХОД', 'ПОПОЛНЕНИЕ', 'СКРИНЕР', 'АНАЛИТИКА', 'TP / SL'];
export function stepBar(ctx, pos, a = 1) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a;
  const w = 1100, h = 74, x = (W - w) / 2, y = 42, sw = w / 5;
  glass2D(ctx, x, y, w, h, h / 2);
  const p = Math.max(0, Math.min(4, pos)), sx = x + p * sw + 6;
  glass2D(ctx, sx, y + 6, sw - 12, h - 12, (h - 12) / 2, { hot: true });
  STEPS5.forEach((s, i) => {
    const d = Math.abs(p - i), on = Math.max(0, 1 - d);
    txt(ctx, s, x + sw * i + sw / 2, y + h / 2 + 9, { w: 600, size: 25, fam: F.mono, col: i <= p + 0.5 ? (on > 0.5 ? '#FFFFFF' : C.t2) : C.t3, align: 'center', track: 0.1 });
  });
  ctx.restore();
}

// Kalshi: у площадки знак — само слово; пишем его фирменным зелёным (#00D296), по центру (cx, cy), высота кегля size
export const KALSHI = '#00D296';
export function kalshiWord(g, cx, cy, size) {
  txt(g, 'Kalshi', cx, cy + size * 0.36, { w: 700, size, col: KALSHI, align: 'center', track: -0.03 });
}

// ════════ детали: «живая» камера, пыль в свете, бегущий блик, сетка пола ════════
// всё, что надо обновлять каждый кадр, кладём в scene.userData.tick — film.js вызывает это перед рендером
export const onTick = (scene, f) => { (scene.userData.tick ||= []).push(f); };
// пылинки в контровом свете: медленно поднимаются, мягкие, тёплые
export function dust(scene, renderer, { n = 260, box = [34, 12, 14], center = [0, 0.5, -1], size = 0.07, warm = true } = {}) {
  const c = cv(64, 64), g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  let sd = 17; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const base = [], pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) base.push([R() - 0.5, R(), R() - 0.5, 0.3 + R() * 0.7, R() * 6.28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const col = warm ? new THREE.Color(1.0, 0.62, 0.4) : new THREE.Color(0.9, 0.9, 1.0);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex(c, renderer), size, transparent: true, depthWrite: false, toneMapped: false, color: col, opacity: 0.55, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts);
  onTick(scene, (t) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z, sp, ph] = base[i], yy = ((y + t * 0.025 * sp) % 1 + 1) % 1;
      pos[i * 3] = center[0] + x * box[0] + Math.sin(t * 0.35 + ph) * 0.3;
      pos[i * 3 + 1] = center[1] + (yy - 0.5) * box[1];
      pos[i * 3 + 2] = center[2] + z * box[2] + Math.cos(t * 0.3 + ph) * 0.2;
    }
    geo.attributes.position.needsUpdate = true;
  });
  return pts;
}
// бегущие блики: окружение (env map) медленно поворачивается — отражения мягко плывут по стеклу и глянцу
export function glint(scene, { amp = 0.5, period = 9 } = {}) {
  onTick(scene, (t) => { scene.environmentRotation.set(Math.sin(t * 0.37) * 0.08, Math.sin(t * 2 * Math.PI / period) * amp, 0); });
}
// тонкая сетка пола (как на сайте): плитка-клетка с повтором, к краям гаснет; аддитивная и «непрозрачная», чтобы её видело стекло
export function floorGrid(scene, renderer, { y = -3, cx = 0, cz = -2, w = 70, d = 36, cell = 1.2, k = 0.11 } = {}) {
  const c = cv(128, 128), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 0, 3, 128);
  const t = tex(c, renderer); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / cell, d / cell); t.anisotropy = 8; t.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(w, d, 24, 24), cols = [], P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / (w / 2), z = P.getY(i) / (d / 2), f = Math.max(0, 1 - Math.hypot(x * 1.0, z * 1.25)) ** 1.6 * k; cols.push(f, f, f); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, blending: THREE.AdditiveBlending, transparent: false, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(cx, y + 0.004, cz); m.renderOrder = 1; scene.add(m); return m;
}

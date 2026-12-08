// Сцены 4–8 · пять удобств терминала; сверху стеклянная полоса «этап N из 5» с ползунком. Станции стоят в ряд, камера переезжает между ними.
// 1 Вход: окно входа (почта печатается, «Войти через Google», пароль перечёркивается) → 3D-кошелёк → из него выезжает ключ.
// 2 Пополнение: шесть сетей-каналов сходятся в торговый счёт Polygon, по каналам катятся USDC/USDT; плашка «от $15».
// 3 Скринер: таблица рынков, пять наборов; на «Без фаворита» и «Скоро закрытие» строки пересортировываются.
// 4 Аналитика: виджеты прилетают на свои слова. 5 TP/SL (BETA): цена доходит до уровня → продажа по рынку,
// исполнение чуть ниже уровня; затем завершённый рынок — монеты сами катятся в кошелёк. Всё — «Иллюстрация».
import { THREE, RoundedBoxGeometry, C, F, W, cv, tex, txt, rr, font, logoImg, illus, mirror, lerp, seg, ramp, E as EZ } from './fx.js';
import { glossFloor, glowPlane } from '../styles/src/ui.js';
import { face, redraw, slab, graphite, glassMat, glowMat, darkCard, tagCv, usdc, usdt, wallet, keyObj, glassM, orangeGlass, solidBack, stepBar, pill2D, floorGrid, dust, glint } from './kit.js';

const PX = 190;
const SX = { login: 0, deposit: 30, screener: 60, analytics: 90, tpsl: 120, pay: 137 };

// ── 1 · окно входа ──
function drawLogin(c, { chars, gHi, pw, gone }) {
  const g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(22,23,27,.55)'; rr(g, 0, 0, w, h, 40); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, 39); g.stroke();
  const L = logoImg(), lh = 64, lw = lh * L.width / L.height; g.drawImage(L, 60, 56, lw, lh);
  const w1 = txt(g, 'Pulse', 60 + lw + 20, 110, { w: 700, size: 52, col: C.t1, track: -0.02 }); txt(g, 'Market', 60 + lw + 20 + w1 + 12, 110, { w: 700, size: 52, col: C.or, track: -0.02 });
  txt(g, 'Вход', 60, 230, { w: 700, size: 76, col: C.t1, track: -0.02 });
  // почта
  txt(g, 'Почта', 60, 310, { w: 500, size: 34, fam: F.text, col: C.t2 });
  g.fillStyle = '#212227'; rr(g, 60, 330, w - 120, 100, 22); g.fill();
  if (chars > 0) txt(g, 'name@mail.com'.slice(0, chars), 92, 396, { w: 500, size: 44, fam: F.text, col: C.t1 });
  else txt(g, 'name@mail.com', 92, 396, { w: 400, size: 44, fam: F.text, col: '#4A4C54' });
  // кнопка Google (текстом)
  g.fillStyle = gHi ? 'rgba(255,77,0,.16)' : '#1D1E23'; rr(g, 60, 470, w - 120, 100, 50); g.fill();
  g.strokeStyle = gHi ? C.or : 'rgba(255,255,255,.18)'; g.lineWidth = 4; rr(g, 62, 472, w - 124, 96, 48); g.stroke();
  txt(g, 'Войти через Google', w / 2, 534, { w: 600, size: 42, fam: F.text, col: C.t1, align: 'center' });
  // пароль — перечёркивается и исчезает
  if (gone < 1) {
    g.save(); g.globalAlpha = 1 - gone;
    txt(g, 'Пароль', 60, 660, { w: 500, size: 34, fam: F.text, col: C.t2 });
    g.fillStyle = '#212227'; rr(g, 60, 680, w - 120, 100, 22); g.fill();
    txt(g, '••••••••', 92, 748, { w: 700, size: 48, col: '#5A5C64' });
    if (pw > 0) { g.fillStyle = C.or; g.fillRect(40, 724, (w - 80) * pw, 12); }
    g.restore();
  }
  g.fillStyle = C.or; rr(g, 60, h - 150, w - 120, 96, 48); g.fill();
  txt(g, 'Продолжить', w / 2, h - 86, { w: 800, size: 42, col: C.ink, align: 'center' });
}
// ── 3 · скринер ──
const MK = [[0.7, 82, '5 д', 7200], [0.55, 51, '2 ч', 120], [0.8, 12, '9 д', 13000], [0.6, 47, '12 ч', 720], [0.5, 91, '40 м', 40], [0.75, 55, '3 д', 4300]];
function rowCv(d, hot) {
  const [len, p, tl] = d, [c, g] = darkCard(1500, 118, { r: 24, hot, bg: hot ? '#22201F' : '#1C1D22' });
  g.fillStyle = 'rgba(242,243,245,.72)'; rr(g, 40, 34, 700 * len, 20, 10); g.fill();
  g.fillStyle = 'rgba(242,243,245,.22)'; rr(g, 40, 70, 420 * len, 14, 7); g.fill();
  txt(g, `${p}%`, 1100, 78, { w: 700, size: 52, col: hot ? C.or : C.t1, align: 'right' });
  txt(g, tl, 1440, 78, { w: 500, size: 44, fam: F.mono, col: C.t2, align: 'right' });
  return c;
}
function drawTabs(c, n, act) {
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  const T = ['Без фаворита', 'Скоро закрытие', null, null, null]; let x = 0;
  for (let i = 0; i < n; i++) {
    const s = T[i]; font(g, 500, 38, F.text); const w = s ? g.measureText(s).width + 64 : 150;
    g.fillStyle = act === i ? C.or : '#202127'; rr(g, x, 8, w, 84, 42); g.fill();
    if (s) txt(g, s, x + 32, 63, { w: 500, size: 38, fam: F.text, col: act === i ? C.ink : C.t1 });
    else { g.fillStyle = 'rgba(242,243,245,.25)'; rr(g, x + 34, 42, w - 68, 16, 8); g.fill(); }
    x += w + 22;
  }
}
function screenerBase() {
  const [c, g] = darkCard(1640, 1250, { r: 40, bg: '#131418' });   // высота — под все 6 строк с полем снизу
  txt(g, 'Скринер', 70, 110, { w: 700, size: 64, col: C.t1, track: -0.02 });
  txt(g, 'РЫНОК', 100, 330, { w: 500, size: 30, fam: F.mono, col: C.t3, track: 0.1 });
  txt(g, 'ДА', 1170, 330, { w: 500, size: 30, fam: F.mono, col: C.t3, align: 'right', track: 0.1 });
  txt(g, 'ДО ЗАКРЫТИЯ', 1510, 330, { w: 500, size: 30, fam: F.mono, col: C.t3, align: 'right', track: 0.1 });
  return c;
}
// ── 4 · аналитика ──
function wCard(w, h, title) { const [c, g] = darkCard(w, h, { r: 32, bg: '#1A1B20' }); txt(g, title, 44, 70, { w: 500, size: 30, fam: F.mono, col: C.t2, track: 0.1 }); return [c, g]; }
function curveCv() {
  const [c, g] = wCard(1000, 420, 'ПОРТФЕЛЬ');
  const P = [0.3, 0.34, 0.31, 0.42, 0.4, 0.47, 0.44, 0.52, 0.58, 0.55, 0.63, 0.61, 0.7];
  const x0 = 44, x1 = 956, yT = 110, yB = 380, pt = (i) => [x0 + (x1 - x0) * i / (P.length - 1), yB - (yB - yT) * P[i]];
  const gr = g.createLinearGradient(0, yT, 0, yB); gr.addColorStop(0, 'rgba(255,77,0,.35)'); gr.addColorStop(1, 'rgba(255,77,0,0)');
  g.beginPath(); P.forEach((_, i) => { const [x, y] = pt(i); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.lineTo(x1, yB); g.lineTo(x0, yB); g.closePath(); g.fillStyle = gr; g.fill();
  g.beginPath(); P.forEach((_, i) => { const [x, y] = pt(i); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = '#FF5A12'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
  return c;
}
function barsCv() {
  const [c, g] = wCard(640, 420, 'ПО ДНЯМ');
  const V = [0.5, -0.3, 0.7, 0.35, -0.55, 0.8, 0.4], y0 = 250;
  g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(44, y0, 552, 3);
  V.forEach((v, i) => { g.fillStyle = v > 0 ? '#2FBF71' : '#E2363A'; const hh = Math.abs(v) * 120; rr(g, 60 + i * 76, v > 0 ? y0 - hh : y0 + 4, 48, hh, 8); g.fill(); });
  return c;
}
function ringCv(f) {
  const [c, g] = wCard(480, 420, 'УДАЧНЫЕ');
  g.lineWidth = 34; g.lineCap = 'round';
  g.strokeStyle = '#2A2B31'; g.beginPath(); g.arc(240, 250, 112, 0, 7); g.stroke();
  if (f > 0.01) { g.strokeStyle = C.or; g.beginPath(); g.arc(240, 250, 112, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.58 * f); g.stroke(); }
  txt(g, `${Math.round(58 * f)}%`, 240, 274, { w: 700, size: 66, col: C.t1, align: 'center' });
  return c;
}
function timerCv() {
  const [c, g] = wCard(480, 420, 'ВРЕМЯ В СДЕЛКЕ');
  g.strokeStyle = C.t2; g.lineWidth = 12; g.beginPath(); g.arc(240, 205, 62, 0, 7); g.stroke();
  g.lineCap = 'round'; g.beginPath(); g.moveTo(240, 205); g.lineTo(240, 162); g.moveTo(240, 205); g.lineTo(272, 222); g.stroke();
  txt(g, '1 ч 40 м', 240, 362, { w: 700, size: 58, col: C.t1, align: 'center' });
  return c;
}
function bwCv(lbl, v, good) {
  const [c, g] = darkCard(640, 200, { r: 30, bg: '#1A1B20' });
  txt(g, lbl, 44, 84, { w: 500, size: 30, fam: F.mono, col: C.t2, track: 0.1 });
  txt(g, v, 596, 150, { w: 700, size: 70, col: good ? '#4ADE80' : '#FF6B6B', align: 'right' });
  return c;
}
// ── 5 · TP/SL ──
const PATH = [0.3, 0.33, 0.29, 0.36, 0.42, 0.39, 0.47, 0.53, 0.5, 0.58, 0.63, 0.61, 0.68, 0.72];
const LVL = 0.72;
function drawChart(c, { prog, sell, gap }) {
  const g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(21,22,26,.55)'; rr(g, 0, 0, w, h, 36); g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, 35); g.stroke();
  const x0 = 70, x1 = 1040, yT = 90, yB = h - 90, Y = (v) => yB - (yB - yT) * v;
  g.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k <= 4; k++) g.fillRect(x0, yT + (yB - yT) * k / 4, x1 - x0 + 200, 2);
  // уровни: тейк-профит (оранжевый пунктир) и стоп-лосс (серый)
  g.fillStyle = C.or; for (let x = x0; x < w - 60; x += 44) g.fillRect(x, Y(LVL) - 4, 26, 8);
  g.fillStyle = '#6B6D75'; for (let x = x0; x < w - 60; x += 44) g.fillRect(x, Y(0.18) - 3, 26, 6);
  txt(g, 'ТЕЙК-ПРОФИТ', w - 70, Y(LVL) - 24, { w: 500, size: 32, fam: F.mono, col: C.or, align: 'right', track: 0.08 });
  txt(g, 'СТОП-ЛОСС', w - 70, Y(0.18) - 22, { w: 500, size: 32, fam: F.mono, col: C.t3, align: 'right', track: 0.08 });
  // линия цены
  const n = (PATH.length - 1) * prog, pt = (i) => [x0 + (x1 - x0) * i / (PATH.length - 1), Y(PATH[i])];
  g.beginPath(); for (let i = 0; i <= Math.floor(n); i++) { const [x, y] = pt(i); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  const fi = Math.floor(n), fr = n - fi;
  if (fi < PATH.length - 1) { const [xa, ya] = pt(fi), [xb, yb] = pt(fi + 1); g.lineTo(xa + (xb - xa) * fr, ya + (yb - ya) * fr); }
  g.strokeStyle = '#F2F3F5'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
  if (sell > 0) {
    const [xt, yt] = pt(PATH.length - 1);
    g.globalAlpha = sell; g.fillStyle = C.or; g.beginPath(); g.arc(xt, yt, 20, 0, 7); g.fill();
    // исполнение по рынку: чуть ниже уровня
    const ye = Y(LVL - 0.06), xe = xt + 120;
    g.fillStyle = '#F2F3F5'; g.beginPath(); g.arc(xe, ye, 18, 0, 7); g.fill();
    g.strokeStyle = 'rgba(242,243,245,.6)'; g.lineWidth = 5; g.beginPath(); g.moveTo(xt + 20, yt + 6); g.lineTo(xe - 16, ye - 6); g.stroke();
    if (gap > 0) {
      g.globalAlpha = gap; g.fillStyle = 'rgba(255,77,0,.22)'; g.fillRect(xe + 34, yt, 40, ye - yt);
      g.fillStyle = C.or; g.fillRect(xe + 34, yt - 2, 40, 5); g.fillRect(xe + 34, ye - 2, 40, 5);
      txt(g, 'разница', xe + 90, (yt + ye) / 2 + 12, { w: 600, size: 36, fam: F.text, col: C.or });
    }
    g.globalAlpha = 1;
  }
}
function doneCv() {
  const [c, g] = darkCard(1000, 560, { r: 36, hot: true, bg: '#16171B' });
  txt(g, 'РЫНОК ЗАВЕРШЁН', 60, 100, { w: 500, size: 36, fam: F.mono, col: C.or, track: 0.1 });
  g.fillStyle = 'rgba(242,243,245,.72)'; rr(g, 60, 160, 640, 26, 13); g.fill();
  g.fillStyle = 'rgba(242,243,245,.25)'; rr(g, 60, 210, 420, 18, 9); g.fill();
  g.fillStyle = '#202127'; rr(g, 60, 300, 880, 180, 28); g.fill();
  txt(g, 'Итог: Да', 100, 410, { w: 700, size: 70, col: C.t1 });
  g.strokeStyle = '#4ADE80'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(800, 390); g.lineTo(840, 430); g.lineTo(900, 350); g.stroke();
  return c;
}

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08090B'); scene.environment = env;
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 300);
  const FY = -3.4;
  Object.values(SX).forEach((x, i) => { if (i < 5) glowPlane(scene, renderer, { x, y: 1, z: -10, w: 36, h: 17, opacity: 0.32 }); });
  glossFloor(scene, [], { y: FY, center: [70, -1], warm: [70, -3], size: [400, 60] });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.9); top.position.set(-4, 10, 6); scene.add(top);
  const rim = new THREE.DirectionalLight(C.or, 4); rim.position.set(0, 3, -10); scene.add(rim);
  const keyL = new THREE.DirectionalLight('#ffffff', 1.3); keyL.position.set(7, 6, 10); scene.add(keyL);
  solidBack(scene);
  floorGrid(scene, renderer, { y: FY, cx: 68, w: 200, d: 36, cell: 1.2 });
  dust(scene, renderer, { n: 700, center: [68, FY + 4.5, -2], box: [180, 12, 14] });
  const groups = [];
  const G = (x) => { const g = new THREE.Group(); g.position.x = x; scene.add(g); groups.push(g); return g; };

  // 1 · вход
  const g1 = G(SX.login);
  const lc = cv(1000, 1000); drawLogin(lc, { chars: 0, gHi: 0, pw: 0, gone: 0 });
  const win = new THREE.Group(); const wb = new THREE.Mesh(new RoundedBoxGeometry(1000 / PX, 1000 / PX, 0.2, 6, 0.26), glassM({ rough: 0.2, att: '#AEB6C8', attD: 6 })); const wf = face(lc, renderer, PX); wf.position.z = 0.105; win.add(wb, wf);
  win.position.set(-3.1, 0.3, 0); win.rotation.y = 0.12; win.scale.setScalar(1.12); g1.add(win);
  const wal = wallet(renderer); wal.position.set(3.9, -0.35, 0.5); wal.rotation.y = -0.25; g1.add(wal);
  const key = keyObj(); key.scale.setScalar(0.8); g1.add(key);
  const tagAuto = face(tagCv('СОЗДАН АВТОМАТИЧЕСКИ', { size: 34 }), renderer, 125), tagKey = face(tagCv('ЭКСПОРТ КЛЮЧА', { hot: true, size: 34 }), renderer, 125);
  tagAuto.position.set(3.9, -2.05, 1.4); tagKey.position.set(3.9, 3.05, 1.0); g1.add(tagAuto, tagKey);
  const wLight = new THREE.PointLight(C.or, 0, 8, 2); wLight.position.set(3.6, 0.5, 3); g1.add(wLight);

  // 2 · пополнение
  const g2 = G(SX.deposit);
  const NETS = ['BSC', 'Polygon', 'Ethereum', 'Base', 'Arbitrum', 'Optimism'];
  const ACC = new THREE.Vector3(3.0, 0.1, 0);
  const tubeOff = glassM({ rough: 0.15, att: '#AEB6C8', attD: 3 }), tubeOn = orangeGlass({ rough: 0.1, attD: 0.6 });
  const curves = NETS.map((_, i) => { const y = 2.0 - i * 0.88; return new THREE.CubicBezierCurve3(new THREE.Vector3(-4.6, y, 0), new THREE.Vector3(-1.8, y, 0), new THREE.Vector3(0.2, 0.1, 0), ACC.clone()); });
  const tubes = curves.map((cu) => { const m = new THREE.Mesh(new THREE.TubeGeometry(cu, 80, 0.13, 14, false), tubeOff); g2.add(m); return m; });
  const netCv = (s) => { const c = cv(420, 100), g = c.getContext('2d'); txt(g, s, 410, 70, { w: 600, size: 54, col: C.t1, align: 'right', track: -0.01 }); return c; };
  NETS.forEach((s, i) => { const f = face(netCv(s), renderer, 190); f.position.set(-4.9 - 1.1, 2.0 - i * 0.88, 0); g2.add(f); });
  const accC = (() => { const [c, g] = darkCard(900, 560, { r: 40, hot: true, bg: '#16171B' }); txt(g, 'ТОРГОВЫЙ СЧЁТ', 60, 110, { w: 500, size: 38, fam: F.mono, col: C.or, track: 0.1 }); txt(g, 'Polygon', 60, 270, { w: 800, size: 120, col: C.t1, track: -0.03 }); txt(g, 'USDC', 60, 420, { w: 600, size: 56, fam: F.mono, col: C.t2 }); return c; })();
  const acc = slab(accC, renderer, { px: 200 }); acc.position.set(5.6, 0.1, 0); g2.add(acc);
  const min = slab((() => { const [c, g] = darkCard(700, 300, { r: 44, bg: '#16171B' }); txt(g, 'от', 60, 200, { w: 500, size: 70, fam: F.text, col: C.t2 }); txt(g, '$15', 640, 222, { w: 800, size: 170, col: C.or, align: 'right', track: -0.03 }); return c; })(), renderer, { px: 210 });
  min.position.set(5.6, 2.25, 0.6); g2.add(min);
  g2.position.x -= 0.7;   // счёт Polygon не упирается в правый край кадра
  const bigU = usdc(renderer, 0.85), bigT = usdt(renderer, 0.85); bigU.position.set(-1.6, 2.55, 1); bigT.position.set(0.5, 2.55, 1); g2.add(bigU, bigT);
  const flow = []; for (let j = 0; j < 6; j++) { const m = (j % 2 ? usdt : usdc)(renderer, 0.27); g2.add(m); flow.push(m); }

  // 3 · скринер
  const g3 = G(SX.screener);
  const sb = slab(screenerBase(), renderer, { px: PX }); sb.position.set(0, 0.2 + (1080 - 1250) / PX / 2, -0.2); g3.add(sb);
  const tabC = cv(1500, 100); drawTabs(tabC, 0, -1); const tabF = face(tabC, renderer, PX); tabF.position.set(-1640 / PX / 2 + 70 / PX + 1500 / PX / 2, 0.2 + 1080 / PX / 2 - 190 / PX, 0.05); g3.add(tabF);
  const rows = MK.map((d) => { const n = face(rowCv(d, false), renderer, PX), h = face(rowCv(d, true), renderer, PX); h.visible = false; const g = new THREE.Group(); g.add(n, h); g3.add(g); return { g, n, h, d }; });
  g3.scale.setScalar(0.92); g3.position.y = 0.35;
  const ord0 = [0, 1, 2, 3, 4, 5], ordFav = [...ord0].sort((a, b) => Math.abs(MK[a][1] - 50) - Math.abs(MK[b][1] - 50)), ordSoon = [...ord0].sort((a, b) => MK[a][3] - MK[b][3]);
  const rank = (ord) => { const r = []; ord.forEach((k, i) => (r[k] = i)); return r; };
  const R0 = rank(ord0), RF = rank(ordFav), RS = rank(ordSoon);
  const rowY = (i) => 0.2 + 1080 / PX / 2 - 430 / PX - i * 0.72;

  // 4 · аналитика
  const g4 = G(SX.analytics);
  const base4 = slab((() => { const [c, g] = darkCard(1900, 1160, { r: 44, bg: '#121317' }); txt(g, 'Аналитика', 70, 104, { w: 700, size: 60, col: C.t1, track: -0.02 }); return c; })(), renderer, { px: PX });
  base4.position.set(0, 0.25, -0.4); g4.add(base4);
  const ringC = cv(480, 420); ringC.getContext('2d').drawImage(ringCv(0), 0, 0);
  const W4 = [
    [face(curveCv(), renderer, PX), -4.44 + 2.63, 0.95], [face(barsCv(), renderer, PX), 2.755, 0.95],   // ниже заголовка «Аналитика»
    [face(ringC, renderer, PX), -4.44 + 1.265, -1.45], [face(timerCv(), renderer, PX), -0.445, -1.45],
    [face(bwCv('ЛУЧШАЯ', '+$3.20', true), renderer, PX), 2.755, -1.45 + 0.58], [face(bwCv('ХУДШАЯ', '−$2.10', false), renderer, PX), 2.755, -1.45 - 0.58],
  ];
  W4.forEach(([m]) => g4.add(m));

  // 5 · TP/SL и выплаты
  const g5 = G(SX.tpsl);
  const chC = cv(1500, 860); drawChart(chC, { prog: 0, sell: 0, gap: 0 });
  const ch = new THREE.Group(); const chB = new THREE.Mesh(new RoundedBoxGeometry(1500 / PX, 860 / PX, 0.2, 6, 0.26), glassM({ rough: 0.2, att: '#AEB6C8', attD: 6 })); const chF = face(chC, renderer, PX); chF.position.z = 0.105; ch.add(chB, chF);
  ch.position.set(-0.2, 0.2, 0); ch.scale.setScalar(1.08); g5.add(ch);
  const tagMkt = face(tagCv('ПРОДАЖА ПО РЫНКУ', { hot: true, size: 36 }), renderer, 125); tagMkt.position.set(1.6, -0.05, 0.8); g5.add(tagMkt);
  const gP = G(SX.pay);
  const done = slab(doneCv(), renderer, { px: 200 }); done.position.set(-3.6, 0.4, 0); done.rotation.y = 0.15; gP.add(done);
  const wal2 = wallet(renderer); wal2.position.set(3.8, -1.2, 0.4); wal2.rotation.y = -0.3; gP.add(wal2);
  const pay = []; for (let j = 0; j < 6; j++) { const m = usdc(renderer, 0.36); gP.add(m); pay.push(m); }
  const tagPay = face(tagCv('АВТОМАТИЧЕСКИ', { hot: true, size: 34 }), renderer, 125); tagPay.position.set(3.8, 1.6, 1.2); gP.add(tagPay);


  // ── время ──
  const w = (id, s, n = 1) => wt(id, s, n);
  const L = { s: SC.login.start, one: w('login', 'Первое'), mail: w('login', 'почты'), goog: w('login', 'аккаунта'), pw: w('login', 'Пароля'), no: w('login', 'нет'), wal: w('login', 'кошелёк'), auto: w('login', 'автоматически'), key: w('login', 'приватный'), exp: w('login', 'экспортировать') };
  const D = { two: w('deposit', 'Второе'), u: w('deposit', 'Ю'), t: w('deposit', 'Ю', 2), six: w('deposit', 'шести'), go: w('deposit', 'средства'), poly: w('deposit', 'Полигон'), min: w('deposit', 'Минимум') };
  const S = { three: w('screener', 'Третье'), all: w('screener', 'Все'), five: w('screener', 'пять'), fav: w('screener', 'Без'), soon: w('screener', 'Скоро') };
  const A = { four: w('analytics', 'Четвёртое'), port: w('analytics', 'портфель'), days: w('analytics', 'результаты'), pct: w('analytics', 'процент'), time: w('analytics', 'время'), best: w('analytics', 'лучшая'), worst: w('analytics', 'худшая') };
  const T = { five: w('tpsl', 'пятое'), lvl: w('tpsl', 'уровень'), sold: w('tpsl', 'продаётся'), beta: w('tpsl', 'бета'), mkt: w('tpsl', 'продажа'), diff: w('tpsl', 'итоговая'), pay: w('tpsl', 'выплаты'), auto: w('tpsl', 'автоматически', 2) };
  const mid = (a, b) => (SC[a].end + SC[b].start) / 2;
  const TR = [[mid('login', 'deposit'), SX.deposit], [mid('deposit', 'screener'), SX.screener], [mid('screener', 'analytics'), SX.analytics], [mid('analytics', 'tpsl'), SX.tpsl], [T.pay - 0.2, SX.pay]];

  cue(L.s + 0.1, 'card', 0.7); cue(L.one, 'pop', 0.7); for (let k = 0; k < 7; k++) cue(L.mail + k * 0.1, 'type', 0.25); cue(L.goog + 0.4, 'click', 0.7);
  cue(L.pw, 'slide', 0.6); cue(L.wal, 'pop', 0.8); cue(L.auto, 'tick', 0.6); cue(L.key, 'slide', 0.6); cue(L.exp, 'chime', 0.6);
  TR.forEach(([t]) => cue(t - 0.35, 'whoosh', 0.55));
  cue(D.two, 'pop', 0.7); cue(D.u, 'coin', 0.7); cue(D.t, 'coin', 0.7); for (let i = 0; i < 6; i++) cue(D.six + i * 0.1, 'tick', 0.45); cue(D.poly, 'card', 0.7); cue(D.min, 'hit', 0.7);
  cue(S.three, 'pop', 0.7); cue(S.all, 'slide', 0.6); for (let i = 0; i < 5; i++) cue(S.five + i * 0.1, 'tick', 0.45); cue(S.fav, 'click', 0.7); cue(S.soon, 'click', 0.7);
  cue(A.four, 'pop', 0.7); [A.port, A.days, A.pct, A.time, A.best, A.worst].forEach((t) => cue(t, 'card', 0.55));
  cue(T.five, 'pop', 0.7); cue(T.lvl, 'riser', 0.45); cue(T.sold, 'hit', 0.7); cue(T.beta, 'tick', 0.6); cue(T.mkt, 'card', 0.6); cue(T.diff, 'marker', 0.5);
  for (let j = 0; j < 6; j++) cue(T.pay + 0.7 + j * 0.3, 'coin', 0.4);
  mus(L.s - 0.2, 'lift'); mus(T.pay - 0.3, 'soft');

  const q = (x, n = 20) => Math.round(x * n) / n;
  let lSt = '', tSt = '', rSt = '', cSt = '';
  function frame(t) {
    // 1 · вход
    const wa = EZ.out(seg(t, L.s - 0.2, L.s + 0.7)); win.position.z = -3 * (1 - wa); win.position.y = 0.3 - (1 - wa) * 0.6;
    const chars = Math.round(13 * seg(t, L.mail - 0.1, L.mail + 0.7)), gHi = t > L.goog + 0.3 ? 1 : 0, pw = q(EZ.inOut(seg(t, L.pw - 0.05, L.pw + 0.35))), gone = q(ramp(t, L.no + 0.1, 0.5));
    const ls = `${chars}|${gHi}|${pw}|${gone}`; if (ls !== lSt) { drawLogin(lc, { chars, gHi, pw, gone }); redraw(wf); lSt = ls; }
    const wu = EZ.back(seg(t, L.wal - 0.15, L.wal + 0.45)); wal.visible = wu > 0.002; wal.scale.setScalar(Math.max(0.002, wu) * 1.3); wal.rotation.y = -0.25 + (1 - wu) * 1.5;
    wal.userData.flap.rotation.x = -0.9 * EZ.inOut(seg(t, L.key - 0.4, L.key)) ;
    const ku = EZ.out(seg(t, L.key - 0.1, L.key + 0.8));
    key.visible = ku > 0.01; key.position.set(lerp(3.6, 2.9, ku), lerp(0.15, 2.0, ku), lerp(0.5, 1.5, ku)); key.rotation.set(0.2, -0.3 + Math.sin(t * 1.3) * 0.15 * ku, lerp(1.4, 0.15, ku));
    const au = EZ.back(seg(t, L.auto - 0.1, L.auto + 0.3)); tagAuto.visible = au > 0.01; tagAuto.scale.setScalar(Math.max(0.01, au));
    const eu = EZ.back(seg(t, L.exp - 0.1, L.exp + 0.3)); tagKey.visible = eu > 0.01; tagKey.scale.setScalar(Math.max(0.01, eu));
    wLight.intensity = 20 * wu;
    // 2 · пополнение
    tubes.forEach((m, i) => { m.material = t > D.six + i * 0.1 ? tubeOn : tubeOff; });
    [[bigU, D.u], [bigT, D.t]].forEach(([m, t0]) => { const u = EZ.back(seg(t, t0 - 0.1, t0 + 0.4)), o = EZ.inOut(seg(t, D.six + 0.2, D.six + 0.9)); m.visible = u > 0.01 && o < 0.99; m.scale.setScalar(Math.max(0.01, u * (1 - o))); m.rotation.y = (1 - u) * 5 + Math.sin(t) * 0.2; });
    flow.forEach((m, j) => {
      const i = j, st = D.six + 0.3 + i * 0.12;
      const ph = (t - st) * 0.5; m.visible = ph > 0 && ph < 1;
      if (m.visible) { curves[i].getPoint(ph, m.position); m.position.z += 0.05; const sc = Math.min(1, ph / 0.08, (1 - ph) / 0.08); m.scale.setScalar(Math.max(0.01, sc)); }
    });
    acc.scale.setScalar(1 + 0.06 * Math.max(0, Math.sin(Math.PI * seg(t, D.poly - 0.1, D.poly + 0.5))));
    acc.userData.face.material.color.setScalar(lerp(0.75, 1.1, ramp(t, D.poly - 0.2, 0.4)));
    const mu = EZ.back(seg(t, D.min - 0.1, D.min + 0.4)); min.visible = mu > 0.01; min.scale.setScalar(Math.max(0.01, mu));
    // 3 · скринер
    const nT = Math.round(5 * seg(t, S.five - 0.05, S.five + 0.5)), act = t > S.soon - 0.05 ? 1 : t > S.fav - 0.05 ? 0 : -1;
    const ts = `${nT}|${act}`; if (ts !== tSt) { drawTabs(tabC, nT, act); redraw(tabF); tSt = ts; }
    const fv = EZ.inOut(seg(t, S.fav, S.fav + 0.6)), sn = EZ.inOut(seg(t, S.soon, S.soon + 0.6));
    rows.forEach(({ g, n, h }, k) => {
      const u = EZ.out(seg(t, S.all - 0.2 + R0[k] * 0.08, S.all + 0.4 + R0[k] * 0.08));
      const r = lerp(lerp(R0[k], RF[k], fv), RS[k], sn);
      g.visible = u > 0.01; g.position.set(0, rowY(r), 0.12 + (1 - u) * 1.5 + Math.sin(Math.PI * fv) * 0.25 * (RF[k] !== R0[k]) + Math.sin(Math.PI * sn) * 0.25 * (RS[k] !== RF[k]));
      const hot = act === 0 ? RF[k] < 3 : act === 1 ? RS[k] < 3 : false;
      n.visible = !hot; h.visible = hot;
    });
    // 4 · аналитика
    const wT = [A.port, A.days, A.pct, A.time, A.best, A.worst];
    W4.forEach(([m, x, y], i) => { const u = EZ.out(seg(t, wT[i] - 0.15, wT[i] + 0.5)); m.visible = u > 0.01; m.position.set(x, y + 0.25, lerp(-3, 0.1, u)); m.scale.setScalar(lerp(0.8, 1, u)); });
    const rf = q(EZ.out(seg(t, A.pct, A.pct + 0.9)), 30); if (`${rf}` !== rSt) { const g = ringC.getContext('2d'); g.clearRect(0, 0, 480, 420); g.drawImage(ringCv(rf), 0, 0); redraw(W4[2][0]); rSt = `${rf}`; }
    // 5 · TP/SL
    const prog = q(EZ.inOut(seg(t, T.five, T.sold + 0.2)), 60), sell = q(ramp(t, T.mkt - 0.1, 0.35)), gap = q(ramp(t, T.diff - 0.1, 0.4));
    const cs = `${prog}|${sell}|${gap}`; if (cs !== cSt) { drawChart(chC, { prog, sell, gap }); redraw(chF); cSt = cs; }
    const mm = EZ.back(seg(t, T.mkt - 0.1, T.mkt + 0.35)); tagMkt.visible = mm > 0.01; tagMkt.scale.setScalar(Math.max(0.01, mm));
    pay.forEach((m, j) => {
      const u = seg(t, T.pay + 0.6 + j * 0.3, T.pay + 1.5 + j * 0.3);
      m.visible = u > 0 && u < 1;
      const a = new THREE.Vector3(-1.4, 0.0, 0.6), b = new THREE.Vector3(3.8, -0.4, 0.8);
      m.position.copy(a).lerp(b, u); m.position.y += Math.sin(Math.PI * u) * 1.8; m.rotation.z = -u * 8;
    });
    wal2.userData.flap.rotation.x = -0.7 * ramp(t, T.pay + 0.3, 0.4);
    const pu = EZ.back(seg(t, T.auto - 0.1, T.auto + 0.3)); tagPay.visible = pu > 0.01; tagPay.scale.setScalar(Math.max(0.01, pu));
    // камера
    let x = SX.login, bump = 0;
    for (const [tt, xs] of TR) { const u = EZ.inOut(seg(t, tt - 0.6, tt + 0.6)); if (u > 0) { const xp = x; x = lerp(xp, xs, u); bump = Math.max(bump, Math.sin(Math.PI * u)); } }
    camera.position.set(x + 0.4, 1.2 + bump * 0.6, 21.5 + bump * 3);
    camera.lookAt(x, 0.15, 0);
    return { focus: 21.5, aperture: 0, maxBlur: 8, bloom: [0.55, 0.5, 0.92], vig: 0.55, ca: 0.8, tm: 0, lock: 1 };
  }
  const STEP = [L.one, D.two, S.three, A.four, T.five];
  function overlay(ctx, t) {
    // полоса «этап N из 5»: стеклянная, ползунок переезжает вместе с камерой
    let pos = 0; TR.slice(0, 4).forEach(([tt]) => { pos += EZ.inOut(seg(t, tt - 0.5, tt + 0.5)); });
    stepBar(ctx, pos, ramp(t, STEP[0] - 0.4, 0.4));
    pill2D(ctx, 'BETA', 410 + 220 * 4.5, 166, { size: 24, hot: true, a: ramp(t, T.beta - 0.1, 0.3) });
    illus(ctx, ramp(t, SC.login.start, 0.4));
    pill2D(ctx, 'ПРИ ПЕРЕВОДЕ ИЗ ДРУГОЙ СЕТИ — КОМИССИЯ ЗА КОНВЕРТАЦИЮ', W / 2, 168, { size: 22, a: ramp(t, D.go, 0.4) * (1 - ramp(t, SC.deposit.end + 0.2, 0.3)) });
  }
  return { scene, camera, frame, overlay };
}

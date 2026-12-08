// Сцена 2 · «кто есть кто». Тёмный стол-досье: на нём три листа — Kalshi, Polymarket, Pulse Market. Факты
// дописываются на листы по ходу рассказа (с маркером), а то, что можно показать предметом, лежит рядом в 3D:
// печать CFTC ставится на лист Kalshi, рядом падает стопка монет $; у Polymarket — цепочка стеклянных блоков и USDC;
// у Pulse Market — стеклянный планшет-терминал, к которому от цепочки идёт оранжевая нить («рынки те же»).
// За столом — серый аватар-ведущий в приглушённом оранжевом контровом свете: смотрит и показывает на нужный лист.
import { THREE, RoundedBoxGeometry, C, F, W, cv, tex, txt, rr, font, logoImg, lerp, seg, ramp, E as EZ } from './fx.js';
import { glowPlane } from '../styles/src/ui.js';
import { glassM, orangeGlass, glowMat, usdc, dollar, pulseScreen, brands, BRANDS, KALSHI, dust, glint, solidBack } from './kit.js';
import { avatar } from './avatar.js';
import { host25d } from './host25d.js';

const PW = 1200, PH = 1640, PPX = 300;            // лист: холст и плотность (4.0 × 5.47 ед.)
const INK = '#1D1E22', GREY = '#7A7C84', MARK = 'rgba(255,92,26,.30)';
let BASE = null;
function paperBase() {
  if (BASE) return BASE;
  const c = cv(PW, PH), g = c.getContext('2d');
  g.fillStyle = '#ECEAE5'; g.fillRect(0, 0, PW, PH);
  let s = 5; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26000; i++) { const v = R() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${0.025 + R() * 0.03})`; g.fillRect(R() * PW, R() * PH, 1 + R() * 2, 1 + R() * 2); }
  const vg = g.createRadialGradient(PW / 2, PH / 2, PH * 0.3, PW / 2, PH / 2, PH * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,40,20,.10)');
  g.fillStyle = vg; g.fillRect(0, 0, PW, PH);
  return (BASE = c);
}
// значение «пишется» слева направо, затем маркер; strike — зачёркивание
function row(g, y, label, value, p, { size = 96, strike = 0, mark = true } = {}) {
  if (p <= 0) return;
  txt(g, label, 90, y, { w: 500, size: 36, fam: F.mono, col: GREY, track: 0.1 });
  font(g, 700, size, F.disp); g.letterSpacing = `${-0.02 * size}px`; let s = size; while (g.measureText(value).width > PW - 180 && s > 50) { s -= 4; font(g, 700, s, F.disp); g.letterSpacing = `${-0.02 * s}px`; }
  const w = g.measureText(value).width; g.letterSpacing = '0px';
  const wp = Math.min(1, p / 0.8);
  if (mark && p > 0.8) { g.fillStyle = MARK; const m = Math.min(1, (p - 0.8) / 0.2); g.fillRect(80, y + 56, (w + 24) * m, s * 0.62); }
  g.save(); g.beginPath(); g.rect(0, y, 90 + w * wp + 4, s * 1.4); g.clip();
  txt(g, value, 90, y + 40 + s * 0.78, { w: 700, size: s, col: INK, track: -0.02 }); g.restore();
  if (strike > 0) { g.fillStyle = '#E8541A'; g.fillRect(80, y + 40 + s * 0.48, (w + 24) * strike, 12); }
}
function header(g, n, kind) {
  txt(g, `ДОСЬЕ · 0${n}`, 90, 100, { w: 500, size: 36, fam: F.mono, col: GREY, track: 0.12 });
  txt(g, kind === 'pulse' ? 'ТЕРМИНАЛ' : 'ПЛОЩАДКА', PW - 90, 100, { w: 500, size: 36, fam: F.mono, col: GREY, align: 'right', track: 0.12 });
  g.fillStyle = 'rgba(29,30,34,.18)'; g.fillRect(90, 440, PW - 180, 4);
}
function stampImprint(g, cx, cy) {
  g.save(); g.translate(cx, cy); g.rotate(-0.07); g.globalAlpha = 0.9;
  g.strokeStyle = '#E8541A'; g.lineWidth = 14; rr(g, -230, -95, 460, 190, 24); g.stroke(); g.lineWidth = 5; rr(g, -210, -75, 420, 150, 16); g.stroke();
  txt(g, 'CFTC', 0, 30, { w: 800, size: 118, col: '#E8541A', align: 'center', track: 0.02 });
  txt(g, 'РЕГУЛЯТОР США', 0, 66, { w: 600, size: 26, fam: F.mono, col: '#E8541A', align: 'center', track: 0.16 });
  g.globalCompositeOperation = 'destination-out'; let s = 3; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 380; i++) { g.globalAlpha = 0.25 + R() * 0.5; g.beginPath(); g.arc(-230 + R() * 460, -95 + R() * 190, 1 + R() * 5, 0, 7); g.fill(); }
  g.restore();
}
// обводка от руки: эллипс рисуется по ходу p
function ring(g, cx, cy, rx, ry, p, rot = -0.05) {
  if (p <= 0) return;
  g.save(); g.translate(cx, cy); g.rotate(rot); g.strokeStyle = '#E8541A'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath();
  const a0 = -2.5, n = 80, A = p * Math.PI * 2.12;
  for (let i = 0; i <= n; i++) { const a = a0 + A * i / n, k = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.05 * i / n; const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); g.restore();
}
function sheetKalshi(c, st) {
  const g = c.getContext('2d'); g.drawImage(paperBase(), 0, 0); header(g, 1, 'k');
  const wk = txt(g, 'Kalshi', 84, 360, { w: 700, size: 210, col: KALSHI, track: -0.03 });
  if (st[5] > 0) { g.fillStyle = '#E8541A'; rr(g, 80, 392, (wk + 10) * st[5], 16, 8); g.fill(); }
  row(g, 520, 'ТИП', 'Биржа · США', st[0]);
  if (st[1] > 0) { txt(g, 'НАДЗОР', 90, 860, { w: 500, size: 36, fam: F.mono, col: GREY, track: 0.1 }); stampImprint(g, 330, 1010); }
  ring(g, 330, 1010, 300, 150, st[3]);
  row(g, 1200, 'РАСЧЁТЫ', 'Доллары, $', st[2]);
  ring(g, 340, 1305, 300, 105, st[4], 0.03);
}
function sheetPoly(c, st) {
  const g = c.getContext('2d'); g.drawImage(paperBase(), 0, 0); header(g, 2, 'p');
  const L = BRANDS.polyBlue, w = 820, h = w * L.height / L.width; g.drawImage(L, 90, 140, w, h);   // официальный логотип, без изменений
  row(g, 520, 'ТИП', 'Международная площадка', st[0]);
  row(g, 860, 'ОСНОВА', 'Блокчейн', st[1]);
  row(g, 1200, 'РАСЧЁТЫ', 'USDC', st[2]);
}
function sheetPulse(c, st) {
  const g = c.getContext('2d'); g.drawImage(paperBase(), 0, 0); header(g, 3, 'pulse');
  const L = logoImg(), lh = 120, lw = lh * L.width / L.height; g.drawImage(L, 90, 230, lw, lh);
  const w1 = txt(g, 'Pulse', 90 + lw + 34, 336, { w: 700, size: 136, col: INK, track: -0.03 }); txt(g, 'Market', 90 + lw + 34 + w1 + 26, 336, { w: 700, size: 136, col: C.or, track: -0.03 });
  row(g, 500, 'ЭТО НЕ', 'Отдельная биржа', st[0], { size: 88, mark: false, strike: st[1] });
  row(g, 760, 'ЭТО', 'Терминал Polymarket', st[2], { size: 88 });
  row(g, 1020, 'РЫНКИ И ЛИКВИДНОСТЬ', 'Те же', st[3], { size: 88 });
  row(g, 1280, 'ИНТЕРФЕЙС', 'Другой', st[4], { size: 88 });
}

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  await brands();
  if (!BRANDS.polyBlue) { const im = new Image(); im.src = 'assets/brands/polymarket-logo-blue-full.png'; await im.decode(); BRANDS.polyBlue = im; }
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#09090B'); scene.environment = env; scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog('#09090B', 30, 62);
  const camera = new THREE.PerspectiveCamera(30, W / 1080, 0.3, 200);

  // стол: тёмная плита с мелкой фактурой и фаской
  const dc = cv(1024, 1024), dg = dc.getContext('2d'); dg.fillStyle = '#808080'; dg.fillRect(0, 0, 1024, 1024);
  { let s = 11; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 60000; i++) { const v = R() > 0.5 ? 255 : 0; dg.fillStyle = `rgba(${v},${v},${v},${0.04 + R() * 0.05})`; dg.fillRect(R() * 1024, R() * 1024, 1 + R() * 2, 1 + R() * 2); } }
  const dt = tex(dc, renderer, false); dt.wrapS = dt.wrapT = THREE.RepeatWrapping; dt.repeat.set(4, 2);
  const desk = new THREE.Mesh(new RoundedBoxGeometry(24, 0.6, 10.4, 4, 0.16), new THREE.MeshPhysicalMaterial({ color: '#1B1C21', roughness: 0.52, roughnessMap: dt, bumpMap: dt, bumpScale: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.25 }));
  desk.position.set(0, -0.3, 0.2); desk.receiveShadow = true; desk.castShadow = true; scene.add(desk);
  // свет: тёплый ключ сверху-слева с мягкой тенью, приглушённый оранжевый контровой на ведущего, слабая заливка
  const key = new THREE.SpotLight('#FFF1E4', 420, 0, 0.62, 0.9, 2); key.position.set(-8, 17, 12); key.target.position.set(0, 0, 0.6);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004; scene.add(key, key.target);
  const rimR = new THREE.SpotLight('#D9682E', 620, 0, 0.42, 0.8, 2); rimR.position.set(7, 9, -13); rimR.target.position.set(0, 4, -6.2); scene.add(rimR, rimR.target);
  const rimL = new THREE.SpotLight('#C25A26', 380, 0, 0.42, 0.8, 2); rimL.position.set(-8, 7, -12); rimL.target.position.set(0, 3.5, -6.2); scene.add(rimL, rimL.target);
  scene.add(new THREE.HemisphereLight('#9AA4C0', '#1A0D06', 0.35));
  glowPlane(scene, renderer, { x: 0, y: 3.5, z: -18, w: 44, h: 20, opacity: 0.2 });
  solidBack(scene);
  dust(scene, renderer, { n: 160, center: [0, 4, -2], box: [26, 9, 12], size: 0.06 });
  glint(scene, { amp: 0.35, period: 12 });

  // ведущий
  const HQ = new URLSearchParams(location.search).get('host'), HV = HQ === '3d' ? null : (HQ || 'A');   // ведущий: 2.5D «Вырезка» (A); ?host=B|C — пробы, ?host=3d — объёмный манекен
  const host = HV ? host25d(HV, renderer) : avatar(); if (HV) host.position.set(0, 0, -4.4); else { host.position.set(0, -2.9, -5.3); host.scale.setScalar(1.3); } scene.add(host);

  // листы
  const mkSheet = (draw, x, z, ry) => {
    const c = cv(PW, PH); draw(c, [0, 0, 0, 0, 0, 0]);
    const t = tex(c, renderer); const geo = new THREE.PlaneGeometry(PW / PPX, PH / PPX, 8, 10);
    const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x0 = P.getX(i), y0 = P.getY(i); P.setZ(i, 0.05 * (x0 / 2) ** 2 + 0.03 * Math.max(0, -y0 / 2.7) ** 2); }   // лёгкий изгиб
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, envMapIntensity: 0.15 }));
    m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.012, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    return { m, c, t, draw, home: new THREE.Vector3(x, 0.012, z), ry, key: '' };
  };
  const sK = mkSheet(sheetKalshi, -6.2, 0.4, 0.07), sP = mkSheet(sheetPoly, 0, 0.6, -0.02), sS = mkSheet(sheetPulse, 6.2, 0.4, -0.07);
  const sheets = [sK, sP, sS];
  // точка на листе (координаты холста) → мир
  const onSheet = (sh, cx, cy, y = 0) => { const p = new THREE.Vector3((cx / PW - 0.5) * PW / PPX, -(cy / PH - 0.5) * PH / PPX, y); sh.m.updateMatrixWorld(); return sh.m.localToWorld(p); };

  // печать CFTC
  const stamp = new THREE.Group(); scene.add(stamp);
  { const gm = new THREE.MeshPhysicalMaterial({ color: '#202126', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.34, 0.8, 3, 0.08), gm); base.position.y = 0.25;
    const rub = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.08, 0.68, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#E8541A', roughness: 0.7 })); rub.position.y = 0.04;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 24), gm); neck.position.y = 0.85;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 20), orangeGlass({ rough: 0.15, attD: 0.6 })); knob.position.y = 1.45;
    [base, rub, neck, knob].forEach((m) => { m.castShadow = true; stamp.add(m); }); }
  // монеты $ и USDC, стеклянные блоки
  const stackPos = new THREE.Vector3(-3.1, 0, 2.6), coins = [];
  for (let i = 0; i < 6; i++) { const m = dollar(renderer, 0.5); m.rotation.x = -Math.PI / 2; m.rotation.z = i * 0.9; scene.add(m); coins.push(m); }
  const blocks = [], bm = glassM({ rough: 0.08, att: '#2E5CFF', attD: 1.8, thick: 1.0 }), core = glowMat(1.0, '#6F8BFF');
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); const cube = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.78, 0.78, 5, 0.12), bm); const k = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.26, 0.26, 2, 0.05), core); g.add(cube, k); g.position.set(3.1, 0.39, -1.0 + i * 1.1); scene.add(g); blocks.push(g); }
  const links = [0, 1, 2].map((i) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 14), orangeGlass({ rough: 0.1, attD: 0.5 })); l.rotation.x = Math.PI / 2; l.position.set(3.1, 0.39, -0.45 + i * 1.1); scene.add(l); return l; });
  const uc = usdc(renderer, 0.62); uc.position.set(3.1, 0.62, 3.2); scene.add(uc);
  // планшет Pulse Market на стеклянной подставке
  const tab = pulseScreen(renderer); tab.scale.setScalar(0.62); scene.add(tab);
  const stand = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.18, 1.0, 3, 0.06), glassM({ rough: 0.12 })); stand.position.set(9.6, 0.09, -0.3); stand.rotation.y = -0.5; scene.add(stand);
  // нить «те же рынки»: от цепочки к планшету, по ней бегут бусины
  const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(3.1, 0.8, -1.0), new THREE.Vector3(4.9, 2.5, -1.5), new THREE.Vector3(7.3, 2.4, -1.1), new THREE.Vector3(8.7, 1.4, -0.5)]);
  const thread = new THREE.Mesh(new THREE.TubeGeometry(cur, 60, 0.06, 10), glowMat(1.5)); scene.add(thread);
  const beads = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), glowMat(3, '#FFB08A')); scene.add(m); return m; });

  // ── время ──
  const s = SC.who, words = s.words.map((w) => w[1]);
  const tK = wt('who', 'Калши'), tAm = wt('who', 'американская'), tCF = wt('who', 'Си'), tR1 = wt('who', 'расчёты'), tUSD = wt('who', 'долларах');
  const tP = wt('who', 'Полимаркет'), tInt = wt('who', 'международная'), tChain = wt('who', 'блокчейне'), tR2 = wt('who', 'расчёты', 2), tUSDC = wt('who', 'Ю');
  const tPM = wt('who', 'Пульс'), tNot = wt('who', 'не'), tTerm = wt('who', 'терминал'), tSame = wt('who', 'рынки'), tIf = wt('who', 'интерфейс'), tSo = wt('who', 'Поэтому'), tTask = wt('who', 'удобнее');
  // повтор в конце «нюансов»: «А если нужна регулируемая американская биржа с расчётами в долларах — это Kalshi»
  const REP = wt('caveats', 'если') - 0.35, rReg = wt('caveats', 'регулируемая'), rDol = wt('caveats', 'долларах'), rUSD = wt('caveats', 'расчетами'), rK = wt('caveats', 'Калши');
  const rST = rReg + 0.75;
  cue(rST - 0.4, 'whoosh', 0.3); cue(rST, 'hit', 0.75); cue(rST + 0.3, 'marker', 0.5); cue(rDol - 0.2, 'marker', 0.55); for (let i = 0; i < 6; i++) cue(rUSD + i * 0.06, 'coin', 0.2); cue(rK, 'marker', 0.6);
  [0, 1, 2].forEach((i) => cue(s.start - 0.5 + i * 0.16, 'card', 0.5));
  [tAm, tInt, tR1, tR2].forEach((t0) => cue(t0, 'type', 0.3));
  cue(tCF - 0.4, 'whoosh', 0.35); cue(tCF, 'hit', 0.8); for (let i = 0; i < 6; i++) cue(tUSD + i * 0.09, 'coin', 0.35);
  for (let i = 0; i < 4; i++) cue(tChain + i * 0.12, 'tick', 0.5); cue(tUSDC, 'coin', 0.6);
  cue(tPM + 0.2, 'slide', 0.5); cue(tNot + 0.5, 'marker', 0.6); cue(tTerm, 'type', 0.3); cue(tSame, 'swell', 0.45); cue(tIf, 'type', 0.3);
  [tK, tP, tPM, tSo].forEach((t0) => cue(t0 - 0.35, 'whoosh', 0.45));
  mus(s.start, 'beat');

  // план: общий → вставка «лист Kalshi» сверху → ведущий (средний) → вставка Polymarket → вставка Pulse Market → «мост» → ведущий
  const Wd = [[0.6, 11.0, 23.0], [0.6, 1.8, -0.8]], Wd2 = [[0.5, 10.6, 21.6], [0.5, 1.8, -0.9]];
  const ins = (x, z, d = 0) => [[x * 0.9 + 0.2 + d, 13 - d * 0.3, z + 9 - d * 0.6], [x * 0.96 + d * 0.5, 0, z + 0.4]];
  const Hm = [[0.4, 6.5, 12.6], [0, 2.4, -3.6]], Hm2 = [[0.1, 6.3, 11.6], [0, 2.5, -3.8]];
  const Br = [[6.0, 10.6, 15.0], [6.2, 1.2, -1.0]], Br2 = [[5.7, 10.4, 14.4], [6.0, 1.2, -1.0]];
  const CAM = [[s.start - 0.6, ...Wd], [tK - 0.7, ...Wd2], [tK + 0.5, ...ins(-6.2, 0.4)], [tUSD + 0.3, ...ins(-6.2, 0.4, 0.35)],
    [tP + 0.3, ...Hm], [tInt - 0.1, ...Hm2], [tInt + 0.6, ...ins(0, 0.6)], [tPM - 0.5, ...ins(0, 0.6, 0.3)],
    [tPM + 0.5, ...ins(6.2, 0.4)], [tSame - 0.5, ...ins(6.2, 0.4, 0.3)], [tSame + 0.6, ...Br], [tSo - 0.2, ...Br2], [tSo + 1.0, ...Hm], [s.end + 1, ...Hm2],
    [REP - 0.01, ...Hm2], [REP, [-1.2, 6.6, 12.4], [-0.9, 2.5, -3.6]], [rReg - 0.2, [-1.4, 6.5, 11.8], [-1.0, 2.5, -3.7]], [rReg + 0.55, ...ins(-6.2, 0.4)], [rK + 1.4, ...ins(-6.2, 0.4, 0.45)]];
  const v = (a) => new THREE.Vector3(...a), cp = new THREE.Vector3(), cl = new THREE.Vector3();
  function cam(t) {
    let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
    const A = CAM[i], B = CAM[i + 1], u = EZ.inOut(seg(t, A[0], B[0]));
    cp.copy(v(A[1])).lerp(v(B[1]), u); cl.copy(v(A[2])).lerp(v(B[2]), u);
    if (Math.abs(A[1][0] - B[1][0]) > 1 && A[1][1] > 9 && B[1][1] > 9) cp.y += Math.sin(Math.PI * u) * 1.2;   // перелёт дугой
    camera.position.copy(cp); camera.lookAt(cl);
  }
  // ключи жестов: [t, цель (мир), указывает 0..1, раскрыта 0..1]; между ключами — плавный переход
  const REST_R = [-1.9, 0.3, -3.2], REST_L = [1.9, 0.3, -3.2];
  const PK = [-4.7, 0.9, -1.3], PP = [1.4, 1.1, -1.3], PS = [5.6, 1.3, -2.5];   // куда показывает: Kalshi (правая), Polymarket и Pulse (левая)
  const HR = [[0, REST_R, 0, 0], [s.start + 0.1, [-3.2, 1.6, -2.8], 0, 1], [s.start + 1.0, [-3.2, 1.6, -2.8], 0, 1], [s.start + 1.6, REST_R, 0, 0],
    [tK - 0.3, REST_R, 0, 0], [tK + 0.3, PK, 1, 0], [tUSD + 0.4, PK, 1, 0], [tP - 0.1, REST_R, 0, 0],
    [tSo - 0.2, REST_R, 0, 0], [tSo + 0.4, [-2.9, 1.0, -2.0], 0, 1], [tTask - 0.4, [-2.9, 1.0, -2.0], 0, 1], [tTask + 0.2, [-1.9, 1.0, -1.8], 0, 1], [s.end + 2, [-1.9, 1.0, -1.8], 0, 1]];
  const HL = [[0, REST_L, 0, 0], [s.start + 0.1, [3.2, 1.6, -2.8], 0, 1], [s.start + 1.0, [3.2, 1.6, -2.8], 0, 1], [s.start + 1.6, REST_L, 0, 0],
    [tP - 0.1, REST_L, 0, 0], [tP + 0.35, [2.6, 1.1, -2.0], 0, 1], [tInt - 0.1, [2.6, 1.1, -2.0], 0, 1], [tInt + 0.3, PP, 1, 0], [tPM - 0.1, PP, 1, 0],
    [tPM + 0.4, PS, 1, 0], [tSame - 0.2, PS, 1, 0], [tSame + 0.3, [6.4, 1.8, -2.2], 0, 1], [tSo - 0.2, [6.4, 1.8, -2.2], 0, 1],
    [tSo + 0.4, [2.9, 1.0, -2.0], 0, 1], [tTask - 0.4, [2.9, 1.0, -2.0], 0, 1], [tTask + 0.4, [2.6, 0.8, -2.8], 0, 0.5], [s.end + 2, [2.6, 0.8, -2.8], 0, 0.5]];
  const LOOK = [[0, 'cam'], [tK - 0.2, [-6.2, 0, 0.2]], [tP - 0.3, 'cam'], [tInt - 0.1, [0, 0, 0.6]], [tPM - 0.2, [6.2, 0, 0.2]], [tSame, [8.2, 1.5, -0.6]], [tSo - 0.1, 'cam']];
  const YAW = [[0, 0], [tK - 0.2, -0.28], [tP - 0.2, 0.02], [tInt, 0.1], [tPM - 0.2, 0.28], [tSo, 0]];
  const HR2 = [[REP, [-2.9, 1.0, -2.0], 0, 1], [rReg - 0.1, [-2.9, 1.0, -2.0], 0, 1], [rReg + 0.4, PK, 1, 0], [rK + 3, PK, 1, 0]];
  const HL2 = [[REP, [2.9, 1.0, -2.0], 0, 1], [rReg - 0.1, [2.9, 1.0, -2.0], 0, 1], [rReg + 0.5, REST_L, 0, 0], [rK + 3, REST_L, 0, 0]];
  const LOOK2 = [[REP, 'cam'], [rReg, [-6.2, 0, 0.2]]], YAW2 = [[REP, 0], [rReg, -0.28]];
  const keyAt = (K, t, d = 0.45) => { let i = 0; while (i < K.length - 1 && t >= K[i + 1][0] - d) i++; const a = K[Math.max(0, i - 1)], b = K[i]; return i === 0 ? [b, b, 1] : [a, b, EZ.inOut(seg(t, b[0] - d, b[0]))]; };
  const handAt = (K, t) => { let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1] || a; const u = EZ.inOut(seg(t, a[0], b[0])); return [v(a[1]).lerp(v(b[1]), u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; };
  const lookV = (x) => (x === 'cam' ? camera.position.clone() : v(x));
  const tmpS = new THREE.Vector3();
  function frame(t) {
    cam(t);
    // листы «раздаются» на стол в начале
    sheets.forEach((sh, i) => {
      const u = EZ.out(seg(t, s.start - 0.7 + i * 0.16, s.start + 0.1 + i * 0.16));
      sh.m.position.set(sh.home.x + (1 - u) * (i - 1) * 2, 0.012 + Math.sin(Math.PI * u) * 0.5, sh.home.z + (1 - u) * 9); sh.m.rotation.z = sh.ry + (1 - u) * (i - 1) * 0.5; sh.m.visible = u > 0.001;
    });
    // текст на листах
    const q = (x) => Math.round(Math.max(0, Math.min(1, x)) * 24) / 24;
    const stK = [q(seg(t, tAm, tAm + 0.9)), t >= tCF ? 1 : 0, q(seg(t, tR1, tR1 + 0.9)), t >= REP ? q(seg(t, rST + 0.2, rST + 0.8)) : 0, t >= REP ? q(seg(t, rDol - 0.3, rDol + 0.35)) : 0, t >= REP ? q(seg(t, rK, rK + 0.45)) : 0];
    const stP = [q(seg(t, tInt, tInt + 1.0)), q(seg(t, tChain, tChain + 0.8)), q(seg(t, tR2, tR2 + 0.9))];
    const stS = [q(seg(t, tPM + 0.4, tNot + 0.6)), q(seg(t, tNot + 0.5, tNot + 1.0)), q(seg(t, tTerm, tTerm + 0.9)), q(seg(t, tSame, tSame + 0.8)), q(seg(t, tIf, tIf + 0.7))];
    [[sK, stK], [sP, stP], [sS, stS]].forEach(([sh, st]) => { const k = st.join(); if (k !== sh.key) { sh.draw(sh.c, st); sh.t.needsUpdate = true; sh.key = k; } });
    // печать: опускается на строку «Надзор» и уходит
    const at0 = onSheet(sK, 330, 1010, 0);
    const R = t >= REP, tc = R ? rST : tCF;
    const dn = Math.pow(seg(t, tc - 0.32, tc), 2), up = EZ.inOut(seg(t, tc + 0.22, tc + 0.95));
    stamp.visible = t > tc - 0.9 && up < 0.99;
    stamp.position.set(at0.x + up * 2.5 - (1 - dn) * 1.2, lerp(3.4, 0.03, dn) + up * 3.5, at0.z - (1 - dn) * 1.5 + up * 1.5); stamp.rotation.set(0, sK.ry - 0.07, (1 - dn) * 0.25 - up * 0.3);
    // монеты $ падают в стопку
    coins.forEach((m, i) => { const u = EZ.out(seg(t, tUSD - 0.2 + i * 0.09, tUSD + 0.15 + i * 0.09)); m.visible = u > 0.001; m.position.set(stackPos.x, 0.06 + i * 0.125 + (1 - u) * 3 + 0.35 * Math.sin(Math.PI * seg(t, rUSD + i * 0.06, rUSD + 0.32 + i * 0.06)), stackPos.z); });
    // блокчейн: блоки по очереди, звенья, USDC
    blocks.forEach((b, i) => { const u = EZ.back(seg(t, tChain - 0.1 + i * 0.12, tChain + 0.3 + i * 0.12)); b.visible = u > 0.001; b.scale.setScalar(Math.max(0.001, u)); b.rotation.y = (1 - u) * 1.2; });
    links.forEach((l, i) => { const u = EZ.out(seg(t, tChain + 0.4 + i * 0.1, tChain + 0.6 + i * 0.1)); l.visible = u > 0.01; l.scale.set(1, Math.max(0.01, u), 1); });
    const cu = EZ.back(seg(t, tUSDC - 0.2, tUSDC + 0.4)); uc.visible = cu > 0.001; uc.scale.setScalar(Math.max(0.001, cu)); uc.rotation.set(-0.5, (1 - cu) * 6 + Math.sin(t * 0.8) * 0.15, 0);
    // планшет встаёт на подставку
    const tb = EZ.out(seg(t, tPM - 0.1, tPM + 0.7));
    tab.visible = tb > 0.001; tab.position.set(9.6, lerp(-1.0, 1.05, tb), -0.4); tab.rotation.set(-0.3, -0.5, 0, 'YXZ'); stand.visible = tb > 0.001; stand.scale.set(Math.max(0.01, tb), 1, 1);
    const th = EZ.inOut(seg(t, tSame - 0.3, tSame + 0.5)) * (1 - EZ.inOut(seg(t, tSo, tSo + 0.9))); thread.visible = th > 0.01; thread.geometry.setDrawRange(0, Math.floor(thread.geometry.index.count * th / 6) * 6);
    beads.forEach((b, i) => { const u = ((t - tSame) * 0.5 + i / 3) % 1; b.visible = th > 0.99; if (b.visible) { cur.getPointAt(u, tmpS); b.position.copy(tmpS); b.scale.setScalar(Math.sin(Math.PI * u) + 0.01); } });
    // ведущий
    const [hr, pr, or] = handAt(R ? HR2 : HR, t), [hl, pl, ol] = handAt(R ? HL2 : HL, t);
    const [la, lb, lu] = keyAt(R ? LOOK2 : LOOK, t, 0.5), look = lookV(la[1]).lerp(lookV(lb[1]), lu);
    const [ya, yb, yu] = keyAt(R ? YAW2 : YAW, t, 0.5);
    let nod = 0; for (const w of words) { const d = t - w; if (d > -0.05 && d < 0.5) nod += 0.035 * Math.sin(Math.PI * Math.min(1, (d + 0.05) / 0.4)); }
    host.position.x = Math.sin(t * 0.33) * 0.08;
    host.userData.pose({ look, hands: [hr, hl], point: [pr, pl], open: [or, ol], nod: Math.min(0.08, nod), breath: Math.sin(t * 1.6), yaw: lerp(ya[1], yb[1], yu), tilt: Math.sin(t * 0.5) * 0.03 });
    const d = camera.position.distanceTo(cl), wide = camera.position.z > 18 ? 1 : 0;
    return { focus: d, aperture: wide ? 30 : 140, maxBlur: 9, bloom: [0.35, 0.5, 1.25], vig: 0.58, ca: 0.6, tm: 1, lock: 1 };
  }
  return { scene, camera, frame };
}

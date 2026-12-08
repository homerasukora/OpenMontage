// Сцена 3 · «что общего». A — матрица 3 × 4 (площадки × общие черты): плитки переворачиваются оранжевой галочкой
// на свои слова. B — 3D-стакан заявок (иллюстрация): заявка-«кирпич» встаёт в стакан (добавляет ликвидность — обычно
// дешевле), встречная заявка забирает уровень (дороже). Плашка «Тип заявки влияет на комиссию».
import { THREE, RoundedBoxGeometry, C, F, W, cv, tex, txt, rr, illus, mirror, lerp, seg, ramp, E as EZ } from './fx.js';
import { darkStage, face, redraw, graphite, glowMat, darkCard, label, kicker, headline } from './kit.js';

const PXT = 190, TW = 1820, TH = 900;
const COLS = [[880, 'Kalshi'], [1230, 'Polymarket'], [1600, 'Pulse Market']];
const ROWS = ['«Да» / «Нет»', 'Цена ≈ вероятность', 'Продажа до завершения', 'Комиссии'];
const RY = [300, 455, 610, 765];
function tableCv(lit) {
  const [c, g] = darkCard(TW, TH, { r: 40, bg: '#15161A' });
  COLS.forEach(([x, s]) => txt(g, s, x, 150, { w: 700, size: 52, col: C.t1, align: 'center', track: -0.02 }));
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(50, 205, TW - 100, 3);
  ROWS.forEach((s, i) => {
    txt(g, s, 70, RY[i] + 18, { w: 600, size: 50, fam: F.text, col: lit[i] ? C.t1 : C.t3 });
    if (i) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(50, RY[i] - 78, TW - 100, 2); }
  });
  return c;
}
function checkCv(on) {
  const c = cv(200, 200), g = c.getContext('2d');
  g.fillStyle = on ? C.or : '#24252B'; rr(g, 0, 0, 200, 200, 40); g.fill();
  if (on) { g.strokeStyle = C.ink; g.lineWidth = 24; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 104); g.lineTo(86, 140); g.lineTo(150, 64); g.stroke(); }
  return c;
}
function chipCv2(top, big, hot) {
  const [c, g] = darkCard(1000, 300, { r: 44, hot, bg: 'rgba(22,23,28,.96)' });
  g.fillStyle = hot ? C.or : C.t2; g.beginPath(); g.arc(70, 92, 13, 0, 7); g.fill();
  txt(g, top, 100, 106, { w: 500, size: 40, fam: F.mono, col: hot ? C.or : C.t2, track: 0.06 });
  txt(g, big, 60, 230, { w: 700, size: 86, col: C.t1, track: -0.02 });
  return c;
}

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 200);
  const FY = -3.2;
  darkStage(scene, renderer, env, { y: FY, glow: [6, 1, -10, 50, 18, 0.32] });
  const s = SC.common;

  // A · матрица
  const tabC = tableCv([0, 0, 0, 0]);
  const tab = new THREE.Group(); scene.add(tab);
  const tb = new THREE.Mesh(new RoundedBoxGeometry(TW / PXT, TH / PXT, 0.14, 5, 0.2), graphite('#111216')); tb.castShadow = true;
  const tf = face(tabC, renderer, PXT); tf.position.z = 0.075; tab.add(tb, tf);
  tab.position.set(0, 0.2, 0); tab.rotation.y = 0.06;
  const offT = tex(checkCv(false), renderer), onT = tex(checkCv(true), renderer);
  const tiles = [];
  ROWS.forEach((_, r) => COLS.forEach(([x], k) => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.62, 0.14, 3, 0.1), graphite('#1E1F25')); b.castShadow = true;
    const f0 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: offT, transparent: true, alphaTest: 0.5, toneMapped: false })); f0.position.z = 0.075;
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: onT, transparent: true, alphaTest: 0.5, toneMapped: false })); f1.position.z = -0.075; f1.rotation.x = Math.PI;
    f1.material.color = new THREE.Color(1.25, 1.25, 1.25);
    g.add(b, f0, f1); g.position.set((x - TW / 2) / PXT, (TH / 2 - RY[r]) / PXT, 0.22); tab.add(g);
    tiles.push({ g, r, k });
  }));
  const tRow = [wt('common', 'события'), wt('common', 'цена'), wt('common', 'продать'), wt('common', 'комиссии')];
  let litSt = '';

  // B · стакан заявок
  const BX = 16, X0 = 13.6, LV = 0.58;
  const book = new THREE.Group(); book.position.y = 0.6; scene.add(book);
  const askM = graphite('#2A2B32'), bidM = graphite('#3A1A0C');
  const ASK = [1.7, 2.5, 3.2, 2.1, 3.7], BID = [2.0, 2.8, 2.3, 3.5, 3.0];
  const bar = (len, mat, edge) => {
    const g = new THREE.Group();
    const geo = new RoundedBoxGeometry(1, 0.48, 0.7, 3, 0.08); geo.translate(0.5, 0, 0);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true;
    const e = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.72), edge); e.geometry.translate(0.5, 0.25, 0);
    g.add(m, e); g.scale.x = len; book.add(g); return g;
  };
  const asks = ASK.map((l, i) => { const b = bar(l, askM, glowMat(0.9, '#F2F3F5')); b.position.set(X0, 0.45 + i * LV, 0); return b; });
  const bids = BID.map((l, i) => { const b = bar(l, bidM, glowMat(1.6)); b.position.set(X0, -0.45 - i * LV, 0); return b; });
  // цены уровней (иллюстрация)
  const priceCv = (p, hot) => { const c = cv(220, 90), g = c.getContext('2d'); txt(g, `${p}¢`, 210, 66, { w: 600, size: 56, fam: F.mono, col: hot ? C.or : C.t2, align: 'right' }); return c; };
  ASK.forEach((_, i) => { const f = face(priceCv(53 + i, false), renderer, 190); f.position.set(X0 - 0.75, 0.45 + i * LV, 0.36); book.add(f); });
  BID.forEach((_, i) => { const f = face(priceCv(52 - i, true), renderer, 190); f.position.set(X0 - 0.75, -0.45 - i * LV, 0.36); book.add(f); });
  // заявка, которая добавляет ликвидность (встаёт в стакан) и которая забирает уровень
  const maker = bar(1.1, graphite('#5A260C'), glowMat(2.4)); maker.children[0].material = new THREE.MeshPhysicalMaterial({ color: '#FF5A12', emissive: '#FF4D00', emissiveIntensity: 0.35, roughness: 0.35, clearcoat: 0.8 });
  const taker = new THREE.Group(); book.add(taker);
  const tkB = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.48, 0.7, 3, 0.08), new THREE.MeshPhysicalMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: 0.3, roughness: 0.35 }));
  const tkT = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 4), tkB.material); tkT.rotation.z = Math.PI / 2; tkT.position.x = -0.9; tkT.rotation.x = Math.PI / 4;
  taker.add(tkB, tkT);
  const chipM = face(chipCv2('ДОБАВЛЯЕТ ЛИКВИДНОСТЬ', 'обычно дешевле', true), renderer, 300);
  const chipT = face(chipCv2('ЗАБИРАЕТ ЛИКВИДНОСТЬ', 'обычно дороже', false), renderer, 300);
  scene.add(chipM, chipT);
  const sync = mirror(scene, [tab, book], { y: FY, refl: 0.1 });

  const tU = wt('common', 'У'), tType = wt('common', 'типа'), tAdd = wt('common', 'добавляет'), tCheap = wt('common', 'дешевле'), tTake = wt('common', 'забирает');
  const tSize = wt('common', 'Размеры'), tSite = wt('common', 'актуальные');
  tRow.forEach((t0, r) => { for (let k = 0; k < 3; k++) cue(t0 + k * 0.12, 'flip', 0.45); });
  cue(tU - 0.4, 'whoosh', 0.6); cue(tType, 'card', 0.7); cue(tAdd - 0.1, 'slide', 0.7); cue(tAdd + 0.55, 'pop', 0.7); cue(tCheap, 'tick', 0.6);
  cue(tTake - 0.3, 'slide', 0.7); cue(tTake + 0.25, 'hit', 0.6); cue(tSize, 'tick', 0.5);
  mus(s.start, 'soft'); mus(tU - 0.3, 'beat');

  const A = [0.4, 0.6, 20.5], Al = [0.2, 0.15, 0], B = [BX - 0.4, 1.6, 27], Bl = [BX - 0.6, 0.55, 0];
  function frame(t) {
    const lit = tRow.map((t0) => (t >= t0 - 0.1 ? 1 : 0)), st = lit.join('');
    if (st !== litSt) { const c = tableCv(lit); tabC.getContext('2d').clearRect(0, 0, TW, TH); tabC.getContext('2d').drawImage(c, 0, 0); redraw(tf); litSt = st; }
    const ta = EZ.out(seg(t, s.start - 0.4, s.start + 0.5)); tab.position.z = -3 * (1 - ta);
    tiles.forEach(({ g, r, k }) => { const u = EZ.back(seg(t, tRow[r] - 0.1 + k * 0.12, tRow[r] + 0.4 + k * 0.12)); g.rotation.x = u * Math.PI; g.position.z = 0.22 + Math.sin(Math.PI * Math.min(1, u)) * 0.5; });
    // стакан
    const bA = EZ.out(seg(t, tU - 0.2, tU + 0.8));
    book.visible = t > tU - 0.6;
    asks.forEach((b, i) => { const u = EZ.out(seg(t, tU - 0.1 + i * 0.06, tU + 0.5 + i * 0.06)); b.scale.x = Math.max(0.01, ASK[i] * u); });
    bids.forEach((b, i) => { const u = EZ.out(seg(t, tU - 0.1 + i * 0.06, tU + 0.5 + i * 0.06)); b.scale.x = Math.max(0.01, BID[i] * u); });
    // мейкер: прилетает слева, встаёт в хвост лучшего бида
    const mk = EZ.inOut(seg(t, tAdd - 0.15, tAdd + 0.6));
    maker.visible = mk > 0.001; maker.position.set(lerp(X0 - 7, X0 + BID[0] + 0.04, mk), -0.45 + Math.sin(Math.PI * mk) * 0.9, lerp(1.5, 0, mk));
    const pulse = Math.exp(-Math.max(0, t - tAdd - 0.6) * 4) * (t > tAdd + 0.6 ? 1 : 0); maker.scale.set(1.1, 1 + pulse * 0.25, 1 + pulse * 0.25);
    // тейкер: прилетает справа и забирает лучший аск
    const tk = EZ.inOut(seg(t, tTake - 0.4, tTake + 0.25)), out = EZ.inOut(seg(t, tTake + 0.25, tTake + 1.0));
    taker.visible = tk > 0.001 && out < 0.999; taker.position.set(lerp(X0 + 9, X0 + ASK[0] + 1.0, tk) + out * 6, 0.45, lerp(1.2, 0, tk));
    asks[0].position.x = X0 + out * 6; asks[0].scale.y = asks[0].scale.z = 1 - out * 0.4; asks[0].visible = out < 0.98;
    // плашки
    const cm = EZ.back(seg(t, tCheap - 0.3, tCheap + 0.2)), ct = EZ.back(seg(t, tTake + 0.2, tTake + 0.7));
    chipM.visible = cm > 0.01; chipM.scale.setScalar(Math.max(0.01, cm) * 1.4); chipM.position.set(BX - 6.4, -1.6 + 0.4 * cm, 1.2);
    chipT.visible = ct > 0.01; chipT.scale.setScalar(Math.max(0.01, ct) * 1.4); chipT.position.set(BX + 5.6, 3.0 - 0.3 * ct, 1.2);
    // камера: матрица → стакан
    const m = EZ.inOut(seg(t, tU - 0.5, tU + 0.6)), k = seg(t, s.start, s.end);
    camera.position.set(lerp(A[0], B[0], m) + 0.3 * k, lerp(A[1], B[1], m), lerp(A[2], B[2], m) - 0.8 * k);
    camera.lookAt(lerp(Al[0], Bl[0], m), lerp(Al[1], Bl[1], m), 0);
    sync();
    return { focus: camera.position.distanceTo(new THREE.Vector3(lerp(Al[0], Bl[0], m), 0, 0.3)), aperture: 0, maxBlur: 8, bloom: [0.55, 0.5, 0.92], vig: 0.55, ca: 0.8, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) {
    headline(ctx, 'Тип заявки влияет на комиссию', ramp(t, tType - 0.1, 0.4), { y: 186, size: 66 });
    kicker(ctx, 'АКТУАЛЬНЫЕ УСЛОВИЯ — НА САЙТАХ ПЛОЩАДОК', ramp(t, tSite - 0.1, 0.4), { y: 250, col: C.or });
    illus(ctx, ramp(t, tU, 0.4));
  }
  return { scene, camera, frame, overlay };
}

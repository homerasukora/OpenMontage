// Сцена 3 · «что общего». A — матрица 3 × 4 (площадки × общие черты): плитки переворачиваются оранжевой галочкой
// на свои слова. B — 3D-стакан заявок (иллюстрация): заявка-«кирпич» встаёт в стакан (добавляет ликвидность — обычно
// дешевле), встречная заявка забирает уровень (дороже). Плашка «Тип заявки влияет на комиссию».
import { THREE, RoundedBoxGeometry, C, F, W, cv, tex, txt, rr, font, illus, mirror, lerp, seg, ramp, E as EZ } from './fx.js';
import { darkStage, face, redraw, graphite, glowMat, darkCard, label, kicker, headline, glassM, orangeGlass, glassCard, ink, clearCv, brands, pill2D, BRANDS, kalshiWord, glint } from './kit.js';

const PXT = 190, TW = 1820, TH = 900;
const COLS = [[880, 'Kalshi'], [1230, 'Polymarket'], [1600, 'Pulse Market']];
const ROWS = ['«Да» / «Нет»', 'Цена ≈ вероятность', 'Продажа до завершения', 'Комиссии'];
const RY = [300, 455, 610, 765];
function tableCv(lit) {
  const [c, g] = clearCv(TW, TH);
  // заголовки столбцов — официальные логотипы
  const B = BRANDS, put = (im, cx, cy, h) => { const w = h * im.width / im.height; g.drawImage(im, cx - w / 2, cy - h / 2, w, h); };
  kalshiWord(g, COLS[0][0], 122, 66); put(B.poly, COLS[1][0], 122, 290 * B.poly.height / B.poly.width);
  { const L = B.pulse, lh = 44, lw = lh * L.width / L.height; font(g, 700, 46, F.disp); const w1 = g.measureText('Pulse').width, w2 = g.measureText('Market').width, tot = lw + 14 + w1 + 10 + w2, x0 = COLS[2][0] - tot / 2;
    g.drawImage(L, x0, 128 - lh / 2, lw, lh); txt(g, 'Pulse', x0 + lw + 14, 138, { w: 700, size: 46, col: C.t1, track: -0.02 }); txt(g, 'Market', x0 + lw + 14 + w1 + 10, 138, { w: 700, size: 46, col: C.or, track: -0.02 }); }
  g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(50, 205, TW - 100, 4);
  ROWS.forEach((s, i) => {
    txt(g, s, 70, RY[i] + 18, { w: 600, size: 50, fam: F.text, col: lit[i] ? C.t1 : C.t3 });
    if (i) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(50, RY[i] - 78, TW - 100, 2); }
  });
  return c;
}
function checkCv(on) {
  const c = cv(200, 200), g = c.getContext('2d');
  if (!on) { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 10; g.beginPath(); g.arc(100, 100, 30, 0, 7); g.stroke(); }
  else { g.fillStyle = 'rgba(255,77,0,.92)'; rr(g, 4, 4, 192, 192, 36); g.fill(); }
  if (on) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 26; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 104); g.lineTo(86, 140); g.lineTo(150, 64); g.stroke(); }
  return c;
}
function chipCv2(top, big, hot) {
  const [c, g] = clearCv(1000, 300);
  g.fillStyle = hot ? C.or : C.t2; g.beginPath(); g.arc(70, 92, 13, 0, 7); g.fill();
  txt(g, top, 100, 108, { w: 500, size: 46, fam: F.mono, col: hot ? C.or : C.t2, track: 0.06 });
  txt(g, big, 60, 230, { w: 700, size: 86, col: C.t1, track: -0.02 });
  return c;
}

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  await brands();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 200);
  const FY = -3.2;
  darkStage(scene, renderer, env, { y: FY, glow: [6, 1, -10, 50, 18, 0.32] });
  glint(scene);
  const s = SC.common;

  // A · матрица
  const tabC = tableCv([0, 0, 0, 0]);
  const tab = new THREE.Group(); scene.add(tab);
  const tb = new THREE.Mesh(new RoundedBoxGeometry(TW / PXT, TH / PXT, 0.24, 6, 0.3), glassM({ rough: 0.16, att: '#9AA3B8', attD: 8 }));
  const tf = ink(tabC, renderer, PXT); tf.position.z = 0.13; tab.add(tb, tf);
  tab.position.set(0, 0.2, 0); tab.rotation.y = 0.06;
  const offT = tex(checkCv(false), renderer), onT = tex(checkCv(true), renderer);
  const tiles = [], tileM = glassM({ rough: 0.12 });
  ROWS.forEach((_, r) => COLS.forEach(([x], k) => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.62, 0.14, 3, 0.1), tileM);
    const f0 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: offT, transparent: true, alphaTest: 0.5, toneMapped: false })); f0.position.z = 0.078;
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: onT, transparent: true, alphaTest: 0.5, toneMapped: false })); f1.position.z = -0.078; f1.rotation.x = Math.PI;
    f1.material.color = new THREE.Color(1.25, 1.25, 1.25);
    g.add(b, f0, f1); g.position.set((x - TW / 2) / PXT, (TH / 2 - RY[r]) / PXT, 0.22); tab.add(g);
    tiles.push({ g, r, k });
  }));
  const tRow = [wt('common', 'события'), wt('common', 'цена'), wt('common', 'продать'), wt('common', 'комиссии')];
  let litSt = '';

  // B · стакан заявок
  const BX = 16, X0 = 13.6, LV = 0.58;
  const book = new THREE.Group(); book.position.y = 0.6; scene.add(book);
  const askM = glassM({ rough: 0.1, att: '#C8D0E0', attD: 5 }), bidM = orangeGlass({ rough: 0.1 });
  const ASK = [1.7, 2.5, 3.2, 2.1, 3.7], BID = [2.0, 2.8, 2.3, 3.5, 3.0];
  const bar = (len, mat) => {
    const g = new THREE.Group();
    const geo = new RoundedBoxGeometry(1, 0.48, 0.7, 3, 0.08); geo.translate(0.5, 0, 0);
    const m = new THREE.Mesh(geo, mat);
    g.add(m); g.scale.x = len; book.add(g); return g;
  };
  const asks = ASK.map((l, i) => { const b = bar(l, askM); b.position.set(X0, 0.45 + i * LV, 0); return b; });
  const bids = BID.map((l, i) => { const b = bar(l, bidM); b.position.set(X0, -0.45 - i * LV, 0); return b; });
  // цены уровней (иллюстрация)
  const priceCv = (p, hot) => { const c = cv(220, 90), g = c.getContext('2d'); txt(g, `${p}¢`, 210, 66, { w: 600, size: 56, fam: F.mono, col: hot ? C.or : C.t2, align: 'right' }); return c; };
  ASK.forEach((_, i) => { const f = face(priceCv(53 + i, false), renderer, 190); f.position.set(X0 - 0.75, 0.45 + i * LV, 0.36); book.add(f); });
  BID.forEach((_, i) => { const f = face(priceCv(52 - i, true), renderer, 190); f.position.set(X0 - 0.75, -0.45 - i * LV, 0.36); book.add(f); });
  // заявка, которая добавляет ликвидность (встаёт в стакан) и которая забирает уровень
  const maker = bar(1.1, graphite('#5A260C')); maker.children[0].material = new THREE.MeshPhysicalMaterial({ color: '#FF5A12', emissive: '#FF4D00', emissiveIntensity: 0.35, roughness: 0.35, clearcoat: 0.8 });
  const taker = new THREE.Group(); book.add(taker);
  const tkB = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.48, 0.7, 3, 0.08), glassM({ rough: 0.08, att: '#E8ECF5', attD: 4 }));
  const tkT = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 4), tkB.material); tkT.rotation.z = Math.PI / 2; tkT.position.x = -0.9; tkT.rotation.x = Math.PI / 4;
  taker.add(tkB, tkT);
  const chipM = glassCard(chipCv2('ДОБАВЛЯЕТ ЛИКВИДНОСТЬ', 'обычно дешевле', true), renderer, { px: 300, thick: 0.1, r: 0.16, mat: orangeGlass({ rough: 0.18, attD: 3 }) });
  const chipT = glassCard(chipCv2('ЗАБИРАЕТ ЛИКВИДНОСТЬ', 'обычно дороже', false), renderer, { px: 300, thick: 0.1, r: 0.16, mat: glassM({ rough: 0.18 }) });
  scene.add(chipM, chipT);

  const tU = wt('common', 'У'), tType = wt('common', 'типа'), tAdd = wt('common', 'добавляет'), tCheap = wt('common', 'дешевле'), tTake = wt('common', 'забирает');
  const tSize = wt('common', 'Размеры'), tSite = wt('common', 'актуальные');
  tRow.forEach((t0, r) => { for (let k = 0; k < 3; k++) cue(t0 + k * 0.12, 'flip', 0.45); });
  cue(tU - 0.4, 'whoosh', 0.6); cue(tType, 'card', 0.7); cue(tAdd - 0.1, 'slide', 0.7); cue(tAdd + 0.55, 'pop', 0.7); cue(tCheap, 'tick', 0.6);
  cue(tTake - 0.3, 'slide', 0.7); cue(tTake + 0.25, 'hit', 0.6); cue(tSize, 'tick', 0.5);
  mus(s.start, 'soft'); mus(tU - 0.3, 'beat');

  const A = [0.4, 0.6, 19.2], Al = [0.2, 0.15, 0], B = [BX - 0.4, 1.6, 27], Bl = [BX - 0.6, 0.55, 0];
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
    chipM.visible = cm > 0.01; chipM.scale.setScalar(Math.max(0.01, cm) * 1.75); chipM.position.set(BX - 6.9, -1.2 + 0.4 * cm, 1.2);
    chipT.visible = ct > 0.01; chipT.scale.setScalar(Math.max(0.01, ct) * 1.75); chipT.position.set(BX + 6.0, 2.8 - 0.3 * ct, 1.2);
    // камера: матрица → стакан
    const m = EZ.inOut(seg(t, tU - 0.5, tU + 0.6)), k = seg(t, s.start, s.end);
    camera.position.set(lerp(A[0], B[0], m) + 0.3 * k, lerp(A[1], B[1], m), lerp(A[2], B[2], m) - 0.8 * k);
    camera.lookAt(lerp(Al[0], Bl[0], m), lerp(Al[1], Bl[1], m), 0);
    return { focus: camera.position.distanceTo(new THREE.Vector3(lerp(Al[0], Bl[0], m), 0, 0.3)), aperture: 0, maxBlur: 8, bloom: [0.55, 0.5, 0.92], vig: 0.55, ca: 0.8, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) {
    // одна строка наверху: сначала про тип заявки, потом — где смотреть условия (не одновременно)
    const swap = tSize - 0.2;
    headline(ctx, 'Тип заявки влияет на комиссию', ramp(t, tType - 0.1, 0.4) * (1 - ramp(t, swap, 0.35)), { y: 200, size: 66 });
    pill2D(ctx, 'АКТУАЛЬНЫЕ УСЛОВИЯ — НА САЙТАХ ПЛОЩАДОК', W / 2, 180, { size: 28, hot: true, a: ramp(t, swap + 0.3, 0.4) });
    illus(ctx, ramp(t, tU, 0.4));
  }
  return { scene, camera, frame, overlay };
}

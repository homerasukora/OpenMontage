// Сцена 9 · «что важно помнить». Колбэк к хуку: экран Pulse Market стоит на цепочке Polymarket, по лучам те же рынки;
// сделки-монеты проходят через экран, и с каждой «отщипывается» доля в лоток «КОМИССИЯ».
// Затем два 3D-стакана: толстый и тонкий. Одинаковая покупка в тонком съедает несколько уровней — цена исполнения уезжает;
// спред подсвечен. «На странице события» — карточка «Ликвидность / Спред». В конце — станция Kalshi.
import { THREE, RoundedBoxGeometry, C, F, W, cv, txt, rr, illus, mirror, lerp, seg, ramp, E as EZ } from './fx.js';
import { glossFloor, glowPlane } from '../styles/src/ui.js';
import { face, slab, graphite, glowMat, darkCard, tagCv, coin, polyStation, pulseScreen, kalshiStation, label, kicker, headline } from './kit.js';

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08090B'); scene.environment = env;
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 300);
  const FY = -3.0;
  [0, 24, 46].forEach((x) => glowPlane(scene, renderer, { x, y: 1, z: -10, w: 38, h: 17, opacity: 0.3 }));
  glossFloor(scene, [], { y: FY, center: [22, -1], warm: [22, -3], size: [200, 60] });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.9); top.position.set(-4, 10, 6); scene.add(top);
  const keyL = new THREE.DirectionalLight('#ffffff', 1.3); keyL.position.set(7, 6, 10); scene.add(keyL);
  const rim = new THREE.DirectionalLight(C.or, 4); rim.position.set(0, 3, -10); scene.add(rim);
  const s = SC.caveats;

  // A · экран на цепочке, сделки и комиссия
  const A = new THREE.Group(); scene.add(A);
  const P = polyStation(renderer); P.position.set(0, FY, 0); P.userData.coin.visible = false; A.add(P);
  const S = pulseScreen(renderer); S.scale.setScalar(0.62); S.position.set(0, 0.6, 0.2); A.add(S);
  const beams = [0, 1, 2].map((i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.46, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(1.6), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 })); b.renderOrder = 6; A.add(b); return b; });
  const tray = new THREE.Group(); const trB = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.5, 1.2, 3, 0.1), graphite('#24252B')); tray.add(trB);
  const trE = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.07, 1.24), glowMat(1.8)); trE.position.y = 0.25; tray.add(trE);
  tray.position.set(4.2, FY + 0.25, 1.4); A.add(tray);
  const tagFee = face(tagCv('КОМИССИЯ — С КАЖДОЙ СДЕЛКИ', { hot: true, size: 34 }), renderer, 160); tagFee.position.set(0, 2.35, 0.6); A.add(tagFee);
  const trades = [], bits = [];
  for (let j = 0; j < 5; j++) { const c = coin(renderer, '$', { r: 0.42, col: '#E9E4D8', ink: '#2B2B2B', side: '#A9A397' }); A.add(c); trades.push(c);
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.2, 0.2, 2, 0.05), new THREE.MeshPhysicalMaterial({ color: '#FF5A12', emissive: '#FF4D00', emissiveIntensity: 0.5, roughness: 0.4 })); A.add(b); bits.push(b); }

  // B · стаканы: толстый и тонкий
  const BX = 24, B = new THREE.Group(); scene.add(B);
  const askM = graphite('#2A2B32'), bidM = graphite('#3A1A0C');
  const mkBar = (len, mat, edge) => { const g = new THREE.Group(); const geo = new RoundedBoxGeometry(1, 0.42, 0.6, 3, 0.07); geo.translate(0.5, 0, 0); const m = new THREE.Mesh(geo, mat); m.castShadow = true; const e = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.62), edge); e.geometry.translate(0.5, 0.22, 0); g.add(m, e); g.scale.x = len; B.add(g); return g; };
  const LV = 0.55;
  const book = (x0, asks, bids, gap) => {
    const a = asks.map((l, i) => { const b = mkBar(l, askM, glowMat(0.9, '#F2F3F5')); b.position.set(x0, gap / 2 + 0.2 + i * LV, 0); return b; });
    const b = bids.map((l, i) => { const q = mkBar(l, bidM, glowMat(1.6)); q.position.set(x0, -gap / 2 - 0.2 - i * LV, 0); return q; });
    const SW = Math.max(...asks) + 0.4, sp = new THREE.Mesh(new THREE.BoxGeometry(SW, Math.max(0.05, gap - 0.05), 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(0.9), toneMapped: false, transparent: true, depthWrite: false, opacity: 0 }));
    sp.position.set(x0 + SW / 2, 0, -0.2); sp.renderOrder = 6; B.add(sp);
    return { a, b, sp, x0, asks, gap };
  };
  const thick = book(BX - 8.2, [3.4, 3.0, 3.6, 3.2, 3.5], [3.3, 3.6, 3.1, 3.4, 3.0], 0.18);
  const thin = book(BX + 0.6, [0.7, 0.5, 0.9, 0.4, 0.6], [0.6, 0.8, 0.5, 0.7, 0.4], 1.0);
  [thick, thin].forEach((bk) => { bk.y0 = 0.3; });
  B.position.y = 0.3;
  const order = (x) => { const m = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.42, 0.6, 3, 0.07), new THREE.MeshPhysicalMaterial({ color: '#FF5A12', emissive: '#FF4D00', emissiveIntensity: 0.45, roughness: 0.35 })); B.add(m); m.userData.x = x; return m; };
  const oThick = order(thick.x0), oThin = order(thin.x0);
  const exCv = (lab, v, hot) => { const [c, g] = darkCard(760, 230, { r: 36, hot, bg: '#16171B' }); txt(g, lab, 50, 80, { w: 500, size: 32, fam: F.mono, col: hot ? C.or : C.t2, track: 0.08 }); txt(g, v, 50, 186, { w: 800, size: 92, col: C.t1, track: -0.02 }); return c; };
  const exThick = face(exCv('ИСПОЛНЕНИЕ', '≈ 50¢', false), renderer, 170), exThin = face(exCv('ИСПОЛНЕНИЕ', '≈ 54¢', true), renderer, 170);
  exThick.position.set(thick.x0 + 6.1, -1.9, 1.2); exThin.position.set(thin.x0 + 3.4, -1.9, 1.2); B.add(exThick, exThin);
  // C · карточка «на странице события»
  const evC = (() => { const [c, g] = darkCard(1100, 520, { r: 40, hot: true, bg: '#15161A' });
    txt(g, 'СТРАНИЦА СОБЫТИЯ', 60, 96, { w: 500, size: 36, fam: F.mono, col: C.or, track: 0.1 });
    [['Ликвидность', '$48 тыс.'], ['Спред', '1¢']].forEach(([a, b], i) => { const y = 170 + i * 160; g.fillStyle = '#202127'; rr(g, 60, y, 980, 130, 26); g.fill(); txt(g, a, 100, y + 86, { w: 600, size: 52, fam: F.text, col: C.t1 }); txt(g, b, 1000, y + 88, { w: 700, size: 58, col: C.or, align: 'right' }); });
    return c; })();
  const ev = slab(evC, renderer, { px: 200 }); scene.add(ev);
  // D · Kalshi
  const K = kalshiStation(renderer); K.position.set(46, FY, 0); K.rotation.y = 0.12; scene.add(K);
  const sync = mirror(scene, [A, B, K], { y: FY, refl: 0.1 });

  const tDep = wt('caveats', 'зависит'), tSet = wt('caveats', 'набор'), tEach = wt('caveats', 'каждой'), tHold = wt('caveats', 'удерживается');
  const tBefore = wt('caveats', 'Перед'), tLiq = wt('caveats', 'ликвидность', 2), tSpr = wt('caveats', 'спред'), tThin = wt('caveats', 'тонким'), tEx = wt('caveats', 'исполнения'), tDiff = wt('caveats', 'отличаться');
  const tIn = wt('caveats', 'эти') - 0.6, tPage = wt('caveats', 'странице'), tIf = wt('caveats', 'если'), tReg = wt('caveats', 'регулируемая'), tK = wt('caveats', 'Калши');
  cue(s.start - 0.1, 'low', 0.6); cue(tSet, 'swell', 0.5); for (let j = 0; j < 5; j++) cue(tEach - 0.3 + j * 0.42 + 0.3, 'tick', 0.45); cue(tHold, 'card', 0.6);
  cue(tBefore - 0.3, 'whoosh', 0.6); cue(tSpr, 'marker', 0.6); cue(tThin, 'slide', 0.6); for (let k = 0; k < 3; k++) cue(tThin + 0.4 + k * 0.25, 'tick', 0.5); cue(tDiff, 'hit', 0.6);
  cue(tIn, 'pop', 0.7); cue(tIf - 0.3, 'whoosh', 0.6); cue(tReg, 'low', 0.7);
  mus(s.start - 0.3, 'dark'); mus(tBefore, 'beat');

  const CAM = [[s.start - 0.6, [0.4, 1.0, 21], [0, -0.3, 0]], [tBefore - 0.4, [0.6, 1.0, 20], [0, -0.3, 0]], [tBefore + 0.6, [BX + 0.4, 1.4, 25], [BX - 0.6, 0.2, 0]],
    [tIf - 0.3, [BX + 0.2, 1.4, 24], [BX - 0.6, 0.2, 0]], [tIf + 0.8, [46.4, 1.2, 20], [46, -0.4, 0]], [s.end + 1, [46.2, 1.4, 19], [46, -0.4, 0]]];
  const v = (a) => new THREE.Vector3(...a), cl = new THREE.Vector3();
  function frame(t) {
    // A
    beams.forEach((b, i) => { b.position.set(-1.6 + i * 1.6, -1.02, 0); b.material.opacity = 0.3 * ramp(t, tSet - 0.2, 0.5) + 0.1 * Math.sin(t * 3 + i); });
    trades.forEach((c, j) => {
      const u = seg(t, tEach - 0.3 + j * 0.42, tEach + 1.4 + j * 0.42);
      c.visible = u > 0 && u < 1; c.position.set(lerp(-7.5, 7.5, u), -0.25 + Math.sin(u * Math.PI) * 0.4, 1.6); c.rotation.y = u * 4;
      const cut = u > 0.5; c.scale.setScalar(cut ? 0.88 : 1);
      const b = bits[j], d = seg(t, tEach - 0.3 + j * 0.42 + 0.85, tEach - 0.3 + j * 0.42 + 1.35);
      b.visible = d > 0 && d < 1 || (d >= 1 && t < tBefore + 0.5); b.position.set(lerp(0, 4.2 - 0.8 + j * 0.4, d), lerp(-0.25, FY + 0.6, EZ.inOut(d)) + Math.sin(Math.PI * d) * 0.8, lerp(1.6, 1.4, d)); b.rotation.z = d * 3;
    });
    const tf = EZ.back(seg(t, tHold - 0.1, tHold + 0.35)); tagFee.visible = tf > 0.01; tagFee.scale.setScalar(Math.max(0.01, tf));
    // B
    const bA = EZ.out(seg(t, tBefore - 0.2, tBefore + 0.7)); B.visible = t > tBefore - 0.6;
    [thick, thin].forEach((bk) => { bk.a.forEach((g, i) => (g.scale.x = Math.max(0.01, bk.asks[i] * bA))); bk.b.forEach((g) => (g.scale.y = Math.max(0.01, bA))); bk.sp.material.opacity = 0.55 * ramp(t, tSpr - 0.1, 0.4) * (0.7 + 0.3 * Math.sin(t * 4)); });
    // одинаковая покупка: прилетает справа, съедает аски снизу вверх
    const eatK = EZ.inOut(seg(t, tThin, tThin + 0.8)), eatN = EZ.inOut(seg(t, tThin + 0.2, tThin + 1.5));
    const fly = EZ.out(seg(t, tThin - 0.5, tThin));
    [[oThick, thick, eatK], [oThin, thin, eatN]].forEach(([o, bk, e]) => {
      o.visible = fly > 0.01 && e < 0.99; o.position.set(bk.x0 + 5 - 2.4 * fly, bk.gap / 2 + 0.2 + (bk === thin ? e * 2.2 * LV : 0), 0.9); o.scale.x = Math.max(0.05, 1 - e * 0.9);
    });
    // толстый: съеден кусок первого уровня; тонкий: три уровня
    thick.a[0].scale.x = Math.max(0.01, thick.asks[0] * bA - 1.6 * eatK);
    thin.a.forEach((g, i) => { if (i < 3) { const e = seg(eatN, i / 3, (i + 1) / 3); g.scale.x = Math.max(0.01, thin.asks[i] * bA * (1 - (i < 2 ? e : e * 0.5))); g.visible = g.scale.x > 0.02; } });
    const xk = EZ.back(seg(t, tEx - 0.1, tEx + 0.3)), xn = EZ.back(seg(t, tDiff - 0.2, tDiff + 0.2));
    exThick.visible = xk > 0.01; exThick.scale.setScalar(Math.max(0.01, xk)); exThin.visible = xn > 0.01; exThin.scale.setScalar(Math.max(0.01, xn));
    // C · карточка события выезжает поверх стаканов
    const ea = EZ.out(seg(t, tIn - 0.1, tIn + 0.6)) * (1 - EZ.inOut(seg(t, tIf - 0.3, tIf + 0.3)));
    ev.visible = ea > 0.01; ev.position.set(BX - 0.6, 0.4 - (1 - ea) * 1.5, 4 + (1 - ea) * -2); ev.scale.setScalar(Math.max(0.01, ea) * 1.05);
    B.position.z = -2.5 * ea;
    // D · Kalshi
    const kg = EZ.back(seg(t, tReg - 0.2, tReg + 0.5)); K.visible = kg > 0.002; K.scale.set(1, Math.max(0.002, kg), 1);
    K.userData.stack.children.forEach((c, i) => { const u = EZ.out(seg(t, tK - 0.9 + i * 0.07, tK - 0.6 + i * 0.07)); c.visible = u > 0.001; c.position.y = 0.07 + i * 0.13 + (1 - u) * 3; });
    // камера
    let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
    const u = EZ.inOut(seg(t, CAM[i][0], CAM[i + 1][0]));
    camera.position.copy(v(CAM[i][1])).lerp(v(CAM[i + 1][1]), u); cl.copy(v(CAM[i][2])).lerp(v(CAM[i + 1][2]), u); camera.lookAt(cl);
    sync();
    return { focus: camera.position.distanceTo(cl), aperture: 0, maxBlur: 8, bloom: [0.55, 0.5, 0.92], vig: 0.55, ca: 0.8, tm: 0, lock: 1 };
  }
  const pTh = new THREE.Vector3(thick.x0 + 1.7, 3.7, 0), pTn = new THREE.Vector3(thin.x0 + 1.0, 3.7, 0), pK = new THREE.Vector3(46, 1.7, 0);
  function overlay(ctx, t) {
    const bA = ramp(t, tBefore + 0.2, 0.4) * (1 - ramp(t, tIf - 0.2, 0.3));
    label(ctx, camera, pTh, 'Толстый стакан', null, { a: bA, size: 46 });
    label(ctx, camera, pTn, 'Тонкий стакан', null, { a: bA, size: 46, col: C.or });
    kicker(ctx, 'СПРЕД — РАЗНИЦА МЕЖДУ ЛУЧШЕЙ ПОКУПКОЙ И ПРОДАЖЕЙ', ramp(t, tSpr, 0.4) * (1 - ramp(t, tThin, 0.3)) * bA, { y: 250 });
    illus(ctx, ramp(t, tBefore, 0.4) * (1 - ramp(t, tIf, 0.3)));
    label(ctx, camera, pK, 'Kalshi', 'РЕГУЛИРУЕМАЯ БИРЖА США · $', { a: ramp(t, tK - 0.3, 0.4) });
  }
  return { scene, camera, frame, overlay };
}

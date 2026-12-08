// Сцена 2 · «кто есть кто». Три стеклянные плиты с логотипами в ряд: Kalshi · Polymarket · Pulse Market.
// За каждой — её «устройство», сквозь матовое стекло видно размытым. Когда о площадке говорят, камера подлетает,
// плита поднимается и откидывается, как створка, — устройство открывается: Kalshi — биржа с печатью CFTC и монетами $,
// Polymarket — цепочка блоков и USDC, Pulse Market — экран-терминал, к которому от цепочки Polymarket идёт стеклянный мост.
import { THREE, C, W, lerp, seg, ramp, E as EZ } from './fx.js';
import { darkStage, kalshiStation, polyStation, pulseScreen, glassM, glassCard, logoCv, brands, pill2D, toScreen, glowMat, glint } from './kit.js';

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  await brands();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 200);
  const FY = -2.6;
  darkStage(scene, renderer, env, { y: FY, glow: [0, 1.5, -12, 46, 20, 0.34] });
  glint(scene);
  const X = [-6.6, 0, 6.6], PW = 4.4, PH = 3.2;
  const tint = ['#00D296', '#2E5CFF', '#FF4D00'];
  const plates = ['kalshi', 'poly', 'pulse'].map((k, i) => {
    const g = glassCard(logoCv(k, { w: 1320, h: 960 }), renderer, { px: 300, thick: 0.34, r: 0.3, mat: glassM({ att: tint[i], attD: 7, rough: 0.07, thick: 0.6 }) });
    scene.add(g); return g;
  });
  // устройства за стеклом
  const K = kalshiStation(renderer); K.scale.setScalar(0.74); K.position.set(X[0], FY, -0.8); scene.add(K);
  const P = polyStation(renderer); P.scale.setScalar(0.72); P.position.set(X[1], FY, -0.8); scene.add(P);
  const S = pulseScreen(renderer); scene.add(S);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.24, 48), glassM({ rough: 0.1 })); stand.position.set(X[2], FY + 0.12, -0.8); scene.add(stand);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 20), glassM({ rough: 0.1 })); scene.add(pole);
  // мост Polymarket → Pulse: стеклянная труба, по ней идут светящиеся «рынки»
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(X[1] + 2.0, FY + 0.6, -0.8), new THREE.Vector3(3.3, FY + 2.6, -0.6), new THREE.Vector3(X[2] - 1.45, FY + 1.6, -0.8)]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.12, 16), glassM({ att: '#FF4D00', attD: 0.9, rough: 0.15 })); scene.add(tube);
  const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.05, 10), glowMat(1.6)); scene.add(core);
  const beads = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), glowMat(3.2, '#FFB08A')); scene.add(m); return m; });

  const s = SC.who;
  const tK = wt('who', 'Калши'), tCF = wt('who', 'Си'), tUSD = wt('who', 'долларах');
  const tP = wt('who', 'Полимаркет'), tChain = wt('who', 'блокчейне'), tUSDC = wt('who', 'Ю');
  const tPM = wt('who', 'Пульс'), tTerm = wt('who', 'терминал'), tSame = wt('who', 'рынки'), tSo = wt('who', 'Поэтому');
  const tOpen = [tK + 0.15, tP + 0.15, tPM + 0.15];
  // открыта, пока о площадке говорят; закрывается, когда камера уходит; на общем плане открыты все
  const OPEN = [[[tOpen[0], tP - 0.5], [tSo, 1e9]], [[tOpen[1], tPM - 0.5], [tTerm - 0.4, 1e9]], [[tOpen[2], 1e9]]];
  const openAt = (i, t) => Math.max(...OPEN[i].map(([a, b]) => EZ.inOut(seg(t, a, a + 1.1)) * (1 - EZ.inOut(seg(t, b, b + 0.9)))));
  [0, 1, 2].forEach((i) => cue(s.start - 0.1 + i * 0.18, 'card', 0.55));
  tOpen.forEach((t0) => { cue(t0 - 0.35, 'whoosh', 0.55); cue(t0 + 0.1, 'slide', 0.6); });
  cue(tCF, 'hit', 0.7); for (let i = 0; i < 6; i++) cue(tUSD + i * 0.09, 'coin', 0.35);
  for (let i = 0; i < 3; i++) cue(tChain + 0.13 + i * 0.13, 'tick', 0.5); cue(tUSDC, 'coin', 0.6);
  cue(tPM + 0.6, 'pop', 0.7); cue(tTerm, 'swell', 0.5); cue(tSame, 'chime', 0.45); cue(tSo - 0.1, 'whoosh', 0.5);
  mus(s.start, 'beat');

  const CAM = [ // t, позиция, цель
    [s.start - 0.6, [0, 2.6, 31], [0, FY + 2.8, 0]],
    [tK - 0.9, [-0.2, 2.3, 30], [0, FY + 2.6, 0]],
    [tK + 0.1, [-6.2, 0.4, 15], [X[0], FY + 1.8, 0]],
    [tK + 1.4, [-5.6, 1.7, 22.5], [X[0], FY + 2.8, 0]],
    [tP - 0.6, [-5.4, 1.7, 22.5], [X[0], FY + 2.8, 0]],
    [tP + 0.1, [-0.2, 0.4, 15], [X[1], FY + 1.8, 0]],
    [tP + 1.4, [0.4, 1.7, 22.5], [X[1], FY + 2.8, 0]],
    [tPM - 0.6, [0.6, 1.7, 22.5], [X[1], FY + 2.8, 0]],
    [tPM + 0.1, [6.4, 0.4, 15], [X[2], FY + 1.8, 0]],
    [tPM + 1.4, [6.0, 1.7, 22.5], [X[2], FY + 2.8, 0]],
    [tTerm - 0.2, [5.8, 1.7, 22.8], [X[2], FY + 2.8, 0]],
    [tTerm + 1.0, [3.6, 2.0, 23.5], [3.3, FY + 3.1, 0]],
    [tSo - 0.2, [3.4, 2.0, 24], [3.3, FY + 3.1, 0]],
    [tSo + 1.4, [0, 2.6, 31.5], [0, FY + 3.2, 0]],
    [s.end + 1.0, [0, 2.6, 30.5], [0, FY + 3.2, 0]],
  ];
  const v = (a) => new THREE.Vector3(...a), cp = new THREE.Vector3(), cl = new THREE.Vector3();
  function cam(t) {
    let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
    const u = EZ.inOut(seg(t, CAM[i][0], CAM[i + 1][0]));
    cp.copy(v(CAM[i][1])).lerp(v(CAM[i + 1][1]), u); cl.copy(v(CAM[i][2])).lerp(v(CAM[i + 1][2]), u);
    camera.position.copy(cp); camera.lookAt(cl);
  }
  const bp = new THREE.Vector3();
  function frame(t) {
    plates.forEach((g, i) => {
      const a = EZ.back(seg(t, s.start - 0.5 + i * 0.18, s.start + 0.3 + i * 0.18));
      const o = openAt(i, t);
      g.visible = a > 0.002; g.scale.setScalar(Math.max(0.002, a));
      // стоит на полу перед устройством → поднимается над ним и чуть наклоняется к камере
      g.position.set(X[i], lerp(FY + PH / 2 + 0.05, FY + 3.2 + PH / 2, o) + Math.sin(t * 1.1 + i) * 0.03 * o, lerp(1.3, 0.1, o));
      g.rotation.set(lerp(0, 0.1, o) + Math.sin(o * Math.PI) * -0.35, Math.sin(o * Math.PI) * 0.12, 0);
    });
    // Kalshi: печать CFTC, монеты $ падают в стопку
    const sl = EZ.back(seg(t, tCF - 0.15, tCF + 0.35)); K.userData.seal.scale.setScalar(Math.max(0.001, sl)); K.userData.seal.rotation.z = (1 - sl) * 1.5;
    K.userData.stack.children.forEach((c, i) => { const u = EZ.out(seg(t, tUSD - 0.2 + i * 0.09, tUSD + 0.15 + i * 0.09)); c.visible = u > 0.001; c.position.y = 0.07 + i * 0.13 + (1 - u) * 3; });
    // Polymarket: первый блок есть сразу, остальные — на «блокчейне»; монета USDC
    P.userData.blocks.forEach((b, i) => { const u = i === 0 ? 1 : EZ.back(seg(t, tChain + 0.03 + i * 0.13, tChain + 0.43 + i * 0.13)); b.scale.setScalar(Math.max(0.001, u)); b.visible = u > 0.001; });
    P.children.forEach((c) => { if (c.geometry && c.geometry.type === 'CylinderGeometry') c.visible = t > tChain + 0.5; });
    const uc = EZ.back(seg(t, tUSDC - 0.2, tUSDC + 0.4)); P.userData.coin.scale.setScalar(Math.max(0.001, uc)); P.userData.coin.visible = uc > 0.001;
    P.userData.coin.rotation.y = (1 - uc) * 6 + Math.sin(t * 0.8) * 0.25 - 0.2;
    // Pulse Market: экран поднимается на стеклянной стойке
    const gs = EZ.out(seg(t, tOpen[2] + 0.2, tOpen[2] + 1.1)), sy = lerp(FY + 0.8, FY + 1.95, gs);
    S.position.set(X[2], sy + Math.sin(t * 1.2) * 0.03, -0.8); S.rotation.set(-0.04, 0, 0); S.scale.setScalar(lerp(0.42, 0.64, gs));
    pole.position.set(X[2], (FY + 0.24 + sy - 0.3) / 2, -0.85); pole.scale.y = Math.max(0.01, sy - 0.3 - FY - 0.24);
    // мост: прорастает на «терминал», бусины-рынки бегут на «рынки и ликвидность»
    const br = EZ.inOut(seg(t, tTerm - 0.1, tTerm + 0.9));
    [tube, core].forEach((m) => { m.visible = br > 0.01; m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * br / 6) * 6); });
    const ba = ramp(t, tSame - 0.3, 0.4);
    beads.forEach((b, i) => { const u = ((t - tSame) * 0.42 + i / 4) % 1; b.visible = ba > 0.01 && t > tSame - 0.3; if (b.visible) { curve.getPointAt((u + 1) % 1, bp); b.position.copy(bp); b.scale.setScalar(ba * Math.sin(Math.PI * ((u + 1) % 1)) + 0.01); } });
    cam(t);
    const wide = ramp(t, tSo, 1.2), d = camera.position.distanceTo(cl);
    return { focus: d, aperture: 90 * (1 - wide), maxBlur: 7, bloom: [0.5, 0.5, 0.92], vig: 0.55, ca: 0.7, tm: 0, lock: 1 };
  }
  const apex = new THREE.Vector3(3.3, FY + 3.25, -0.6);
  function overlay(ctx, t) {
    const a = ramp(t, tTerm + 0.3, 0.4);
    if (a > 0.01) { const [x, y] = toScreen(camera, apex); pill2D(ctx, 'ТЕРМИНАЛ POLYMARKET', x, Math.max(200, y), { size: 24, hot: true, a }); }
  }
  return { scene, camera, frame, overlay };
}

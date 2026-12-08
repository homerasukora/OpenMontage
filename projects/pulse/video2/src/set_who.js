// Сцена 2 · «кто есть кто». Тёмная студия, три станции (только названия текстом):
// Kalshi — здание-биржа с печатью «CFTC · США» и стопкой монет $; Polymarket — цепочка блоков и монета USDC;
// Pulse Market — экран-терминал поднимается из цепочки Polymarket, по лучам снизу «просвечивают» те же рынки.
// Камера: Kalshi → Polymarket → вверх к экрану → общий план «что удобнее для вашей задачи».
import { THREE, C, F, W, txt, mirror, lerp, seg, ramp, E as EZ } from './fx.js';
import { darkStage, kalshiStation, polyStation, pulseScreen, label, kicker, headline, glowMat } from './kit.js';

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 200);
  const FY = -2.6;
  darkStage(scene, renderer, env, { y: FY, glow: [0, 1, -10, 40, 18, 0.32] });
  const K = kalshiStation(renderer); K.position.set(-5.2, FY, 0); K.rotation.y = 0.18; scene.add(K);
  const P = polyStation(renderer); P.position.set(4.6, FY, 0); P.rotation.y = -0.12; scene.add(P);
  const S = pulseScreen(renderer); scene.add(S);
  // лучи от блоков к экрану: рынки и ликвидность те же
  const beams = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(1.6), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    b.renderOrder = 6; scene.add(b); beams.push(b);
  }
  const kl = new THREE.PointLight(C.or, 0, 10, 2); kl.position.set(-5.2, 1.5, 3); scene.add(kl);
  const sync = mirror(scene, [K, P, S], { y: FY, refl: 0.12 });

  const s = SC.who;
  const tK = wt('who', 'Калши'), tReg = wt('who', 'регулятора'), tCF = wt('who', 'Си'), tUSD = wt('who', 'долларах');
  const tP = wt('who', 'Полимаркет'), tChain = wt('who', 'блокчейне'), tUSDC = wt('who', 'Ю');
  const tPM = wt('who', 'Пульс'), tTerm = wt('who', 'терминал'), tSame = wt('who', 'рынки'), tSo = wt('who', 'Поэтому'), tTask = wt('who', 'удобнее');
  cue(tK - 0.1, 'low', 0.7); cue(tCF, 'hit', 0.7); for (let i = 0; i < 6; i++) cue(tUSD + i * 0.09, 'coin', 0.35);
  cue(tP - 0.1, 'whoosh', 0.6); for (let i = 0; i < 4; i++) cue(tChain + i * 0.13, 'tick', 0.5); cue(tUSDC, 'coin', 0.6);
  cue(tPM - 0.1, 'riser', 0.5); cue(tPM + 0.5, 'pop', 0.7); cue(tSame, 'swell', 0.5); cue(tSo - 0.1, 'whoosh', 0.5);
  mus(s.start, 'beat');

  const CAM = [ // t, позиция, цель
    [s.start - 0.6, [-3.0, 1.0, 19], [-4.8, -0.9, 0]],
    [tP - 0.6, [-3.4, 1.2, 18.5], [-4.8, -0.9, 0]],
    [tP + 0.5, [3.2, 0.6, 16.5], [4.8, -1.2, 0]],
    [tPM - 0.2, [3.4, 0.7, 16.5], [4.8, -1.1, 0]],
    [tPM + 1.0, [3.2, 2.2, 22], [4.6, -0.6, 0]],
    [tSo - 0.3, [3.0, 2.3, 22.5], [4.4, -0.6, 0]],
    [tSo + 1.4, [0.6, 2.8, 29], [0.2, -1.0, 0]],
    [s.end + 1.0, [0.4, 2.8, 28], [0.2, -1.0, 0]],
  ];
  const v = (a) => new THREE.Vector3(...a), cp = new THREE.Vector3(), cl = new THREE.Vector3();
  function cam(t) {
    let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
    const u = EZ.inOut(seg(t, CAM[i][0], CAM[i + 1][0]));
    cp.copy(v(CAM[i][1])).lerp(v(CAM[i + 1][1]), u); cl.copy(v(CAM[i][2])).lerp(v(CAM[i + 1][2]), u);
    camera.position.copy(cp); camera.lookAt(cl);
  }
  function frame(t) {
    // Kalshi: здание вырастает, печать, монеты падают в стопку
    const gk = EZ.back(seg(t, tK - 1.1, tK + 0.2)); K.scale.set(1, Math.max(0.002, gk), 1); K.visible = gk > 0.002;
    const sl = EZ.back(seg(t, tCF - 0.15, tCF + 0.35)); K.userData.seal.scale.setScalar(Math.max(0.001, sl)); K.userData.seal.rotation.z = (1 - sl) * 1.5;
    K.userData.stack.children.forEach((c, i) => { const u = EZ.out(seg(t, tUSD - 0.2 + i * 0.09, tUSD + 0.15 + i * 0.09)); c.visible = u > 0.001; c.position.y = 0.07 + i * 0.13 + (1 - u) * 3; });
    kl.intensity = 18 * ramp(t, tCF, 0.4);
    // Polymarket: блоки по очереди, монета USDC
    const gp = EZ.out(seg(t, tP - 0.4, tP + 0.3));
    P.userData.blocks.forEach((b, i) => { const u = i === 0 ? gp : EZ.back(seg(t, tChain - 0.1 + i * 0.13, tChain + 0.3 + i * 0.13)); b.scale.setScalar(Math.max(0.001, u)); b.visible = u > 0.001; });
    P.children.forEach((c) => { if (c.geometry && c.geometry.type === 'CylinderGeometry') c.visible = t > tChain + 0.4; });
    const uc = EZ.back(seg(t, tUSDC - 0.2, tUSDC + 0.4)); P.userData.coin.scale.setScalar(Math.max(0.001, uc)); P.userData.coin.visible = uc > 0.001;
    P.userData.coin.rotation.y = (1 - uc) * 6 + Math.sin(t * 0.8) * 0.25 - 0.2;
    // Pulse Market: экран поднимается над цепочкой
    const gs = EZ.out(seg(t, tPM - 0.2, tPM + 0.9));
    S.visible = gs > 0.001; S.scale.setScalar(Math.max(0.001, lerp(0.25, 0.62, gs)));
    S.position.set(4.6, lerp(FY + 1.0, 0.9, gs) + Math.sin(t * 1.2) * 0.04, 0.25); S.rotation.set(-0.06, -0.12, 0);
    const ba = ramp(t, tSame - 0.3, 0.6);
    beams.forEach((b, i) => {
      const x = 4.6 + (-2.4 + (i + 0.5) * 1.6) * Math.cos(0.12), y0 = FY + 1.25, y1 = 0.9 - 0.9;
      b.position.set(x - 0.2 + i * 0.1, (y0 + y1) / 2, 0.1 - i * 0.05); b.scale.y = Math.max(0.01, y1 - y0);
      b.material.opacity = ba * (0.35 + 0.2 * Math.sin(t * 3 + i * 2)); b.visible = ba > 0.01;
    });
    cam(t);
    sync();
    const wide = ramp(t, tSo, 1.2);
    return { focus: camera.position.distanceTo(cl), aperture: 120 * (1 - wide), maxBlur: 9, bloom: [0.55, 0.5, 0.92], vig: 0.55, ca: 0.8, tm: 0, lock: 1 };
  }
  const posK = new THREE.Vector3(-5.2, 2.2, 0), posP = new THREE.Vector3(4.6, FY + 1.9, 0), posS = new THREE.Vector3(4.6, 2.75, 0.3), posP2 = new THREE.Vector3(0.9, FY + 0.9, 0);
  function overlay(ctx, t) {
    kicker(ctx, 'АНАЛОГИ И АЛЬТЕРНАТИВЫ POLYMARKET', ramp(t, s.start - 0.2, 0.4) * (1 - ramp(t, tK - 0.6, 0.4)));
    const wide = ramp(t, tSo + 0.6, 0.6);
    label(ctx, camera, posK, 'Kalshi', 'БИРЖА США · $', { a: ramp(t, tK, 0.4) });
    label(ctx, camera, posP, 'Polymarket', 'БЛОКЧЕЙН · USDC', { a: ramp(t, tP + 0.2, 0.4) * (1 - ramp(t, tPM - 0.3, 0.3)), size: 50 });
    label(ctx, camera, posP2, 'Polymarket', 'БЛОКЧЕЙН · USDC', { a: ramp(t, tSo + 0.8, 0.5), size: 46 });
    label(ctx, camera, posS, 'Pulse Market', 'ТЕРМИНАЛ POLYMARKET', { a: ramp(t, tTerm, 0.4), size: 50 });
    void wide;
  }
  return { scene, camera, frame, overlay };
}

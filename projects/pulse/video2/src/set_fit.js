// Сцена 10 · «кому что подходит». Три пьедестала одной высоты (без победителя), на них уменьшенные станции.
// Над каждым по словам встают теги; активный пьедестал подсвечен кольцом.
import { THREE, C, W, mirror, lerp, seg, ramp, E as EZ } from './fx.js';
import { darkStage, face, graphite, glowMat, tagCv, kalshiStation, polyStation, pulseScreen, nameplate } from './kit.js';

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 200);
  const FY = -3.3;
  darkStage(scene, renderer, env, { y: FY, glow: [0, 1, -10, 44, 18, 0.32] });
  const s = SC.fit;
  const X = [-6.0, 0, 6.0], peds = [];
  X.forEach((x) => {
    const g = new THREE.Group(); g.position.set(x, FY, 0); scene.add(g);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 1.0, 64), graphite('#191A1F')); p.position.y = 0.5; p.castShadow = p.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.06, 10, 80), glowMat(1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.0;
    g.add(p, ring); peds.push({ g, ring });
  });
  const K = kalshiStation(renderer); K.scale.setScalar(0.5); K.position.y = 1.0; peds[0].g.add(K);
  const P = polyStation(renderer); P.scale.setScalar(0.55); P.position.y = 1.0; peds[1].g.add(P);
  const S = pulseScreen(renderer); S.scale.setScalar(0.5); S.position.set(0, 2.0, 0); S.rotation.x = -0.08; peds[2].g.add(S);
  const names = [['Kalshi', 'БИРЖА США'], ['Polymarket', 'БЛОКЧЕЙН'], ['Pulse Market', 'ТЕРМИНАЛ']].map(([n, sub], i) => { const m = nameplate(renderer, n, sub); m.position.set(0, 0.5, 2.25); m.rotation.x = -0.12; peds[i].g.add(m); return m; });
  const TAGS = [
    [[wt('fit', 'регулируемая'), 'РЕГУЛИРУЕМАЯ БИРЖА'], [wt('fit', 'доллары'), 'ДОЛЛАРЫ']],
    [[wt('fit', 'первоисточник'), 'ПЕРВОИСТОЧНИК РЫНКОВ'], [wt('fit', 'Ю'), 'USDC']],
    [[wt('fit', 'вход'), 'ВХОД ПО ПОЧТЕ'], [wt('fit', 'скринер'), 'СКРИНЕР'], [wt('fit', 'аналитика'), 'АНАЛИТИКА'], [wt('fit', 'русский'), 'РУССКИЙ ИНТЕРФЕЙС']],
  ];
  const tags = TAGS.map((list, i) => list.map(([t0, sx], k) => { const m = face(tagCv(sx, { hot: k === 0, size: 36 }), renderer, 118); scene.add(m); return { m, t0, i, k }; })).flat();
  const tOn = [wt('fit', 'Калши'), wt('fit', 'Полимаркет'), wt('fit', 'Пульс')];
  tOn.forEach((t0) => cue(t0 - 0.1, 'card', 0.7)); tags.forEach(({ t0 }) => cue(t0, 'pop', 0.55));
  mus(s.start - 0.3, 'lift');
  const sync = mirror(scene, peds.map((p) => p.g), { y: FY, refl: 0.1 });
  const TOP = [1.0 + 2.2, 1.0 + 1.0, 1.0 + 2.6];
  function frame(t) {
    const act = t < tOn[1] - 0.2 ? 0 : t < tOn[2] - 0.2 ? 1 : 2, any = t > tOn[0] - 0.3;
    peds.forEach((p, i) => {
      const a = EZ.out(seg(t, s.start - 0.3 + i * 0.12, s.start + 0.5 + i * 0.12));
      p.g.position.y = FY - (1 - a) * 1.2; p.g.visible = a > 0.01;
      const on = any && i === act ? 1 : 0.35; p.ring.material.color.copy(new THREE.Color(C.or).multiplyScalar(2.4 * on));
    });
    tags.forEach(({ m, t0, i, k }) => {
      const u = EZ.back(seg(t, t0 - 0.15, t0 + 0.3)); m.visible = u > 0.01; m.scale.setScalar(Math.max(0.01, u));
      m.position.set(X[i], FY + TOP[i] + 0.55 + k * 0.7 + (1 - u) * 0.5, 0.6);
    });
    S.position.y = 2.0 + Math.sin(t * 1.2) * 0.05;
    const k = seg(t, s.start - 1, s.end + 1), ax = lerp(0, X[act] * 0.18, ramp(t, tOn[0], 1));
    camera.position.set(lerp(-0.5, 0.5, k), 1.0, lerp(25, 24, k)); camera.lookAt(0, -1.4, 0); void ax;
    sync();
    return { focus: camera.position.distanceTo(new THREE.Vector3(0, -1, 0)), aperture: 0, maxBlur: 8, bloom: [0.55, 0.5, 0.92], vig: 0.55, ca: 0.8, tm: 0, lock: 1 };
  }
  return { scene, camera, frame };
}

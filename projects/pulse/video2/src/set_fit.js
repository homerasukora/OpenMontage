// Сцена 10 · «кому что подходит». Три стеклянных пьедестала одной высоты (без победителя), на них стеклянные плиты
// с логотипами Kalshi · Polymarket · Pulse Market. Над каждой по словам встают теги; активная плита чуть приподнята,
// её пьедестал — оранжевое стекло.
import { THREE, C, W, lerp, seg, ramp, E as EZ } from './fx.js';
import { darkStage, face, tagCv, glassM, orangeGlass, glassCard, logoCv, brands, glint } from './kit.js';

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  await brands();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 200);
  const FY = -2.6;
  const { rim } = darkStage(scene, renderer, env, { y: FY, glow: [0, 1.5, -12, 46, 20, 0.3], warm: [0, -30] });
  glint(scene);
  rim.intensity = 0.6; // контровой блик на крышке центрального пьедестала давал жёлтое пятно
  const s = SC.fit;
  const X = [-6.0, 0, 6.0], peds = [];
  const clear = glassM({ rough: 0.32, att: '#4A4E5C', attD: 0.7 }), hot = orangeGlass({ rough: 0.2, attD: 0.9 });
  const tint = ['#00D296', '#2E5CFF', '#FF4D00'];
  ['kalshi', 'poly', 'pulse'].forEach((kind, i) => {
    const g = new THREE.Group(); g.position.set(X[i], FY, 0); scene.add(g);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.4, 64), clear); p.position.y = 0.2;
    const plate = glassCard(logoCv(kind, { w: 1080, h: 780 }), renderer, { px: 300, thick: 0.3, r: 0.26, mat: glassM({ att: tint[i], attD: 7, rough: 0.07, thick: 0.6 }) });
    g.add(p, plate); peds.push({ g, p, plate });
  });
  const TAGS = [
    [[wt('fit', 'регулируемая'), 'РЕГУЛИРУЕМАЯ БИРЖА'], [wt('fit', 'доллары'), 'ДОЛЛАРЫ']],
    [[wt('fit', 'первоисточник'), 'ПЕРВОИСТОЧНИК РЫНКОВ'], [wt('fit', 'Ю'), 'USDC']],
    [[wt('fit', 'вход'), 'ВХОД ПО ПОЧТЕ'], [wt('fit', 'скринер'), 'СКРИНЕР'], [wt('fit', 'аналитика'), 'АНАЛИТИКА'], [wt('fit', 'русский'), 'РУССКИЙ ИНТЕРФЕЙС']],
  ];
  const tags = TAGS.map((list, i) => list.map(([t0, sx], k) => { const m = face(tagCv(sx, { hot: k === 0, size: 38 }), renderer, 125); scene.add(m); return { m, t0, i, k }; })).flat();
  const tOn = [wt('fit', 'Калши'), wt('fit', 'Полимаркет'), wt('fit', 'Пульс')];
  tOn.forEach((t0) => cue(t0 - 0.1, 'card', 0.7)); tags.forEach(({ t0 }) => cue(t0, 'pop', 0.55));
  mus(s.start - 0.3, 'lift');
  const PY = 0.4 + 1.3;                 // центр плиты над полом
  function frame(t) {
    const act = t < tOn[1] - 0.2 ? 0 : t < tOn[2] - 0.2 ? 1 : 2, any = t > tOn[0] - 0.3;
    peds.forEach(({ g, p, plate }, i) => {
      const a = EZ.out(seg(t, s.start - 0.3 + i * 0.12, s.start + 0.5 + i * 0.12));
      g.position.y = FY - (1 - a) * 1.2; g.visible = a > 0.01;
      const on = any && i === act;
      p.material = on ? hot : clear;
      const lift = EZ.inOut(seg(t, (tOn[i] ?? 0) - 0.3, (tOn[i] ?? 0) + 0.2)) * (i === act ? 1 : 0);
      plate.position.set(0, PY + lift * 0.25 + Math.sin(t * 1.1 + i) * 0.03, 0); plate.rotation.y = (i - 1) * -0.08;
    });
    tags.forEach(({ m, t0, i, k }) => {
      const u = EZ.back(seg(t, t0 - 0.15, t0 + 0.3)); m.visible = u > 0.01; m.scale.setScalar(Math.max(0.01, u));
      m.position.set(X[i], FY + 0.4 + 2.6 + 0.66 + k * 0.66 + (1 - u) * 0.4, 0.4);
    });
    const k = seg(t, s.start - 1, s.end + 1);
    camera.position.set(lerp(-0.5, 0.5, k), 0.9, lerp(24.5, 23.5, k)); camera.lookAt(0, -0.55, 0);
    return { focus: 24, aperture: 0, maxBlur: 8, bloom: [0.5, 0.5, 0.92], vig: 0.55, ca: 0.7, tm: 0, lock: 1 };
  }
  return { scene, camera, frame };
}

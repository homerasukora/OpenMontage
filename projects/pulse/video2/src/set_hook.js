// Сцена 1 · хук (оранжевый режим). Два монолита из дымчатого стекла с логотипами Polymarket и Kalshi вырастают
// из оранжевого стола на свои слова; на «при чём тут Pulse Market» сверху опускается тёмный экран-терминал и встаёт
// на монолит Polymarket; на «четыре вопроса» перед монолитами падают четыре карточки «?». Камера — один пролёт.
import { THREE, RoundedBoxGeometry, C, F, W, cv, tex, txt, rr, orangeSet, inkMat, lerp, seg, ramp, E as EZ } from './fx.js';
import { face, pulseScreen, glassM, ink as inkFace, logoCv, brands } from './kit.js';

function nameFace(s) {
  const c = cv(1000, 300), g = c.getContext('2d');
  txt(g, s, 500, 200, { w: 800, size: s.length > 7 ? 150 : 180, col: '#F2F3F5', align: 'center', track: -0.03 });
  return c;
}
function qCard() {
  const c = cv(400, 520), g = c.getContext('2d');
  txt(g, '?', 200, 380, { w: 800, size: 340, col: '#FFF4EC', align: 'center' });
  return c;
}

export async function build({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  await brands();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.or);
  const camera = new THREE.PerspectiveCamera(30, W / 1080, 0.2, 300);
  const { wall, key } = orangeSet(scene, { shadow: [-16, 16, 16, -16], w: 300, h: 300 });
  wall.rotation.x = -Math.PI / 2;
  key.position.set(-8, 18, 11); key.shadow.camera.updateProjectionMatrix();
  const sweep = new THREE.PointLight('#FFF4EA', 0, 9, 2); scene.add(sweep);
  const ink = inkMat(); ink.clearcoat = 0.7; ink.clearcoatRoughness = 0.06; ink.specularIntensity = 0.9; ink.envMap = env; ink.envMapIntensity = 0.25;

  // монолиты: растут из стола (масштаб по высоте от основания)
  const MH = 5.2, MW = 3.4, MD = 1.4;
  // монолиты из дымчатого стекла, на лицевой грани — официальные логотипы
  const smoke = glassM({ att: '#6A2A08', attD: 2.6, rough: 0.1, thick: 1.2, irid: 0.35 });
  const mono = (x, kind) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0);
    const geo = new RoundedBoxGeometry(MW, MH, MD, 6, 0.22); geo.translate(0, MH / 2, 0);
    const b = new THREE.Mesh(geo, smoke); b.castShadow = true;
    const f = kind === 'poly' ? inkFace(logoCv('poly', { w: 1000, h: 420 }), renderer, 300) : inkFace(logoCv('kalshi', { w: 1000, h: 420 }), renderer, 300);
    f.position.set(0, MH * 0.6, MD / 2 + 0.012);
    g.add(b, f); scene.add(g); return g;
  };
  const mP = mono(-3.0, 'poly'), mK = mono(3.0, 'kalshi');
  // экран Pulse Market (тёмный, знак — оригинальный PNG)
  const scr = pulseScreen(renderer); scr.scale.setScalar(0.7); scene.add(scr);
  scr.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // четыре карточки «?»
  const qc = qCard(), qs = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new RoundedBoxGeometry(1.25, 1.6, 0.2, 5, 0.16), smoke); b.castShadow = true;
    const f = inkFace(qc, renderer, 320); f.position.z = 0.105;
    g.add(b, f); scene.add(g); qs.push(g);
  }

  const tP = wt('hook', 'Полимаркет'), tK = wt('hook', 'Калши'), tPM = wt('hook', 'Пульс'), tCmp = wt('hook', 'Сравним');
  const tQ = wt('hook', 'четыре'), tEnd = SC.hook.end;
  cue(0.05, 'whoosh', 0.5); cue(tP - 0.05, 'low', 0.8); cue(tK - 0.05, 'low', 0.8); cue(tPM + 0.45, 'hit', 0.8); cue(tPM - 0.1, 'riser', 0.5);
  for (let i = 0; i < 4; i++) cue(tQ + 0.1 + i * 0.16, 'tick', 0.55);
  cue(tCmp, 'pulse', 0.6);
  mus(0, 'intro'); mus(tCmp - 0.2, 'beat');

  // пролёт камеры
  const KP = [[0, -0.6, 0.9, 10.5, -3.0, 3.0, 0], [1.9, 1.2, 1.5, 11.5, 0.6, 3.1, 0], [3.7, -0.8, 7.5, 17.0, -1.8, 3.4, 0],
    [6.0, 1.4, 7.9, 22.0, -0.3, 3.2, 0.4], [10.4, 1.9, 8.4, 24.5, 0, 3.05, 1.2], [tEnd + 1.2, 2.2, 8.7, 25.5, 0, 2.95, 1.6]];
  const P = new THREE.CatmullRomCurve3(KP.map((k) => new THREE.Vector3(k[1], k[2], k[3])), false, 'centripetal');
  const L = new THREE.CatmullRomCurve3(KP.map((k) => new THREE.Vector3(k[4], k[5], k[6])), false, 'centripetal');
  const uAt = (t) => {
    let i = 0; while (i < KP.length - 2 && t > KP[i + 1][0]) i++;
    const v = clamp01((t - KP[i][0]) / (KP[i + 1][0] - KP[i][0]));
    const w = i === KP.length - 2 ? 1 - Math.pow(1 - v, 2) : v;
    return (i + w) / (KP.length - 1);
  };
  const look = new THREE.Vector3();
  function frame(t) {
    const gP = EZ.back(seg(t, tP - 0.3, tP + 0.5)), gK = EZ.back(seg(t, tK - 0.3, tK + 0.5));
    mP.scale.set(1, Math.max(0.002, gP), 1); mK.scale.set(1, Math.max(0.002, gK), 1); mP.visible = gP > 0.002; mK.visible = gK > 0.002;
    // экран опускается сверху и встаёт на монолит Polymarket
    const d = EZ.out(seg(t, tPM - 0.25, tPM + 0.7));
    scr.visible = d > 0.001;
    scr.position.set(-3.0, lerp(14, MH + 1.05, d), lerp(-1.5, 0.15, d)); scr.rotation.set(lerp(-1.1, -0.22, d), lerp(0.6, 0.12, d), 0);
    scr.position.y += Math.sin(t * 1.4) * 0.04 * d;
    // карточки «?»
    qs.forEach((g, i) => {
      const u = EZ.back(seg(t, tQ + i * 0.16, tQ + i * 0.16 + 0.55));
      g.visible = u > 0.001;
      g.position.set(-3.3 + i * 2.2, lerp(7, 0.82, u), 4.6);
      g.rotation.set((1 - u) * 1.2, (1 - u) * 0.9 - 0.12 + i * 0.08, (1 - u) * (i % 2 ? -0.6 : 0.6));
    });
    const u = uAt(t);
    P.getPoint(u, camera.position); L.getPoint(u, look);
    camera.up.set(Math.sin(0.05 * (1 - seg(t, 0, 3.5))), 1, 0).normalize();
    camera.lookAt(look);
    const fov = lerp(36, 30, EZ.inOut(seg(t, 0.5, 5)));
    if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const sw = seg(t, 0.2, 6);
    sweep.position.set(lerp(-7, 7, sw), 2.5, lerp(4, 2, sw)); sweep.intensity = 0;
    const ap = 60 * (1 - ramp(t, 2.0, 1.6));
    return { focus: camera.position.distanceTo(look), aperture: ap, maxBlur: 6, bloom: [0.12, 0.4, 1.4], vig: 0.26, ca: 0.4, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) {
  }
  return { scene, camera, frame, overlay, ink: (t) => t >= 3.4, wm: true, subStyle: { col: 'rgba(242,243,245,.85)', acc: '#FFFFFF' } };
}
const clamp01 = (x) => Math.min(1, Math.max(0, x));

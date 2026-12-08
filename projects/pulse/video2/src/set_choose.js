// Сцена 11 · «как выбрать — четыре вопроса» (оранжевый режим, закрывает петлю из хука).
// Четыре карточки из дымчатого стекла лежат на столе лицом вниз; на «Первый… Четвёртый» встают по очереди. На CTA — складываются
// в стопку слева, справа крупно вопрос к зрителю.
import { THREE, RoundedBoxGeometry, C, F, W, H, cv, txt, rr, orangeSet, inkMat, lerp, seg, ramp, E as EZ } from './fx.js';
import { glassM, ink as inkFace } from './kit.js';

const Q = [['ПОПОЛНЕНИЕ', ['$ или', 'стейблкоины?']], ['БИРЖА', ['Нужна', 'регулируемая?']], ['ИНСТРУМЕНТЫ', ['Скринер', 'и аналитика?']], ['ВХОД И ЯЗЫК', ['Почта', 'и русский?']]];
function icon(g, k, x, y) {
  g.save(); g.translate(x, y); g.strokeStyle = '#FFFFFF'; g.fillStyle = '#FFFFFF'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 0) { g.beginPath(); g.arc(-50, 0, 70, 0, 7); g.stroke(); txt(g, '$', -50, 30, { w: 800, size: 90, col: '#FFFFFF', align: 'center' }); g.beginPath(); g.arc(70, 0, 70, 0, 7); g.stroke(); txt(g, 'USD', 70, 16, { w: 800, size: 40, col: '#FFFFFF', align: 'center' }); }
  if (k === 1) { g.beginPath(); g.moveTo(0, -85); g.lineTo(75, -55); g.lineTo(70, 20); g.quadraticCurveTo(50, 70, 0, 90); g.quadraticCurveTo(-50, 70, -70, 20); g.lineTo(-75, -55); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-30, 0); g.lineTo(-5, 25); g.lineTo(35, -25); g.stroke(); }
  if (k === 2) { [[-70, 40], [-20, 90], [30, 60], [80, 130]].forEach(([bx, h]) => { rr(g, bx - 20, 80 - h, 40, h, 8); g.fill(); }); g.fillRect(-100, 86, 210, 10); }
  if (k === 3) { g.beginPath(); rr(g, -95, -60, 190, 125, 14); g.stroke(); g.beginPath(); g.moveTo(-90, -52); g.lineTo(0, 15); g.lineTo(90, -52); g.stroke(); }
  g.restore();
}
function cardCv(k) {
  const c = cv(720, 920), g = c.getContext('2d');
  txt(g, String(k + 1), 60, 160, { w: 800, size: 150, col: '#FFFFFF', track: -0.03 });
  txt(g, Q[k][0], 660, 92, { w: 500, size: 34, fam: F.mono, col: 'rgba(255,240,230,.8)', align: 'right', track: 0.1 });
  icon(g, k, 360, 390);
  Q[k][1].forEach((s, i) => txt(g, s, 60, 690 + i * 92, { w: 700, size: 78, col: '#F2F3F5', track: -0.02 }));
  return c;
}

export async function build({ E, cue, mus, wt, SC, HIDE }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.or);
  const camera = new THREE.PerspectiveCamera(28, W / 1080, 0.3, 300);
  const { wall, key } = orangeSet(scene, { shadow: [-16, 16, 16, -16], w: 300, h: 300 });
  wall.rotation.x = -Math.PI / 2; key.position.set(-8, 18, 12); key.shadow.camera.updateProjectionMatrix();
  const ink = inkMat(); ink.clearcoat = 0.7; ink.clearcoatRoughness = 0.06; ink.envMap = env; ink.envMapIntensity = 0.2;
  const CW = 3.4, CH = 4.35;
  // карточки из дымчатого стекла (как монолиты в хуке)
  const smoke = glassM({ att: '#5A2206', attD: 1.7, rough: 0.12, thick: 1.0, irid: 0.35 });
  const cards = [0, 1, 2, 3].map((k) => {
    const g = new THREE.Group(), piv = new THREE.Group(); g.add(piv); scene.add(g);
    const geo = new RoundedBoxGeometry(CW, CH, 0.26, 6, 0.26); geo.translate(0, CH / 2, 0);
    const b = new THREE.Mesh(geo, smoke); b.castShadow = true;
    const f = inkFace(cardCv(k), renderer, 212); f.position.set(0, CH / 2, 0.135);
    piv.add(b, f); return { g, piv };
  });
  const s = SC.choose;
  const tQ = [wt('choose', 'Первый'), wt('choose', 'Второй'), wt('choose', 'Третий'), wt('choose', 'четвертый')];
  const tFour = wt('choose', 'четыре'), tCTA = wt('choose', 'важнее') - 0.7, tWrite = wt('choose', 'Напишите');
  cue(tFour, 'riser', 0.5); for (let k = 0; k < 4; k++) cue(tFour + 0.2 + k * 0.1, 'tick', 0.5); tQ.forEach((t0) => cue(t0 - 0.05, 'flip', 0.8));
  cue(tCTA - 0.2, 'whoosh', 0.6); cue(tCTA + 0.4, 'hit', 0.7); cue(tWrite, 'pop', 0.7);
  mus(s.start - 0.3, 'beat'); mus(tCTA - 0.2, 'question');
  HIDE.push([tCTA - 0.25, s.end + 0.6]);
  const X = [-5.55, -1.85, 1.85, 5.55];
  function frame(t) {
    const cta = EZ.inOut(seg(t, tCTA - 0.2, tCTA + 0.8));
    cards.forEach(({ g, piv }, k) => {
      const a = EZ.out(seg(t, tFour + k * 0.1 - 0.1, tFour + k * 0.1 + 0.4));
      const up = EZ.back(seg(t, tQ[k] - 0.15, tQ[k] + 0.45));
      const nx = tQ[k + 1] ?? tCTA, act = ramp(t, tQ[k] - 0.1, 0.3) * (1 - ramp(t, nx - 0.2, 0.3));
      g.visible = a > 0.01;
      // лицом вниз на столе → встаёт; активная выходит вперёд
      piv.rotation.x = lerp(Math.PI / 2, -0.06, up);
      g.position.set(lerp(X[k], -6.4 + k * 0.12, cta), (1 - a) * 2 + cta * k * 0.0, lerp(0.5 + act * 1.4 + (1 - up) * 0.6, -1.5 - k * 0.35, cta));
      g.rotation.y = lerp(0, 0.35, cta); g.rotation.z = cta * (k - 1.5) * 0.04;
      g.scale.setScalar(Math.max(0.01, a) * (1 + act * 0.06));
    });
    const k = seg(t, s.start - 1, s.end + 1);
    camera.position.set(lerp(-0.6, 0.6, k), lerp(6.4, 5.8, k), lerp(21.5, 20.5, k)); camera.lookAt(0, 1.7, 0);
    return { focus: 24, aperture: 0, bloom: [0.1, 0.4, 1.6], vig: 0.22, ca: 0.5, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) {
    const a = ramp(t, tCTA + 0.2, 0.4);
    if (a > 0.01) {
      ctx.save(); ctx.globalAlpha *= a;
      txt(ctx, 'Что для вас', W - 140, 420, { w: 800, size: 108, col: C.ink, align: 'right', track: -0.03 });
      txt(ctx, 'важнее?', W - 140, 530, { w: 800, size: 108, col: C.ink, align: 'right', track: -0.03 });
      ctx.globalAlpha *= ramp(t, tWrite - 0.1, 0.4) / Math.max(a, 1e-3) * a;
      txt(ctx, 'Напишите в комментариях', W - 140, 640, { w: 600, size: 58, col: '#F2F3F5', align: 'right', track: -0.01 });
      ctx.restore();
    }
  }
  return { scene, camera, frame, overlay, ink: true };
}

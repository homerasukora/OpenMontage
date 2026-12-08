// Хук (0–16 с), оранжевый режим, без крупных слов — визуализация.
// A · «Цена — это вероятность? … почти»: поле 10×10 на оранжевом столе; плашка «ЦЕНА «ДА» 25¢»,
//     25 клеток из 100 поднимаются белыми столбиками, плашка «ВЕРОЯТНОСТЬ 25%?» → на «почти» переворачивается в «≈ 25%».
// B · «Что такое рынок предсказаний…»: экран «Прогнозы» сайта (RU) — тёмная панель на оранжевом. На «по словам» гаснут
//     вопросы, на «по цене» загораются проценты; на «Через минуту…» камера подъезжает к рынку про снег (25%).
import { THREE, RoundedBoxGeometry, C, F, W, cv, tex, txt, rr, logoImg, orangeSet, inkMat, lerp, seg, ramp, E as EZ, illus, section } from './fx.js';

const WHITE = () => new THREE.MeshLambertMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: 0.78 });

// плоскость-«наклейка» на холсте; fade — для плавного появления (прозрачная всегда, глубину не пишет)
function face(c, renderer, px, { fade = false, shadow = false } = {}) {
  const map = tex(c, renderer);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / px, c.height / px),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: !fade, alphaTest: fade ? 0 : 0.5, toneMapped: false }));
  if (fade) m.renderOrder = 5;
  if (shadow) { m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 }); }
  m.userData.cv = c;
  return m;
}
// чёрная плашка на оранжевом: ярлык моно + крупное значение
function inkChip(label, value, { w = 960, h = 330, acc = false } = {}) {
  const c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = C.ink; rr(g, 0, 0, w, h, 56); g.fill();
  g.fillStyle = C.or; g.beginPath(); g.arc(70, 88, 12, 0, Math.PI * 2); g.fill();
  txt(g, label, 100, 103, { w: 500, size: 42, fam: F.mono, col: 'rgba(242,243,245,.62)', track: 0.06 });
  txt(g, value, 60, h - 62, { w: 800, size: 160, col: acc ? C.or : C.t1, track: -0.03 });
  return c;
}

export async function buildA({ E, cue, mus, wt }) {
  const { renderer } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.or);
  const camera = new THREE.PerspectiveCamera(24, W / 1080, 0.3, 200);
  const { wall, key } = orangeSet(scene, { shadow: [-14, 14, 14, -14] });
  wall.rotation.x = -Math.PI / 2;
  key.position.set(-7, 17, 9); key.shadow.camera.updateProjectionMatrix();

  // поле 10×10: 1 клетка = 1¢ = 1%; дальние 25 клеток — «Да»
  const ink = inkMat(), white = WHITE();
  const geo = new RoundedBoxGeometry(0.84, 1, 0.84, 4, 0.09); geo.translate(0, 0.5, 0);
  const cells = [];
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
    const yes = r < 2 || (r === 2 && c < 5);
    const m = new THREE.Mesh(geo, ink); m.castShadow = m.receiveShadow = true;
    m.position.set(c - 4.5, 0, r - 4.5); m.scale.y = 0.2; scene.add(m);
    cells.push({ m, yes, r, c, k: r * 10 + c });
  }
  // плашки
  const ch1 = face(inkChip('ЦЕНА «ДА»', '25¢'), renderer, 200, { shadow: true });
  const c2a = inkChip('ВЕРОЯТНОСТЬ', '25%?'), c2b = inkChip('ВЕРОЯТНОСТЬ', '≈ 25%', { acc: true });
  const ch2 = face(c2a, renderer, 200, { shadow: true }); const t2b = tex(c2b, renderer), t2a = ch2.material.map;
  scene.add(ch1, ch2);

  const t0 = wt('hook', 'Цена'), tV = wt('hook', 'вероятность'), tAlm = wt('hook', 'почти'), tEnd = wt('hook', 'Что');
  cue(t0 - 0.05, 'card', 0.9); cue(tV, 'riser', 0.7); for (let k = 0; k < 3; k++) cue(tV + 0.25 + k * 0.22, 'tick', 0.45); cue(tAlm, 'flip', 0.9);
  mus(0, 'intro');

  const camT = new THREE.Vector3();
  function frame(t) {
    // столбики «Да»: волна от дальнего ряда
    for (const q of cells) {
      if (!q.yes) continue;
      const u = EZ.back(seg(t, tV + q.k * 0.022, tV + q.k * 0.022 + 0.55));
      q.m.scale.y = lerp(0.2, 1.65, u);
      q.m.material = u > 0.08 ? white : ink;
    }
    // камера: медленный облёт сверху
    const k = seg(t, 0, tEnd + 0.4);
    const az = lerp(-0.26, -0.1, EZ.inOut(k)), dist = lerp(33, 31, k), el = 0.92;
    camera.position.set(Math.sin(az) * dist * Math.cos(el) + 3.0, Math.sin(el) * dist, Math.cos(az) * dist * Math.cos(el) + 2.4);
    camT.set(3.2, 0.4, 1.2); camera.lookAt(camT);
    // плашка 1 — падает на «Цена»; плашка 2 — на «вероятность»
    const a1 = EZ.back(seg(t, t0 - 0.15, t0 + 0.4)), a2 = EZ.back(seg(t, tV + 0.35, tV + 0.9));
    ch1.visible = a1 > 0.01; ch2.visible = a2 > 0.01; const CS = 1.25;
    ch1.position.set(10.2, 1.6, -1.6 + (1 - a1) * -2); ch1.scale.setScalar(CS * Math.max(0.01, a1));
    ch2.position.set(10.2, 0.9, 2.2 + (1 - a2) * -2); ch2.scale.setScalar(CS * Math.max(0.01, a2));
    for (const m of [ch1, ch2]) m.quaternion.copy(camera.quaternion);
    // «почти»: плашка переворачивается, «25%?» → «≈ 25%»
    const f = seg(t, tAlm - 0.08, tAlm + 0.42);
    ch2.material.map = f < 0.5 ? t2a : t2b;
    ch2.customDepthMaterial.map = ch2.material.map;
    ch2.rotateX((f < 0.5 ? f : f - 1) * Math.PI);
    return { focus: 18, aperture: 0, bloom: [0.08, 0.4, 1.6], vig: 0.22, ca: 0.4, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) { section(ctx, '01 / Определение', { dark: true }); }
  return { scene, camera, frame, overlay, ink: true };
}

// ── B · экран «Прогнозы» ──
const PX = 160, PW = 12.4, PH = 8.2;
const ROWS = [
  ['Будет ли в Москве снежный покров 1 января?', 25, '#5B8DEF'],
  ['Какую цену биткоин достигнет в декабре?', 79, '#F7931A'],
  ['Самая высокая температура в Гонконге 10 декабря?', 42, '#43B581'],
  ['Средняя цена аренды H100 в марте 2027 года?', 96, '#8E9099'],
  ['Сколько подарков Санта доставит в 2026 году?', 84, '#E2363A'],
];
function panelCv() {
  const w = PW * PX, h = PH * PX, c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = '#131418'; rr(g, 0, 0, w, h, 40); g.fill();
  g.fillStyle = '#18191D'; rr(g, 0, 0, w, 150, [40, 40, 0, 0]); g.fill();
  const L = logoImg(), lh = 74; g.drawImage(L, 56, 38, lh * L.width / L.height, lh);
  txt(g, 'RU', w - 300, 99, { w: 500, size: 40, fam: F.text, col: C.t1 });
  g.fillStyle = C.or; rr(g, w - 236, 36, 180, 78, 18); g.fill();
  txt(g, 'Войти', w - 146, 89, { w: 600, size: 36, fam: F.text, col: C.ink, align: 'center' });
  g.fillStyle = '#222329'; rr(g, 56, 186, w - 112, 92, 46); g.fill();
  g.strokeStyle = C.t3; g.lineWidth = 5; g.beginPath(); g.arc(118, 228, 17, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(131, 241); g.lineTo(146, 256); g.stroke();
  txt(g, 'Поиск событий', 172, 246, { w: 400, size: 38, fam: F.text, col: C.t3 });
  g.fillStyle = '#18191D'; rr(g, 40, 330, w - 80, h - 370, 30); g.fill();
  txt(g, 'В ТРЕНДЕ', 84, 398, { w: 500, size: 32, fam: F.text, col: C.t2, track: 0.06 });
  txt(g, 'Все ›', w - 84, 398, { w: 600, size: 34, fam: F.text, col: C.or, align: 'right' });
  return c;
}
const rowYc = (i) => 470 + i * 152;     // центр строки, px холста панели
function qCv(s, col) {
  const c = cv(1500, 120), g = c.getContext('2d');
  g.fillStyle = col; g.beginPath(); g.arc(34, 60, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(26, 52, 9, 0, Math.PI * 2); g.fill();
  txt(g, s, 86, 78, { w: 500, size: 50, fam: F.text, col: C.t1 });
  return c;
}
function pctCv(v) {
  const c = cv(320, 120), g = c.getContext('2d');
  const wp = txt(g, '%', 300, 80, { w: 500, size: 40, fam: F.text, col: '#BFC1C8', align: 'right' });
  txt(g, String(v), 300 - wp - 6, 82, { w: 700, size: 68, col: '#FFFFFF', align: 'right', track: -0.02 });
  return c;
}
function frameCv() {
  const c = cv(1940, 150), g = c.getContext('2d');
  g.shadowColor = 'rgba(255,90,20,.9)'; g.shadowBlur = 22;
  g.strokeStyle = '#FF6A1F'; g.lineWidth = 6; rr(g, 16, 16, 1908, 118, 26); g.stroke();
  return c;
}

export async function buildB({ E, cue, mus, wt, SC }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.or);
  const camera = new THREE.PerspectiveCamera(26, W / 1080, 0.3, 200);
  const { key } = orangeSet(scene, { shadow: [-14, 14, 10, -10] });
  key.position.set(-8, 10, 16); key.shadow.camera.updateProjectionMatrix();

  const panel = new THREE.Group(); scene.add(panel);
  const body = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, 0.34, 6, 0.3),
    new THREE.MeshLambertMaterial({ color: '#0E0F12' }));
  body.castShadow = true; panel.add(body);
  const pf = face(panelCv(), renderer, PX); pf.position.z = 0.172; panel.add(pf);
  const x0 = -PW / 2, y0 = PH / 2;
  const rows = ROWS.map(([q, v, col], i) => {
    const g = new THREE.Group(); g.position.set(0, y0 - rowYc(i) / PX, 0.174); panel.add(g);
    const qm = face(qCv(q, col), renderer, PX); qm.position.x = x0 + (84 + 750) / PX; g.add(qm);
    const pm = face(pctCv(v), renderer, PX); pm.position.x = x0 + (PW * PX - 84 - 160) / PX; g.add(pm);
    return { g, qm, pm };
  });
  const hl = face(frameCv(), renderer, PX, { fade: true }); hl.material.opacity = 0; rows[0].g.add(hl); hl.position.z = -0.002;
  hl.material.blending = THREE.AdditiveBlending;

  const tIn = wt('hook', 'Что') - 0.25, tSl = wt('hook', 'словам'), tCe = wt('hook', 'цене'), tTh = wt('hook', 'Через'), tEnd = SC.hook.end + 0.6;
  cue(tIn + 0.35, 'card', 0.8); cue(tSl - 0.05, 'tick', 0.5); cue(tCe - 0.05, 'pop', 0.85); cue(tTh, 'slide', 0.7);
  mus(wt('hook', 'рынок', 1), 'beat');

  const orC = new THREE.Color(C.or).multiplyScalar(1.15), wC = new THREE.Color(1, 1, 1), tmp = new THREE.Color();
  const look = new THREE.Vector3();
  const pushOn = (t) => EZ.inOut(seg(t, tTh - 0.1, tEnd));
  function frame(t) {
    // панель встаёт снизу
    const a = EZ.out(seg(t, tIn - 0.2, tIn + 0.9));
    panel.position.set(0, lerp(-10, 0.45, a), 0.9); panel.rotation.set(lerp(0.5, 0.04, a) * (1 - pushOn(t)), lerp(-0.12, 0.05, a) * (1 - pushOn(t)), 0);
    const dim = ramp(t, tSl - 0.15, 0.4), lit = (i) => EZ.back(seg(t, tCe - 0.1 + i * 0.06, tCe + 0.35 + i * 0.06));
    const foc = ramp(t, tTh - 0.15, 0.5);
    rows.forEach((r, i) => {
      const L = lit(i), off = i ? foc : 0;
      // вопросы гаснут на «по словам»; рынок про снег возвращается на «Через минуту»
      const qd = lerp(1, 0.32, dim), qb = i ? qd * lerp(1, 0.6, foc) : lerp(qd, 1, foc);
      r.qm.material.color.setScalar(qb);
      tmp.copy(wC).lerp(orC, Math.min(1, L)); tmp.multiplyScalar(lerp(1, 0.35, off)); r.pm.material.color.copy(tmp);
      r.pm.scale.setScalar(1 + 0.22 * L); r.pm.position.z = 0.3 * L;
      r.g.position.z = 0.174 + (i ? 0 : foc * 0.55);
    });
    hl.material.opacity = foc;
    // камера: спокойный план → наезд на «снег 25%»
    const p = pushOn(t), d = seg(t, tIn, tTh);
    const ry = panel.position.y + y0 - rowYc(0) / PX;
    camera.position.set(lerp(0.7 - d * 0.6, 0, p), lerp(-0.1, 0.6, p), lerp(28.5 - d * 1.0, 22, p));
    look.set(0, lerp(0.8, 0.55, p), 0); camera.lookAt(look);
    const fd = camera.position.distanceTo(new THREE.Vector3(0, ry, 1.6));
    return { focus: fd, aperture: 90 * p, maxBlur: 7, bloom: [0.12, 0.45, 1.3], vig: 0.24, ca: 0.4, tm: 0, lock: 1 };
  }
  const swap = tTh - 0.13;   // субтитры: чёрные на оранжевом → светлые, когда панель закрывает низ кадра
  function overlay(ctx, t) { section(ctx, '01 / Определение', { dark: true }); illus(ctx, ramp(t, tIn + 0.4, 0.4), true); }
  return { scene, camera, frame, overlay, ink: (t) => t < swap, wm: true };
}

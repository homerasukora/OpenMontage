// Сцена 2 · Событие → исходы → рынки (2.5D). Цепочка стеклянных плашек, затем карточка события как в терминале;
// строки «Да»/«Нет» отделяются от карточки и становятся отдельными рынками. На «запомните этот снег» — снег.
import { THREE, C, F, W, cv, txt, rr, ECG, section, illus, chipCv, plaqueCv, glassCv, card, refresh, snow, alpha, mirror, seg, ramp, win, lerp, E as EZ } from './fx.js';
import { panelBase, glossFloor, glowPlane, siteLines } from '../styles/src/ui.js';

const PX = 190;
function ghost(title, rows) {
  const [c, g] = panelBase(900, 620, title, { glow: false });
  rows.forEach((v, i) => { const y = 170 + i * 100; g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, 44, y, 812, 38, 10); g.fill(); g.fillStyle = i ? 'rgba(255,255,255,.4)' : C.or; rr(g, 44, y, 812 * v, 38, 10); g.fill(); });
  return c;
}
const TITLE = ['Будет ли в Москве снежный', 'покров 1 января?'];
function cardCv(chars, hiSnow) {
  const [c, g] = panelBase(1500, 760, 'Событие');
  // заголовок печатается по мере озвучки; «снежный покров» подсвечивается на «снег»
  let left = chars;
  TITLE.forEach((ln, i) => {
    const s = ln.slice(0, Math.max(0, left)); left -= ln.length;
    if (!s) return;
    const y = 190 + i * 92;
    if (hiSnow > 0) {
      // раскраска слов «снежный», «покров»
      let x = 60;
      for (const w of s.split(/(\s+)/)) {
        const hot = /снежн|покров/.test(w);
        const ww = txt(g, w, x, y, { w: 650, size: 76, col: hot ? `rgba(255,${Math.round(243 - 166 * hiSnow)},${Math.round(245 - 245 * hiSnow)},1)` : C.t1, track: -0.02 });
        x += ww;
      }
    } else txt(g, s, 60, y, { w: 650, size: 76, col: C.t1, track: -0.02 });
  });
  // гнёзда под строки исходов
  for (const y of [395, 555]) { g.fillStyle = 'rgba(255,255,255,.035)'; rr(g, 50, y, 1400, 132, 26); g.fill(); g.setLineDash([6, 10]); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; rr(g, 50, y, 1400, 132, 26); g.stroke(); g.setLineDash([]); }
  return c;
}
function rowCv(label, hot, market) {
  const w = 1400, h = 132, c = cv(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#22232A'); gr.addColorStop(1, '#191A1F');
  g.fillStyle = gr; rr(g, 0, 0, w, h, 26); g.fill();
  g.strokeStyle = hot ? 'rgba(255,110,40,.6)' : 'rgba(255,255,255,.14)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, 25); g.stroke();
  g.fillStyle = hot ? C.or : '#8E9099'; rr(g, 36, 30, 10, 72, 5); g.fill();
  txt(g, label, 82, 88, { w: 650, size: 62, col: C.t1, track: -0.02 });
  if (market > 0) { g.globalAlpha = market; txt(g, 'ОТДЕЛЬНЫЙ РЫНОК', w - 50, 84, { w: 500, size: 34, fam: F.mono, col: hot ? C.or : C.t2, align: 'right', track: 0.06 }); g.globalAlpha = 1; }
  return c;
}

function tileCv(label, hot) {
  const [c, g] = glassCv(760, 420, { hot, r: 44 });
  g.fillStyle = hot ? C.or : '#8E9099'; rr(g, 52, 70, 12, 120, 6); g.fill();
  txt(g, 'ОТДЕЛЬНЫЙ РЫНОК', 90, 104, { w: 500, size: 32, fam: F.mono, col: hot ? C.or : C.t2, track: 0.08 });
  txt(g, label, 86, 300, { w: 800, size: 170, col: C.t1, track: -0.03 });
  txt(g, 'исход', 700, 300, { w: 500, size: 40, fam: F.text, col: C.t3, align: 'right' });
  return c;
}

export async function build({ E, cue, mus, HIDE, SC, wt }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08090B'); scene.environment = env;
  const camera = new THREE.PerspectiveCamera(22, W / 1080, 0.3, 200);
  glowPlane(scene, renderer, { x: 0.6, y: 0.6, z: -9, w: 30, h: 16, opacity: 0.75 });
  siteLines(scene, { z: -10.5 });
  const gA = new THREE.Group(); gA.add(card(ghost('Скринер', [0.7, 0.45, 0.8, 0.3]), renderer, PX, { bright: 0.5 })); gA.position.set(-10.2, 1.8, -9); scene.add(gA);
  const gB = new THREE.Group(); gB.add(card(ghost('Аналитика', [0.55, 0.35, 0.62, 0.25]), renderer, PX, { bright: 0.5 })); gB.position.set(10.8, 1.0, -8.5); scene.add(gB);
  // линия пульса в глубине
  const pts = [], yL = -0.9, zL = -3.8;
  pts.push(new THREE.Vector3(-22, yL, zL), new THREE.Vector3(7.5 - 1.1, yL, zL));
  for (const [u, v] of ECG) pts.push(new THREE.Vector3(7.5 + u * 1.1, yL - v * 1.2, zL));
  pts.push(new THREE.Vector3(22, yL, zL));
  const pc = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) pc.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(pc, 900, 0.026, 8, false), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(2.4), toneMapped: false })));

  // цепочка «Событие → Исходы → Рынки»
  const chain = new THREE.Group(); scene.add(chain);
  const pl = (s) => card(plaqueCv(s, { w: 820, h: 220, size: 96 }), renderer, PX);
  const pEv = pl('Событие'), pOut = pl('Исходы'), pMk = pl('Рынки');
  const pMkHot = card(plaqueCv('Рынки', { w: 820, h: 220, size: 96, hot: true }), renderer, PX);
  const dx = 5.6;
  pEv.position.set(-dx, 0, 0); pOut.position.set(0, 0, 0); pMk.position.set(dx, 0, 0); pMkHot.position.set(dx, 0, 0.01);
  chain.add(pEv, pOut, pMk, pMkHot);
  const arrows = [];
  for (const x of [-dx / 2, dx / 2]) {
    const ac = cv(200, 120), ag = ac.getContext('2d'); txt(ag, '→', 100, 92, { w: 500, size: 96, fam: F.text, col: C.or, align: 'center' });
    const a = card(ac, renderer, PX, { bright: 1.6 }); a.position.set(x, 0.05, 0); chain.add(a); arrows.push(a);
  }
  // «Да» / «Нет» под «Исходы»
  const tagYes = card(chipCv('ДА', null, { hot: true, w: 360, h: 140 }), renderer, PX), tagNo = card(chipCv('НЕТ', null, { w: 360, h: 140 }), renderer, PX);
  tagYes.position.set(-1.05, -1.25, 0); tagNo.position.set(1.05, -1.25, 0); chain.add(tagYes, tagNo);

  // карточка события и две строки-исхода
  const cardC = cardCv(0, 0), cardM = card(cardC, renderer, PX);
  const body = new THREE.Mesh(new THREE.BoxGeometry(cardC.width / PX - 0.3, cardC.height / PX - 0.3, 0.12), new THREE.MeshPhysicalMaterial({ color: '#101115', roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.5 }));
  body.position.z = -0.08;
  const cardG = new THREE.Group(); cardG.add(body, cardM); scene.add(cardG);
  const rows = [['Да', true], ['Нет', false]].map(([l, hot]) => { const m = card(rowCv(l, hot, 0), renderer, PX); m.userData.l = l; m.userData.hot = hot; scene.add(m); return m; });
  const tiles = [card(tileCv('Да', true), renderer, PX), card(tileCv('Нет', false), renderer, PX)]; tiles.forEach((m) => scene.add(m));
  const CY = 0.25;                                      // центр карточки (низ выше зоны субтитров)
  const rowY = (i) => CY + (760 / 2 - (395 + 66 + i * 160)) / PX;

  glossFloor(scene, [], { y: -3.3, center: [0, -1], warm: [1.0, -3] });
  const sync = mirror(scene, [cardG, ...rows, ...tiles, chain, gA, gB], { y: -3.3, refl: 0.14 });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.8); top.position.set(-4, 10, 6); scene.add(top);
  const rim = new THREE.DirectionalLight(C.or, 5); rim.position.set(0, 3, -10); scene.add(rim);
  const flakes = snow(scene, renderer, { n: 650, box: [34, 14, 16], center: [0, 1.8, -2], size: 0.1 });

  const s = SC.event;
  const tEv = wt('event', 'событие'), tOutc = wt('event', 'исходами'), tYes = wt('event', 'да'), tNo = wt('event', 'нет');
  const tEx = wt('event', 'Например'), tQ0 = wt('event', 'Будет'), tQ1 = wt('event', 'января', 1, true);
  const tEach = wt('event', 'Каждый'), tMkt = wt('event', 'рынок'), tRem = wt('event', 'запомните'), tSnow = wt('event', 'снег');
  cue(tEv, 'card', 0.8); cue(tOutc, 'card', 0.7); cue(tYes, 'tick', 0.7); cue(tNo, 'tick', 0.6); cue(tEx, 'whoosh', 0.6);
  cue(tEach, 'slide', 0.8); cue(tMkt, 'pop', 0.7); cue(tSnow, 'chime', 0.8);
  for (let k = 0; k < 6; k++) cue(lerp(tQ0, tQ1, k / 6), 'type', 0.25);
  mus(tRem, 'soft');

  const nChars = TITLE.join('').length;
  let lastChars = -1, lastHi = -1, lastMk = -1;
  function frame(t) {
    // цепочка: сначала по центру крупно, с «Например» уезжает вверх и уменьшается
    const up = EZ.inOut(seg(t, tEx - 0.1, tEx + 0.7));
    chain.position.set(0, lerp(0.9, 3.55, up), lerp(0, -0.6, up)); chain.scale.setScalar(lerp(1, 0.5, up));
    alpha(pEv, ramp(t, tEv - 0.15, 0.35, EZ.out)); pEv.position.z = (1 - ramp(t, tEv - 0.15, 0.45, EZ.out)) * 3;
    alpha(arrows[0], ramp(t, tOutc - 0.35, 0.3)); alpha(pOut, ramp(t, tOutc - 0.15, 0.35, EZ.out)); pOut.position.z = (1 - ramp(t, tOutc - 0.15, 0.45, EZ.out)) * 3;
    const tagsA = 1 - up;
    alpha(tagYes, ramp(t, tYes - 0.1, 0.3, EZ.out) * tagsA); alpha(tagNo, ramp(t, tNo - 0.1, 0.3, EZ.out) * tagsA);
    alpha(arrows[1], ramp(t, tOutc + 0.2, 0.3) * 0.999); alpha(pMk, ramp(t, tOutc + 0.2, 0.4) * 0.45);
    alpha(pMkHot, ramp(t, tMkt - 0.2, 0.35));
    // карточка
    const ca = EZ.out(seg(t, tEx - 0.05, tEx + 0.7));
    cardG.position.set(0, CY - (1 - ca) * 0.6, -6 * (1 - ca)); alpha(cardG, ca);
    const chars = Math.round(nChars * seg(t, tQ0 - 0.05, tQ1 - 0.1)), hi = ramp(t, tSnow - 0.3, 0.4);
    if (chars !== lastChars || Math.abs(hi - lastHi) > 0.02) {
      const g = cardC.getContext('2d'); g.clearRect(0, 0, cardC.width, cardC.height); g.drawImage(cardCv(chars, hi), 0, 0); refresh(cardM); lastChars = chars; lastHi = hi;
    }
    // строки исходов: въезжают в гнёзда, на «Каждый исход» выходят вперёд и расходятся
    const sp = EZ.inOut(seg(t, tEach - 0.1, tEach + 0.9));
    const mk = ramp(t, tMkt - 0.2, 0.4);
    rows.forEach((m, i) => {
      const a = EZ.out(seg(t, tEx + 0.35 + i * 0.12, tEx + 0.9 + i * 0.12));
      m.position.set(lerp(0, i ? 2.4 : -2.4, sp), lerp(rowY(i), CY - 0.15, sp), 0.06 + a * 0.06 + sp * 2.8);
      m.scale.setScalar(lerp(1, 0.55, sp)); m.rotation.y = lerp(0, i ? -0.08 : 0.08, sp);
      const swap = EZ.inOut(seg(sp, 0.25, 0.75));
      alpha(m, a * (1 - swap));
      const tl = tiles[i]; tl.position.copy(m.position); tl.position.x = lerp(i ? 1.2 : -1.2, i ? 2.55 : -2.55, sp); tl.rotation.copy(m.rotation);
      tl.scale.setScalar(lerp(0.6, 1, swap)); alpha(tl, swap);
      if (i === 0 && Math.abs(mk - lastMk) > 0.02) {
        for (const r of rows) { const g = r.userData.cv.getContext('2d'); g.clearRect(0, 0, 1400, 132); g.drawImage(rowCv(r.userData.l, r.userData.hot, mk), 0, 0); refresh(r); }
        lastMk = mk;
      }
    });
    // на расхождении карточка отступает назад
    cardG.position.z -= sp * 1.6; cardG.position.y += sp * 0.2; if (sp > 0) alpha(cardG, ca * (1 - 0.6 * sp));
    // снег
    const sa = ramp(t, tRem - 0.2, 1.2); flakes.visible = sa > 0.01; flakes.material.opacity = sa * 0.9; flakes.userData.update(t);
    // камера: лёгкий дрейф
    const k = seg(t, s.start - 1, s.end + 1);
    camera.position.set(lerp(1.4, 0.4, k), lerp(1.2, 0.9, k), lerp(24.5, 22.8, k)); camera.lookAt(0.3, 0.3, 0);
    sync();
    const focus = camera.position.distanceTo(new THREE.Vector3(0, 0.3, lerp(up > 0.5 ? 0.6 : 0, 2.8, EZ.inOut(seg(t, tEach, tEach + 0.9)))));
    return { focus, aperture: 240, maxBlur: 13, bloom: [0.6, 0.55, 0.92], vig: 0.55, ca: 0.9, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) { section(ctx, '02 / Событие'); illus(ctx, ramp(t, tEx, 0.4)); }
  return { scene, camera, frame, overlay };
}

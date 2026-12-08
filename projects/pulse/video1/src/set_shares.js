// Сцена 3 · Доли и цена (предметный стол, стиль «tabletop»).
// A: чеканная монета $1 со 100 рисками (1 риска = 1¢). Оранжевый сектор «Да» = цена доли: пробегает 0→100¢, встаёт на 25¢ (≈ 25%).
// B: $10 → 40 жетонов-долей «ДА». «Сбылось» — жетоны переворачиваются на $1, счётчик доходит до $40. «Не сбылось» — $0, графит.
import { THREE, C, F, W, cv, tex, txt, section, illus, chipCv, card, refresh, alpha, seg, ramp, lerp, E as EZ } from './fx.js';
import { faceMaps, ridges, table, studio, contact, TAU } from '../styles/src/tabletop.js';

const RAD = 2.7, T = 0.26, BEV = 0.035, GAP = 0.16;
const BX = 13.5;                                // центр зоны жетонов по x

function faceMats(renderer, env, maps, color, envI, fit = null) {
  const [cc, bc, rc] = maps;
  const f = (t) => { if (fit) { t.repeat.set(fit, fit); t.offset.set(0.5, 0.5); } return t; };
  const map = f(tex(cc, renderer)), bump = f(tex(bc, renderer, false)), rm = f(tex(rc, renderer, false));
  const face = new THREE.MeshPhysicalMaterial({ color, map, bumpMap: bump, bumpScale: 4.5, roughness: 1, roughnessMap: rm, metalness: 1, envMap: env, envMapIntensity: envI, clearcoat: 0.25, clearcoatRoughness: 0.2 });
  const side = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 1, envMap: env, envMapIntensity: envI * 1.1 });
  return [face, side];
}
function sectorGeo(a0, a1) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, RAD, a0, a1, false); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 3, curveSegments: Math.max(8, Math.round(140 * (a1 - a0) / TAU)) });
  g.rotateX(-Math.PI / 2); g.translate(0, BEV, 0); return g;
}
// тонкая выноска от плашки к точке
function leader(scene, hot) {
  const mat = new THREE.MeshBasicMaterial({ color: hot ? new THREE.Color(C.or).multiplyScalar(2.2) : new THREE.Color(0.5, 0.5, 0.55), toneMapped: false, transparent: true, opacity: hot ? 1 : 0.6 });
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), mat), d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), mat);
  const g = new THREE.Group(); g.add(l, d); scene.add(g);
  g.userData.set = (a, b) => { const v = b.clone().sub(a); l.position.copy(a).addScaledVector(v, 0.5); l.scale.set(1, v.length(), 1); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); d.position.copy(b); };
  return g;
}

export async function build({ E, cue, mus, HIDE, SC, wt }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#060607');
  const camera = new THREE.PerspectiveCamera(28, W / 1080, 0.3, 200);
  table(scene, renderer, env);
  const st = studio(scene, renderer);
  st.key.shadow.camera.far = 60;
  // второй софтбокс над жетонами
  const key2 = new THREE.SpotLight('#fff4ea', 640, 40, 0.6, 1.0, 2); key2.position.set(BX - 11, 9, 5); key2.target.position.set(BX, 0, 0);
  key2.castShadow = true; key2.shadow.mapSize.set(2048, 2048); key2.shadow.radius = 8; key2.shadow.bias = -0.0004; scene.add(key2, key2.target);
  const rim2 = new THREE.SpotLight(new THREE.Color(C.or), 200, 30, 0.45, 0.8, 2); rim2.position.set(BX + 10, 1.6, -6); rim2.target.position.set(BX, 0, 0); scene.add(rim2, rim2.target);

  // A · монета-шкала
  const maps = faceMaps('$1', null, { ticks: 100, beads: false });
  const [fY, sY] = faceMats(renderer, env, maps, '#F24A06', 1.35, 1 / (2 * RAD));
  const [fN, sN] = faceMats(renderer, env, maps, '#34363C', 0.9, 1 / (2 * RAD));
  const coinG = new THREE.Group(); coinG.position.set(0, 0, 0.35); coinG.rotation.y = 0.08; scene.add(coinG);
  const yes = new THREE.Mesh(sectorGeo(0, 1), [fY, sY]), no = new THREE.Mesh(sectorGeo(0, 1), [fN, sN]);
  [yes, no].forEach((m) => { m.castShadow = m.receiveShadow = true; coinG.add(m); });
  const ao = contact(scene, renderer, 0.25, 0.5, 6.9);
  let lastF = -1;
  const A0 = Math.PI / 2;
  function setF(f) {
    f = Math.round(f * 400) / 400;
    if (f === lastF) return; lastF = f;
    const aY = A0 + TAU * f;
    yes.visible = f > 0.002; no.visible = f < 0.998;
    if (yes.visible) { yes.geometry.dispose(); yes.geometry = sectorGeo(A0, Math.min(aY, A0 + TAU - 1e-4)); const m = (A0 + aY) / 2, gp = no.visible ? GAP : 0; yes.position.set(Math.cos(m) * gp, 0, -Math.sin(m) * gp); }
    if (no.visible) { no.geometry.dispose(); no.geometry = sectorGeo(Math.max(aY, A0 + 1e-4), A0 + TAU); const m = (aY + A0 + TAU) / 2, gp = yes.visible ? GAP : 0; no.position.set(Math.cos(m) * gp, 0, -Math.sin(m) * gp); }
  }
  // плашки-счётчики
  const c1 = chipCv('ДА', '0¢', { hot: true }), c2 = chipCv('ШАНС', '≈ 0%');
  const ch1 = card(c1, renderer, 900 / 3.7), ch2 = card(c2, renderer, 900 / 3.7);
  scene.add(ch1, ch2);
  const ld1 = leader(scene, true), ld2 = leader(scene, false);
  let last1 = '', last2 = '';
  const draw = (m, c, label, val, hot) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(chipCv(label, val, { hot }), 0, 0); refresh(m); };

  // B · жетоны-доли
  const mDa = faceMaps('ДА', null, { beads: false }), m1 = faceMaps('$1', null, { beads: false }), m0 = faceMaps('$0', null, { beads: false });
  const rt = tex(ridges(), renderer, false); rt.wrapS = THREE.RepeatWrapping; rt.repeat.set(0.4, 1);
  const mk = (mp, color, envI) => faceMats(renderer, env, mp, color, envI)[0];
  const sideO = new THREE.MeshPhysicalMaterial({ color: '#F24A06', bumpMap: rt, bumpScale: 2, roughness: 0.3, metalness: 1, envMap: env, envMapIntensity: 1.3 });
  const sideG = new THREE.MeshPhysicalMaterial({ color: '#34363C', bumpMap: rt, bumpScale: 2, roughness: 0.3, metalness: 1, envMap: env, envMapIntensity: 0.9 });
  const daO = mk(mDa, '#F24A06', 1.35), oneO = mk(m1, '#F24A06', 1.5), daG = mk(mDa, '#34363C', 0.9), zeroG = mk(m0, '#34363C', 0.9);
  oneO.emissive = new THREE.Color(C.or); oneO.emissiveIntensity = 0.0;
  const tokGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.11, 72, 1);
  const toks = [];
  const COLS = 8, ROWS = 5, SP = 1.12;
  for (let i = 0; i < COLS * ROWS; i++) {
    const c = i % COLS, r = Math.floor(i / COLS);
    const m = new THREE.Mesh(tokGeo, [sideO, daO, oneO]); m.castShadow = m.receiveShadow = true;
    m.userData.home = new THREE.Vector3(BX + (c - (COLS - 1) / 2) * SP, 0.05, 0.3 + (r - (ROWS - 1) / 2) * SP);
    m.userData.k = c + r * 0.6;                    // порядок волны: слева направо
    scene.add(m); toks.push(m);
  }
  contact(scene, renderer, BX + 0.2, 0.5, 11.5).material.opacity = 0.55;
  const c3 = chipCv('$10', '40 долей'), ch3 = card(c3, renderer, 900 / 3.8); scene.add(ch3);
  const c4 = chipCv('СБЫЛОСЬ', '$0', { hot: true }), ch4 = card(c4, renderer, 900 / 3.8); scene.add(ch4);
  let last4 = '';

  // тайминг
  const s = SC.shares;
  const tIn = s.start - 0.3, tDoli = wt('shares', 'доли', 1), tPrice = wt('shares', 'Цена'), tDoll = wt('shares', 'доллара', 1, true);
  const tCent = wt('shares', 'центах'), tProb = wt('shares', 'оценку'), tYes = wt('shares', 'Доля'), t25 = wt('shares', 'двадцать');
  const tQuart = wt('shares', 'четверть'), tRead = wt('shares', 'Вот'), tTen = wt('shares', 'десять'), t40 = wt('shares', 'сорок', 1);
  const tIf = wt('shares', 'сбылось'), tEach = wt('shares', 'каждая'), t40b = wt('shares', 'сорок', 2, true), tNo = wt('shares', 'нет'), tZero = wt('shares', 'обнуляются');
  const flipYes = [tEach - 0.1, t40b - 0.25], flipBack = [tNo - 0.35, tNo + 0.15], flipZero = [tZero - 0.3, tZero + 0.45];
  cue(tIn + 0.35, 'coin', 0.9); cue(tPrice, 'riser', 0.5); cue(t25 + 0.3, 'tick', 0.8); cue(tQuart, 'pop', 0.7); cue(tRead, 'chime', 0.6);
  cue(tTen - 0.4, 'whoosh', 0.6);
  for (let k = 0; k < 8; k++) cue(t40 - 0.6 + k * 0.12, 'coin', 0.35);
  for (let k = 0; k < 8; k++) cue(lerp(flipYes[0], flipYes[1], k / 8), 'flip', 0.3);
  cue(t40b, 'pop', 0.9);
  for (let k = 0; k < 6; k++) cue(lerp(flipZero[0], flipZero[1], k / 6), 'flip', 0.25);
  cue(tZero + 0.3, 'low', 0.8);
  mus(tIf, 'lift'); mus(tNo, 'dark'); mus(s.end, 'beat');

  // цена доли во времени: 0 → 100¢ → 50¢ → 25¢
  const fAt = (t) => {
    if (t < tPrice) return 0;
    if (t < tDoll + 0.3) return EZ.inOut(seg(t, tPrice + 0.2, tDoll + 0.3));
    if (t < tYes) return lerp(1, 0.5, EZ.inOut(seg(t, tCent - 0.2, tProb)));
    return lerp(0.5, 0.25, EZ.inOut(seg(t, t25 - 0.4, t25 + 0.5)));
  };

  function frame(t) {
    // монета падает на стол
    const d = seg(t, tIn, tIn + 0.55), bounce = d < 1 ? (1 - EZ.out(d)) * 3.2 : 0;
    coinG.position.y = bounce + Math.max(0, Math.sin(seg(t, tIn + 0.55, tIn + 0.8) * Math.PI)) * 0.08;
    setF(fAt(t));
    const f = lastF, cents = Math.round(f * 100);
    const v1 = `${cents}¢`, v2 = `≈ ${cents}%`;
    const hot2 = t > tQuart - 0.2;
    if (v1 !== last1) { draw(ch1, c1, 'ДА', v1, true); last1 = v1; }
    if (v2 + hot2 !== last2) { draw(ch2, c2, 'ШАНС', v2, hot2); last2 = v2 + hot2; }
    // плашки над монетой (лицом к камере)
    const pulse = 1 + 0.05 * Math.sin(seg(t, tRead, tRead + 0.6) * Math.PI);
    const a1 = ramp(t, tPrice - 0.1, 0.35, EZ.out), a2 = ramp(t, tProb - 0.2, 0.35, EZ.out);
    const mid = A0 + TAU * Math.max(0.02, f) / 2 + coinG.rotation.y;
    const pY = new THREE.Vector3(Math.cos(mid) * RAD * 0.7, T + 0.05, 0.35 - Math.sin(mid) * RAD * 0.7);
    const midN = A0 + TAU * (f + (1 - f) / 2) + coinG.rotation.y;
    const pN = new THREE.Vector3(Math.cos(midN) * RAD * 0.7, T + 0.05, 0.35 - Math.sin(midN) * RAD * 0.7);
    ch1.position.set(-3.4, 1.75, -1.4); ch2.position.set(3.4, 1.75, -1.4);
    [ch1, ch2].forEach((m) => { m.quaternion.copy(camera.quaternion); m.scale.setScalar(pulse); });
    alpha(ch1, a1); alpha(ch2, a2);
    ld1.userData.set(new THREE.Vector3(-3.4, 1.15, -1.4), pY); alpha(ld1, a1 * (f > 0.01 ? 1 : 0));
    ld2.userData.set(new THREE.Vector3(3.4, 1.15, -1.4), pN); alpha(ld2, a2 * (f < 0.99 ? 1 : 0));

    // B · жетоны
    let flipped = 0;
    toks.forEach((m, i) => {
      const h = m.userData.home, k = m.userData.k / (COLS - 1 + 2.4);
      const td = t40 - 0.7 + k * 0.9;
      const dd = seg(t, td, td + 0.4);
      m.visible = dd > 0;
      m.position.set(h.x, h.y + (1 - EZ.out(dd)) * 2.6, h.z);
      // перевороты: «сбылось» → $1 (оранжевый); «нет» → обратно «ДА»; «обнуляются» → $0 (графит)
      const fy = seg(t, lerp(flipYes[0], flipYes[1], k), lerp(flipYes[0], flipYes[1], k) + 0.35);
      const fb = seg(t, flipBack[0] + k * 0.25, flipBack[0] + k * 0.25 + 0.25);
      const fz = seg(t, lerp(flipZero[0], flipZero[1], k), lerp(flipZero[0], flipZero[1], k) + 0.35);
      let ang = EZ.inOut(fy) * Math.PI - EZ.inOut(fb) * Math.PI + EZ.inOut(fz) * Math.PI;
      const lift = Math.sin(fy * Math.PI) + Math.sin(fb * Math.PI) + Math.sin(fz * Math.PI);
      m.position.y += lift * 0.55;
      m.rotation.set(ang, Math.PI / 2, 0);   // поворот вокруг оси жетона: надписи читаются зрителем
      const grey = fz > 0.5;
      m.material = grey ? [sideG, daG, zeroG] : [sideO, daO, oneO];
      if (fy > 0.5 && fb < 0.5) flipped++;
    });
    oneO.emissiveIntensity = 0.35 * ramp(t, flipYes[1] - 0.3, 0.4) * (1 - ramp(t, flipBack[0], 0.3));
    // плашки зоны B
    const a3 = ramp(t, tTen - 0.1, 0.35, EZ.out) * (1 - ramp(t, tIf - 0.4, 0.3));
    ch3.position.set(BX, 2.0, -2.6); ch3.quaternion.copy(camera.quaternion); alpha(ch3, a3);
    const neg = t > tNo - 0.3;
    const v4 = neg ? (t > tZero ? '$0' : '') : `$${flipped}`;
    if (v4 + neg !== last4) { const g = c4.getContext('2d'); g.clearRect(0, 0, 900, 190); g.drawImage(chipCv(neg ? 'НЕ СБЫЛОСЬ' : 'СБЫЛОСЬ', v4, { hot: !neg }), 0, 0); refresh(ch4); last4 = v4 + neg; }
    const a4 = ramp(t, tIf - 0.3, 0.35, EZ.out);
    ch4.position.set(BX, 2.0, -2.6); ch4.quaternion.copy(camera.quaternion); alpha(ch4, a4);
    ch4.scale.setScalar(1 + 0.06 * Math.sin(seg(t, t40b - 0.1, t40b + 0.4) * Math.PI));

    // камера: монета → жетоны
    const pan = EZ.inOut(seg(t, tTen - 0.9, tTen + 0.6));
    const k = seg(t, s.start, s.end);
    const cx = lerp(-0.3, BX - 0.2, pan), drift = Math.sin(k * 3) * 0.15;
    camera.position.set(cx + drift, lerp(13.4, 11.6, pan), lerp(13.8, 12.6, pan) - k * 0.6);
    camera.lookAt(lerp(0.1, BX, pan), 0.5, lerp(1.0, 0.6, pan));
    const fp = pan > 0.5 ? new THREE.Vector3(BX, 0.2, 0.4) : new THREE.Vector3(0, 0.3, 0.3);
    return { focus: camera.position.distanceTo(fp), aperture: 420, maxBlur: 14, bloom: [0.45, 0.5, 0.95], vig: 0.62, ca: 0.8, exposure: 1.0, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) { section(ctx, '03 / Доли и цена'); illus(ctx, 1); }
  return { scene, camera, frame, overlay };
}

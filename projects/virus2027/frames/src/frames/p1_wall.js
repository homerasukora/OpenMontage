// p1_wall — THE WALL, vertical 9:16 for TikTok. Same evidence wall as v1_wall (approved), recomposed top-to-bottom:
// the ringed hero index card big in the upper-middle, threads converging from cards above and below, narrow warm key,
// the rest in shadow and DOF, edge cards cropped by the frame, Vira sticker on the pyramid photo, orange glints in the beam.
import { THREE } from '../world.js';
import * as T from '../tex.js';
import { rng, lerp, finish } from '../brand.js';
import * as K from './v1_wall_cards.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const DEBUG = true;

export default async function ({ out, gl, Wd }) {
  const items = [];
  const IMGS = ['pyr', 'crowd', 'tower', 'hatch', 'star'];
  const add = (id, cv, o, solid = true) => { const c = Wd.card(cv, o); c.id = id; c.solid = solid && !IMGS.includes(id); items.push(c); return c; };
  const get = (id) => items.find((c) => c.id === id);

  // ── vertical layout: hero at (0, 0.75); a band of sheets above it (cropped by the top edge), a stack below ──
  add('f3', K.filler(103, 480, 600, 1), { x: -4.3, y: 4.9, rot: -0.06, curl: 0.05, seed: 23 }, false);
  add('star', K.starChart(), { x: -2.2, y: 3.95, rot: -0.07, curl: 0.04, seed: 6 });
  add('f2', K.filler(102, 600, 420, 2), { x: 0.2, y: 4.45, rot: -0.03, curl: 0.05, seed: 22 }, false);
  add('tower', K.photo('tower', 360, 440, 7), { x: 2.1, y: 4.05, rot: 0.06, curl: 0.04, seed: 11 });
  add('memoB', K.memoConfirmed(), { x: 4.25, y: 3.1, rot: 0.04, curl: 0.05, seed: 9 });
  add('cal', K.calendarSheet(), { x: -4.05, y: 0.9, rot: 0.04, curl: 0.06, seed: 3 });
  add('print', K.printout(), { x: 4.3, y: -0.9, rot: -0.035, curl: 0.05, seed: 8 });
  add('pyr', K.photo('pyramid', 420, 340, 5, { vira: true }), { x: -1.35, y: -1.95, rot: 0.06, curl: 0.04, seed: 5 });
  add('crowd', K.photo('crowd', 440, 340, 6, { imprint: "'26 12 31" }), { x: 1.55, y: -2.1, rot: -0.05, curl: 0.04, seed: 10 });
  add('stWhen', K.sticky('when', 3), { x: -3.1, y: -3.6, rot: -0.1, curl: 0.1, seed: 7 });
  add('hatch', K.photo('hatch', 380, 380, 8), { x: 0.15, y: -4.35, rot: 0.03, curl: 0.04, seed: 14 });
  add('st00', K.sticky('00', 7), { x: 2.75, y: -3.95, rot: 0.08, curl: 0.1, seed: 15 });
  add('memoA', K.memoClassified(), { x: -2.6, y: -5.6, rot: -0.05, curl: 0.05, seed: 4 });
  add('shaft', K.shaftSection(), { x: 3.4, y: -5.6, rot: 0.03, curl: 0.05, seed: 13 });
  add('f1', K.filler(101, 520, 680, 0), { x: -4.6, y: -2.0, rot: 0.05, curl: 0.05, seed: 21 }, false);
  add('f4', K.filler(104, 520, 600, 0), { x: 0.4, y: -7.0, rot: 0.04, curl: 0.05, seed: 24 }, false);
  add('f5', K.filler(105, 500, 560, 2), { x: 3.8, y: -8.0, rot: -0.03, curl: 0.05, seed: 25 }, false);
  const hero = add('hero', K.heroCard(), { x: 0, y: 0.75, rot: -0.018, curl: 0.055, seed: 2, shadow: 0.85 });
  hero.mesh.castShadow = true;

  Wd.overlay(get('memoA'), T.stamp('CLASSIFIED', { col: '#b8361a', size: 58, h: 104 }), { x: 330, y: 250, rot: -0.16 });
  Wd.overlay(get('memoB'), T.stamp('CONFIRMED', { col: '#2e2a26', size: 50, h: 92, padX: 30 }), { x: 262, y: 560, rot: -0.07 });

  // ── pins + thread routing (threads never cross text zones of content sheets) ──
  const used = {}, pinMeshes = [];
  const pinAt = (c, px, py, seed) => {
    // one pin per spot: reuse a pin already within ~30 px on the same sheet
    const near = Object.keys(used).find((q) => { const [id, x, y] = q.split(':'); return id === c.id && Math.hypot(x - px, y - py) < 30; });
    const k = near || `${c.id}:${px | 0}:${py | 0}`;
    if (!used[k]) { const p = c.at(px, py, 0.012); used[k] = p; const m = Wd.pin(p, { seed }); m.scale.setScalar(0.7); pinMeshes.push(m); }
    return used[k];
  };
  const ZONES = { cal: [[40, 50, 540, 140], [60, 520, 520, 740]] };   // calendar: header + "2027"; the inked wheel may carry string
  const inZone = (c, p) => {
    const q = c.grp.worldToLocal(p.clone());
    if (ZONES[c.id]) { const x = q.x * 200 + c.w * 100, y = c.h * 100 - q.y * 200; return ZONES[c.id].some(([a, b, cc, d]) => x > a && x < cc && y > b && y < d); }
    return Math.abs(q.x) < c.w / 2 - 0.07 && q.y > -c.h / 2 + 0.07 && q.y < c.h / 2 - 0.2;
  };
  const anchors = (c) => {
    const W = c.w * 200, H = c.h * 200, top = [[24, 22], [W / 2, 20], [W - 24, 22]];
    const corners = [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]];
    switch (c.id) {
      case 'hero': return [...corners, [W / 2, 20]];  // TL, TR, BL, BR, TC
      case 'cal': return [...top, [W - 20, H * 0.47]];
      case 'memoA': return [...top, [W - 22, 300]];
      case 'print': return [...top, [20, 96]];
      case 'memoB': return [[22, H - 22], [W / 2, H - 22], [W - 22, H - 22]];
      case 'shaft': return [...top, [20, H * 0.5], [20, H * 0.3], [20, 20]];
      case 'stWhen': case 'stB4': case 'st00': return [...top, [22, H - 22], [W - 22, H - 22]];
      case 'star': return corners.slice(0, 2).concat([[W / 2, 20]]);
      case 'pyr': case 'crowd': case 'tower': case 'hatch': return [...corners, [W / 2, 14]];
    }
    return c.solid ? top : [...top, ...corners, [22, H / 2], [W - 22, H / 2]];
  };
  const sagPts = (p1, p2, sag, n = 60) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n; o.push(V(lerp(p1.x, p2.x, u), lerp(p1.y, p2.y, u) - sag * 4 * u * (1 - u), 0)); } return o; };
  const threads = [], log = [];
  // an end is a sheet id (pins on its margins) or a bare world point (a pin straight into the felt)
  const HP = { TL: 0, TR: 1, BL: 2, BR: 3, TC: 4 };
  const ends = (e, only) => (typeof e === 'string' ? anchors(get(e)).filter((_, i) => !only || only.some((k) => HP[k] === i)).map(([x, y]) => ({ c: get(e), x, y, p: get(e).at(x, y, 0.012) })) : [{ c: null, p: V(e[0], e[1], 0.012) }]);
  function link(a, b, sagK = 0.06, only = null) {
    let best = null;
    for (const A of ends(a)) for (const B of ends(b, only)) {
      const L = A.p.distanceTo(B.p), sag = 0.03 + sagK * L;
      let ok = true;
      for (const p of sagPts(A.p, B.p, sag)) {
        for (const c of items) {
          if (!c.solid) continue;
          if ((c === A.c && p.distanceTo(A.p) < 0.16) || (c === B.c && p.distanceTo(B.p) < 0.16)) continue;
          if (inZone(c, p)) { ok = false; break; }
        }
        if (!ok) break;
      }
      if (ok && (!best || L < best.L)) best = { L, A, B, sag };
    }
    if (!best) { log.push(`no route ${a}-${b}`); return; }
    const pinEnd = (E, seed) => (E.c ? pinAt(E.c, E.x, E.y, seed) : (() => { const k = `felt:${E.p.x}:${E.p.y}`; if (!used[k]) { used[k] = E.p; const m = Wd.pin(E.p, { seed }); m.scale.setScalar(0.7); pinMeshes.push(m); } return used[k]; })());
    const p1 = pinEnd(best.A, String(a).length * 7 + 3), p2 = pinEnd(best.B, String(b).length * 5 + 11);
    threads.push(Wd.thread(p1.clone().setZ(p1.z + 0.09), p2.clone().setZ(p2.z + 0.09), { sag: best.sag, r: 0.0105 }));
  }
  const HW = hero.w * 200, HH = hero.h * 200;
  [[22, 22], [HW - 22, 22], [22, HH - 22], [HW - 22, HH - 22]].forEach(([x, y], i) => pinAt(hero, x, y, 90 + i));
  // vertical fan: sources above feed the top pins, sources below feed the bottom pins
  const RAYS = [
    ['star', ['TL']], ['cal', ['TL']], [[-1.6, 6.4], ['TL']], [[-3.4, 2.7], ['TL']],
    ['f2', ['TC']], [[0.5, 6.6], ['TC']], [[-0.7, 6.8], ['TC']],
    ['tower', ['TR']], ['memoB', ['TR']], [[1.4, 6.6], ['TR']],
    ['pyr', ['BL']], ['stWhen', ['BL']], ['memoA', ['BL']], [[-3.2, -1.2], ['BL']],
    ['crowd', ['BR']], ['hatch', ['BR']], ['print', ['BR']], ['st00', ['BR']],
  ];
  for (const [src, pinSet] of RAYS) link(src, 'hero', typeof src === 'string' ? 0.06 : 0.045, pinSet);
  link('memoA', 'pyr'); link('hatch', 'pyr');
  for (const c of items) if (!Object.keys(used).some((k) => k.startsWith(c.id + ':'))) pinAt(c, (c.w * 200) / 2, 20, c.id.length * 13);
  if (log.length) console.warn('[p1_wall] ' + log.join('; '));

  const pm = pinMeshes[0].material;
  pm.color.set('#ff4d00'); pm.emissive.set('#5a1800'); pm.emissiveIntensity = 0.35; pm.envMapIntensity = 0.18; pm.clearcoatRoughness = 0.18;
  const tm = window.THREAD_MAT;
  tm.color.set('#ff4a12'); tm.emissive.set('#b33000'); tm.emissiveIntensity = 0.5;

  const board = Wd.A.children.find((m) => m.isMesh && m.geometry.parameters && m.geometry.parameters.width === 72);
  board.material.color.set('#bcc8e4');
  // ── light: one narrow warm key from high above-left, falling straight down the frame onto the hero ──
  const HC = hero.at(HW / 2, HH / 2, 0);
  Wd.hemi.intensity = 0.08; Wd.hemi.color.set('#9ea6b3'); Wd.hemi.groundColor.set('#050506');
  Wd.key.color.set('#fff5ea');
  const KP = V(HC.x - 1.3, HC.y + 5.6, 9.6);
  Wd.key.position.copy(KP);
  Wd.key.target.position.copy(HC).add(V(0.05, -0.1, 0)); Wd.key.target.updateMatrixWorld();
  Wd.key.angle = 0.27; Wd.key.penumbra = 0.45; Wd.key.intensity = 3.1;
  Wd.key.shadow.radius = 4;
  const spill = new THREE.SpotLight('#b4bccb', 0.24, 0, 0.8, 1.0, 0);
  spill.position.set(HC.x - 1.0, HC.y + 2, 16); spill.target.position.copy(HC).add(V(0, -2.0, 0));
  Wd.A.add(spill, spill.target);
  // a dim second pool on the two photos below (Vira sticker easter egg + crowd) so the lower half reads
  const pool2 = new THREE.SpotLight('#fff1e2', 0.45, 0, 0.26, 1.0, 0);
  const PT = V(0.1, -2.1, 0);
  pool2.position.set(PT.x - 1.2, PT.y + 3.4, 9.5); pool2.target.position.copy(PT); Wd.A.add(pool2, pool2.target);
  Wd.updateShadows(items);

  {
    const dir = Wd.key.target.position.clone().sub(KP), len = dir.length() * 1.02; dir.normalize();
    const geo = new THREE.ConeGeometry(Math.tan(Wd.key.angle * 0.92) * len, len, 96, 1, true); geo.translate(0, -len / 2, 0);
    const beam = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { lp: { value: KP }, len: { value: len }, k: { value: 0.075 }, col: { value: new THREE.Color('#dfe3ec') } },
      vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 lp, col; uniform float len, k; varying vec3 vW; varying vec3 vN;
        void main(){ float d = distance(vW, lp) / len; float f = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
          float a = k * pow(f, 2.0) * smoothstep(0.05, 0.35, d) * (1.0 - smoothstep(0.7, 1.0, d));
          gl_FragColor = vec4(col * a, a); }`,
    }));
    beam.position.copy(KP); beam.quaternion.setFromUnitVectors(V(0, -1, 0), dir); beam.renderOrder = 20;
    Wd.A.add(beam);
  }
  const r = rng(7);
  for (const p of Object.values(used)) Wd.halo(p.clone().add(V(-0.02, 0.03, 0.12)), 0.1 + r() * 0.05, '#ff6a26', { a: 0.3, parent: Wd.A });
  // dust in the beam, with a few faint orange glints (Signal touch)
  for (let i = 0; i < 190; i++) {
    const u = 0.3 + r() * 0.65, p = KP.clone().lerp(HC, u), rad = Math.tan(Wd.key.angle * 0.8) * KP.distanceTo(HC) * u;
    const a = r() * 6.283, d = Math.sqrt(r()) * rad;
    p.x += Math.cos(a) * d; p.y += Math.sin(a) * d * 0.8; p.z = Math.max(0.5, p.z + (r() - 0.5) * d);
    const glint = i % 7 === 0;
    Wd.halo(p, glint ? 0.03 + r() * 0.03 : 0.014 + Math.pow(r(), 4) * 0.05, glint ? '#ff6a26' : '#ffe6cc', { a: glint ? 0.35 + r() * 0.3 : 0.25 + r() * 0.5, parent: Wd.A });
  }

  // ── camera: tall frame, slightly from below-left; hero in the upper-middle ──
  const target = V(0.3, -1.55, 0);
  Wd.lookFrom(target, [-1.4, -1.6, 16.0], 38, 0.0);
  Wd.camera.updateMatrixWorld();
  if (DEBUG) {
    const proj = (v) => { const q = v.clone().project(Wd.camera); return [Math.round((q.x + 1) * 540), Math.round((1 - q.y) * 960)]; };
    console.warn(items.map((c) => `${c.id}:${proj(c.grp.position)}`).join(' | '));
    console.warn('hero corners', proj(hero.at(0, 0)), proj(hero.at(HW, HH)));
  }
  Wd.render({ focus: Wd.depthOf(HC), aperture: 1100, maxBlur: 16, tint: 0, vig: 0.62, ca: 0.8, exposure: 1.0, bloom: [0.55, 0.45, 1.15] });
  finish(out, gl, { caption: 'EVERY THREAD LEADS TO ONE DATE', active: 5 });
}

// Объекты, нарисованные кодом в стиле ролика: графитовые тела, оранжевые акценты, белые полосы.
// cathedral() — силуэт собора Василия Блаженного (Москва): центральный шатёр и восемь главок-«луковиц».
// person() — фигурка-манекен с плакатом «!» (блок рисков).
import { THREE, RoundedBoxGeometry, C, F, cv, tex, txt, rr } from './fx.js';

const graphite = () => new THREE.MeshPhysicalMaterial({ color: '#1C1D22', roughness: 0.42, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.55 });

// полосатая «луковица»: спираль оранжевый/белый (как узор куполов, но в цветах бренда)
let STRIPES = null;
function stripeTex(renderer, kind) {
  STRIPES = STRIPES || {};
  if (STRIPES[kind]) return STRIPES[kind];
  const c = cv(512, 512), g = c.getContext('2d');
  g.fillStyle = C.or; g.fillRect(0, 0, 512, 512);
  g.fillStyle = kind === 'w' ? '#F2F3F5' : kind === 'd' ? '#2A2B31' : '#FF9A5C';
  if (kind === 'chk') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64); }
  else for (let k = -8; k < 16; k++) { g.beginPath(); g.moveTo(k * 64, 512); g.lineTo(k * 64 + 32, 512); g.lineTo(k * 64 + 32 + 256, 0); g.lineTo(k * 64 + 256, 0); g.fill(); }
  const t = tex(c, renderer); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1);
  return (STRIPES[kind] = t);
}
const ONION = [[0.0, 0], [0.34, 0], [0.44, 0.12], [0.5, 0.3], [0.46, 0.5], [0.33, 0.7], [0.17, 0.88], [0.06, 1.02], [0.035, 1.18], [0.0, 1.2]].map(([r, y]) => new THREE.Vector2(r, y));
function onion(renderer, kind, s) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(ONION, 40), new THREE.MeshLambertMaterial({ map: stripeTex(renderer, kind), emissive: '#ffffff', emissiveMap: stripeTex(renderer, kind), emissiveIntensity: 0.55 }));
  m.scale.setScalar(s); m.castShadow = true; return m;
}
// окна-бойницы: тонкие светящиеся полоски на гранях барабана
function windows(r, h, n, y0) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(1.6), toneMapped: false });
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) / n * Math.PI * 2, w = new THREE.Mesh(new THREE.BoxGeometry(r * 0.32, h, 0.02), mat);
    w.position.set(Math.sin(a) * r * 1.005, y0, Math.cos(a) * r * 1.005); w.rotation.y = a; g.add(w);
  }
  return g;
}
// башня: барабан + пояс + луковица; возвращает группу, «растущую» от основания
function tower(renderer, { r, h, dome, kind, sides = 8 }) {
  const g = new THREE.Group(), mat = graphite();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, sides), mat); drum.position.y = h / 2; drum.castShadow = drum.receiveShadow = true;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, h * 0.06, sides), new THREE.MeshLambertMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: 0.35 }));
  belt.position.y = h * 0.72;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.7, h * 0.2, 16), mat); neck.position.y = h + h * 0.1;
  const o = onion(renderer, kind, dome); o.position.y = h + h * 0.18;
  g.add(drum, belt, neck, o, windows(r, h * 0.26, sides / 2, h * 0.45));
  return g;
}

export function cathedral(renderer) {
  const root = new THREE.Group(), parts = [];
  const base = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.7, 2.6, 3, 0.06), graphite()); base.position.y = 0.35; base.castShadow = base.receiveShadow = true;
  const baseBelt = new THREE.Mesh(new THREE.BoxGeometry(4.66, 0.07, 2.66), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(1.3), toneMapped: false })); baseBelt.position.y = 0.62;
  const bg = new THREE.Group(); bg.add(base, baseBelt); root.add(bg); parts.push({ o: bg, d: 0 });
  // центральный шатёр
  const mid = new THREE.Group(); mid.position.y = 0.7;
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 1.5, 8), graphite()); oct.position.y = 0.75; oct.castShadow = true;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 8), new THREE.MeshLambertMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: 0.35 })); ring.position.y = 1.52;
  const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.66, 2.1, 8), new THREE.MeshLambertMaterial({ map: stripeTex(renderer, 'chk'), emissive: '#ffffff', emissiveMap: stripeTex(renderer, 'chk'), emissiveIntensity: 0.5 }));
  tent.position.y = 1.58 + 1.05; tent.castShadow = true;
  const top = onion(renderer, 'w', 0.32); top.position.y = 3.62;
  mid.add(oct, ring, tent, top, windows(0.62, 0.5, 4, 0.7)); root.add(mid); parts.push({ o: mid, d: 0.25 });
  // восемь главок вокруг шатра: четыре большие по осям и четыре малые по диагоналям
  const spec = [
    [0, 0.9, 0.42, 1.25, 0.62, 'w'], [-1.55, 0, 0.42, 1.2, 0.62, 'p'], [1.55, 0, 0.42, 1.2, 0.62, 'w'], [0, -0.9, 0.4, 1.15, 0.58, 'p'],
    [-1.0, 0.75, 0.3, 0.95, 0.46, 'chk'], [1.0, 0.75, 0.3, 0.95, 0.46, 'p'], [-1.0, -0.75, 0.3, 0.9, 0.44, 'w'], [1.0, -0.75, 0.3, 0.9, 0.44, 'chk'],
  ];
  spec.forEach(([x, z, r, h, dome, kind], i) => {
    const tw = tower(renderer, { r, h, dome, kind }); tw.position.set(x, 0.7, z); root.add(tw); parts.push({ o: tw, d: 0.35 + i * 0.07 });
  });
  // снег на крыше основания
  const cap = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.08, 2.5, 2, 0.03), new THREE.MeshLambertMaterial({ color: '#F4F6FA', emissive: '#F4F6FA', emissiveIntensity: 0.35 }));
  cap.position.y = 0.74; root.add(cap);
  root.userData.parts = parts; root.userData.cap = cap;
  return root;
}

// ── фигурка с плакатом «!» ──
function signCv() {
  const c = cv(512, 512), g = c.getContext('2d');
  g.fillStyle = C.or; rr(g, 0, 0, 512, 512, 60); g.fill();
  txt(g, '!', 256, 420, { w: 900, size: 420, col: C.ink, align: 'center' });
  return c;
}
export function person(renderer) {
  const root = new THREE.Group(), mat = graphite(); mat.color.set('#34353C');
  const cap = (r, l) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 20), mat); m.castShadow = true; return m; };
  const legL = cap(0.17, 1.1), legR = cap(0.17, 1.1); legL.position.set(-0.22, 0.72, 0); legR.position.set(0.22, 0.72, 0);
  const body = cap(0.42, 0.95); body.position.y = 2.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 40, 24), mat); head.position.y = 3.25; head.castShadow = true;
  // плакат на древке, обе руки держат древко
  const sign = new THREE.Group();
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.7, 0.1, 4, 0.12), mat);
  const fc = signCv(), face = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.62), new THREE.MeshBasicMaterial({ map: tex(fc, renderer), toneMapped: false }));
  face.material.color = new THREE.Color(1.25, 1.25, 1.25); face.position.z = 0.056;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 12), mat); pole.position.y = -1.6;
  board.castShadow = true; sign.add(board, face, pole);
  sign.position.set(1.25, 4.0, 0.35);
  const armL = cap(0.12, 0.95), armR = cap(0.12, 0.95);
  root.add(legL, legR, body, head, sign, armL, armR);
  // руки от плеч к древку
  const place = (arm, from, to) => {
    const d = to.clone().sub(from); arm.position.copy(from).addScaledVector(d, 0.5);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    arm.scale.y = d.length() / 1.19;
  };
  root.userData.update = (lift, wob) => {
    sign.position.y = 2.6 + 1.4 * lift; sign.rotation.z = wob * 0.08; sign.position.x = 1.25 + wob * 0.04;
    const grip = new THREE.Vector3(sign.position.x, sign.position.y - 1.25, 0.35);
    place(armR, new THREE.Vector3(0.42, 2.55, 0), grip); place(armL, new THREE.Vector3(-0.46, 2.5, 0), new THREE.Vector3(-0.62 - wob * 0.03, 1.45, 0.12));
    head.rotation.z = -wob * 0.05;
  };
  root.userData.update(1, 0);
  return root;
}

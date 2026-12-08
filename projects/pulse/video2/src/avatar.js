// Аватар-ведущий: серый манекен по пояс (торс, шея, голова, руки на шарнирах), стоит за столом.
// Руки — двухзвенная IK: кисть тянется к цели (лист на столе), локоть уходит вниз-назад. Голова смотрит на цель,
// на ударные слова — лёгкие кивки, торс «дышит». Всё — функция времени, без случайности.
import { THREE, RoundedBoxGeometry } from './fx.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, u) => a + (b - a) * u;
const UP = V(0, 1, 0);

export function avatar() {
  const root = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ color: '#8D9097', roughness: 0.48, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.35 });
  const joint = new THREE.MeshPhysicalMaterial({ color: '#6C6F77', roughness: 0.4, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.35 });
  const M = (geo, mat = skin) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };

  // торс — тело вращения (талия уже, грудь шире), сплющен спереди-назад
  const prof = [[0, -0.2], [1.12, -0.2], [1.08, 0.5], [1.2, 1.5], [1.48, 2.5], [1.6, 3.1], [1.45, 3.65], [0.75, 4.0], [0.42, 4.08], [0, 4.1]].map(([r, y]) => new THREE.Vector2(r, y));
  const chest = new THREE.Group(); root.add(chest);
  const torso = M(new THREE.LatheGeometry(prof, 48)); torso.scale.z = 0.62; chest.add(torso);
  const neck = M(new THREE.CylinderGeometry(0.4, 0.46, 0.8, 32)); neck.position.y = 4.3; chest.add(neck);
  const head = new THREE.Group(); head.position.y = 4.62; chest.add(head);
  const skull = M(new THREE.SphereGeometry(1, 48, 32)); skull.scale.set(0.86, 1.1, 0.95); skull.position.y = 1.05; head.add(skull);
  const jaw = M(new THREE.SphereGeometry(0.72, 40, 24)); jaw.scale.set(0.95, 0.7, 0.95); jaw.position.set(0, 0.42, 0.12); head.add(jaw);
  // «ухо»-шарнир: намёк на гарнитуру ведущего
  [-1, 1].forEach((s) => { const e = M(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 24), joint); e.rotation.z = Math.PI / 2; e.position.set(s * 0.86, 1.05, 0); head.add(e); });

  // руки
  const L1 = 2.35, L2 = 2.2, R1 = 0.32, R2 = 0.27;
  const arm = (side) => {
    const sh = V(side * 1.62, 3.5, 0);
    const sJ = M(new THREE.SphereGeometry(0.46, 32, 20), joint);
    const up = M(new THREE.CapsuleGeometry(R1, L1 - 0.5, 8, 20));
    const eJ = M(new THREE.SphereGeometry(0.31, 28, 18), joint);
    const fo = M(new THREE.CapsuleGeometry(R2, L2 - 0.45, 8, 20));
    // кисть: ладонь, четыре пальца из двух фаланг (сгибаются в кулак), большой палец; ось Y — вдоль предплечья, Z — нормаль ладони
    const hand = new THREE.Group();
    const wr = M(new THREE.SphereGeometry(0.21, 20, 14), joint); hand.add(wr);
    const palm = M(new RoundedBoxGeometry(0.66, 0.74, 0.24, 4, 0.1)); palm.position.y = 0.42; hand.add(palm);
    const fingers = [-0.24, -0.08, 0.08, 0.24].map((fx, k) => {
      const len = [0.3, 0.33, 0.31, 0.25][k];
      const p1 = new THREE.Group(); p1.position.set(side * fx, 0.78, 0);   // указательный (k=0) — рядом с большим hand.add(p1);
      const f1 = M(new THREE.CapsuleGeometry(0.075, len, 4, 10)); f1.position.y = len / 2 + 0.04; p1.add(f1);
      const p2 = new THREE.Group(); p2.position.y = len + 0.08; p1.add(p2);
      const f2 = M(new THREE.CapsuleGeometry(0.07, len * 0.75, 4, 10)); f2.position.y = len * 0.38 + 0.03; p2.add(f2);
      return { p1, p2 };
    });
    const tp = new THREE.Group(); tp.position.set(-side * 0.32, 0.22, 0.06); tp.rotation.z = side * 0.6; hand.add(tp);
    const thumb = M(new THREE.CapsuleGeometry(0.085, 0.42, 4, 10)); thumb.position.y = 0.3; tp.add(thumb);
    root.add(sJ, up, eJ, fo, hand);
    sJ.position.copy(sh);
    return { side, sh, sJ, up, eJ, fo, hand, fingers, tp };
  };
  const arms = [arm(-1), arm(1)];   // [правая (слева в кадре), левая]

  const seg2 = (m, a, b, len) => { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.clone().normalize()); m.scale.set(1, d.length() / len, 1); };
  // двухзвенная IK в локальных координатах корня
  const solve = (A, target, pole) => {   // → локоть, сегменты; ориентацию кисти ставит pose
    const S = A.sh, T = target.clone(), d0 = T.distanceTo(S), dmax = (L1 + L2) * 0.985;
    const dir = T.clone().sub(S).normalize(), d = Math.min(Math.max(d0, Math.abs(L1 - L2) + 0.2), dmax);
    T.copy(S).addScaledVector(dir, d);
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const base = S.clone().addScaledVector(dir, a);
    const pv = pole.clone().sub(S); pv.addScaledVector(dir, -pv.dot(dir)).normalize();
    const E = base.addScaledVector(pv, h);
    A.eJ.position.copy(E);
    seg2(A.up, S, E, L1 - 0.5 + 2 * R1); seg2(A.fo, E, T, L2 - 0.45 + 2 * R2);
    A.hand.position.copy(T); A.dir = T.clone().sub(E).normalize();
  };

  const tmp = new THREE.Vector3();
  // pose: { look: Vector3 мир, hands: [цель|null, цель|null] мир, point: [0..1, 0..1], nod, breath, yaw }
  root.userData.pose = (P) => {
    root.updateMatrixWorld(true);
    chest.rotation.y = P.yaw || 0;
    chest.scale.set(1 + 0.006 * (P.breath || 0), 1 + 0.01 * (P.breath || 0), 1 + 0.006 * (P.breath || 0));
    chest.updateMatrixWorld(true);
    // голова: поворот к цели (в координатах грудной клетки)
    tmp.copy(P.look); chest.worldToLocal(tmp); tmp.sub(V(0, 5.6, 0));
    const yaw = Math.atan2(tmp.x, tmp.z), pitch = Math.atan2(-tmp.y, Math.hypot(tmp.x, tmp.z));
    head.rotation.set(Math.max(-0.5, Math.min(0.55, pitch * 0.85)) + (P.nod || 0), Math.max(-0.9, Math.min(0.9, yaw * 0.9)), (P.tilt || 0), 'YXZ');
    arms.forEach((A, i) => {
      const tw = P.hands[i]; tmp.copy(tw); root.worldToLocal(tmp);
      // плечо поворачивается вместе с грудью
      A.sh.set(A.side * 1.62 * Math.cos(chest.rotation.y), 3.5, -A.side * 1.62 * Math.sin(chest.rotation.y)); A.sJ.position.copy(A.sh);
      solve(A, tmp, V(A.side * 3.2, 0.5, -2.5));
      const pt = P.point?.[i] ?? 0, op = P.open?.[i] ?? 0;
      // ладонь: вниз (лежит/показывает) → вверх-к-камере (раскрытый жест)
      const nrm = V(0, -1, 0.15).lerp(V(0, 0.7, 0.75), op).normalize();
      const flat = V(A.dir.x, Math.min(A.dir.y, 0) * 0.3, A.dir.z).normalize();   // указывая — кисть почти горизонтально, палец виден сверху
      const y = A.dir.clone().lerp(flat, 0.8 * pt).lerp(V(A.side * 0.35, 0.05, 1).normalize(), 0.65 * op).normalize(), z = nrm.addScaledVector(y, -nrm.dot(y));   // кисть в запястье: раскрытая — вперёд к зрителю if (z.lengthSq() < 1e-4) z.set(0, 0, 1); z.normalize();
      const x = new THREE.Vector3().crossVectors(y, z); A.hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      const relax = 0.45 * (1 - op);
      A.fingers.forEach((f, k) => { const c = k === 0 ? relax * (1 - pt) : lerp(relax, 1, pt); f.p1.rotation.x = c * 1.35; f.p2.rotation.x = c * 1.5; f.p1.rotation.z = -A.side * (k - 1.5) * 0.06 * op; });
      A.tp.rotation.x = 0.5 * pt;
    });
  };
  root.userData.parts = { chest, head, arms };
  return root;
}

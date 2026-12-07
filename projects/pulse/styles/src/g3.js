// Кадр 3 · СТО КЛЕТОК — стиль 4 без изменений композиции, только оранжевый цветокор (lock).
// Стиль 4 «СТО КЛЕТОК»: вероятность как поле из 100 ячеек. 1 ячейка = 1¢ = 1%.
// Горящие ячейки поднимаются волной, камера смотрит сверху под углом, малая глубина резкости (эффект миниатюры).
// Фирменная фишка: любое число в ролике раскладывается на 100 клеток — зритель «видит» процент.
import { THREE, RoundedBoxGeometry, C, F, W, H, cv, tex, txt, rr, rng, ECG, watermark, section, subs, grain, tag } from './common.js';

export const ENGINE = { bg: '#08090B', fov: 24 };
const LIT = 54;

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  scene.environment = env;
  const or = new THREE.Color(C.or);
  const geo = new RoundedBoxGeometry(0.86, 1, 0.86, 4, 0.1); geo.translate(0, 0.5, 0);
  const matOff = new THREE.MeshPhysicalMaterial({ color: '#1A1B20', roughness: 0.45, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.25, envMapIntensity: 0.35 });
  const matOn = new THREE.MeshPhysicalMaterial({ color: '#FF4D00', emissive: or, emissiveIntensity: 0.62, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 0.08 });
  const on = new THREE.InstancedMesh(geo, matOn, LIT), off = new THREE.InstancedMesh(geo, matOff, 100 - LIT);
  on.castShadow = off.castShadow = true; on.receiveShadow = off.receiveShadow = true;
  const m = new THREE.Matrix4(), R = rng(21);
  let a = 0, b = 0;
  const cell = (i) => [(i % 10) - 4.5, Math.floor(i / 10) - 4.5]; // x, z; заполняем ряд за рядом от дальнего края
  for (let i = 0; i < 100; i++) {
    const [x, zz] = cell(i), z = zz;
    if (i < LIT) {
      // волна: последние зажжённые ещё поднимаются
      const front = Math.max(0, (i - (LIT - 9)) / 9);
      const h = 0.95 + 0.25 * Math.sin(i * 0.55) * 0.3 - front * 0.6 + R() * 0.06;
      m.makeScale(1, h, 1).setPosition(x, 0, z); on.setMatrixAt(a++, m);
    } else { m.makeScale(1, 0.16 + R() * 0.02, 1).setPosition(x, 0, z); off.setMatrixAt(b++, m); }
  }
  scene.add(on, off);

  // пол
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshLambertMaterial({ color: '#0A0B0D' }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // тонкая сетка-разметка вокруг поля
  const gc = cv(2048, 2048), gg = gc.getContext('2d');
  gg.strokeStyle = 'rgba(255,255,255,.07)'; gg.lineWidth = 3;
  for (let k = 0; k <= 16; k++) { const p = k * 128; gg.beginPath(); gg.moveTo(p, 0); gg.lineTo(p, 2048); gg.moveTo(0, p); gg.lineTo(2048, p); gg.stroke(); }
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: tex(gc, renderer), transparent: true, depthWrite: false, toneMapped: false }));
  grid.rotation.x = -Math.PI / 2; grid.position.set(0.5, 0.003, 0.5); scene.add(grid);

  // свет
  const key = new THREE.DirectionalLight('#e8ecff', 1.25); key.position.set(-6, 12, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.camera.updateProjectionMatrix();
  scene.add(key, new THREE.HemisphereLight('#9aa3c0', '#050506', 0.25));
  const warm = new THREE.PointLight(or, 16, 8, 2); warm.position.set(0, 2.4, -1.5); scene.add(warm);

  // линия пульса вдоль переднего края поля
  const pts = [], yL = 0.02, zL = 5.6;
  pts.push(new THREE.Vector3(-14, yL, zL), new THREE.Vector3(-1.4, yL, zL));
  for (const [u, v] of ECG) pts.push(new THREE.Vector3(0 + u * 0.9, yL - v * 0.0, zL + v * 1.1));
  pts.push(new THREE.Vector3(14, yL, zL));
  const pc = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) pc.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const line = new THREE.Mesh(new THREE.TubeGeometry(pc, 800, 0.03, 8, false), new THREE.MeshBasicMaterial({ color: or.clone().multiplyScalar(3), toneMapped: false }));
  scene.add(line);

  // голограмма над полем: «54¢»
  const hc = cv(900, 420), hg = hc.getContext('2d');
  const w54 = txt(hg, '54', 40, 330, { w: 700, size: 330, col: '#FFFFFF', track: -0.05 });
  txt(hg, '¢', 52 + w54, 330, { w: 600, size: 190, col: C.or });
  const holo = new THREE.Mesh(new THREE.PlaneGeometry(9 * 0.62, 4.2 * 0.62), new THREE.MeshBasicMaterial({ map: tex(hc, renderer), transparent: true, depthWrite: false, toneMapped: false }));
  holo.material.color = new THREE.Color(1.05, 1.05, 1.05);
  holo.position.set(-0.6, 1.75, -6.4); scene.add(holo);
  // подпись-шкала «0 … 100» у правого края
  const sc = cv(700, 120), sg = sc.getContext('2d');
  txt(sg, '1 клетка = 1¢ = 1%', 0, 80, { w: 500, size: 56, fam: F.text, col: C.t2 });
  const scale = new THREE.Mesh(new THREE.PlaneGeometry(7 * 0.62, 1.2 * 0.62), new THREE.MeshBasicMaterial({ map: tex(sc, renderer), transparent: true, depthWrite: false, toneMapped: false }));
  scale.material.color = new THREE.Color(0.9, 0.9, 0.9);
  scale.rotation.x = -Math.PI / 2; scale.position.set(3.2, 0.01, 6.35); // шкала вынесена в 2D-оверлей

  camera.position.set(10.5, 14.5, 21.5); camera.lookAt(-2.3, -0.2, 1.6);
  holo.lookAt(camera.position);
  const focus = camera.position.distanceTo(new THREE.Vector3(0, 0.5, 0.5));
  return {
    post: { focus, aperture: 420, maxBlur: 16, bloom: [0.55, 0.55, 0.8], vig: 0.6, ca: 1.0, exposure: 1.0, tm: 0, lock: 1 },
    overlay(ctx, t, board) {
      watermark(ctx);
      section(ctx, '03 / Вероятность');
      txt(ctx, '54 шанса', 72, 236, { w: 700, size: 84, col: C.t1, track: -0.03 });
      txt(ctx, 'из 100', 72, 326, { w: 700, size: 84, col: C.or, track: -0.03 });
      txt(ctx, '1 клетка = 1¢ = 1%', 74, 400, { w: 500, size: 32, fam: F.text, col: C.t2 });
      subs(ctx, ['Цена', '54', 'цента', 'значит', '54', 'шанса', 'из', 'ста'], 5);
      grain(ctx, 0.06);
    },
  };
}

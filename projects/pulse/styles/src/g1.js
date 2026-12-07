// Кадр 1 · ЗАГОЛОВОК (оранжевый режим): «У ИСХОДА ЕСТЬ ЦЕНА» — слово «ЦЕНА» рассыпается на кубики и собирается в «$».
// Режим заголовка: крупный 3D-текст, субтитров нет.
import { THREE, C, rng, clamp, textGeo, voxels, orangeSet, inkMat, pulseLine, watermark, section, grain } from './common.js';

export const ENGINE = { bg: C.or, fov: 26 };

export async function build(E) {
  const { scene, camera } = E;
  orangeSet(scene);
  const mat = inkMat();
  const R = rng(17);
  // строки заголовка (по буквам: в ролике падают и встают в строку)
  const size = 2.85, depth = 0.6, bevel = 0.035;
  const putWord = (s, x, y) => {
    for (const ch of s) {
      if (ch === ' ') { x += size * 0.24; continue; }
      const g = textGeo(ch, { size, depth, bevel }); const m = new THREE.Mesh(g, mat);
      m.castShadow = m.receiveShadow = true; m.position.set(x, y, 0.75); scene.add(m); x += g.userData.width + size * 0.035;
    }
    return x;
  };
  putWord('У ИСХОДА', -10.95, 2.45);
  const xEnd = putWord('ЕСТЬ', -10.4, -0.2);

  // «ЦЕНА» → кубики → «$»
  const src = voxels('ЦЕНА', { px: 300, step: 12 });
  const capCells = (src.maxY - src.minY + 1);
  const cell = (size * 0.727) / capCells;            // высота заглавной буквы = как у соседних слов
  const dst = voxels('$', { px: 300, step: 11 });
  const dCell = 7.0 / (dst.maxY - dst.minY + 1);
  const sx0 = xEnd + size * 0.24 - src.minX * cell, sy0 = -0.2;
  const dW = (dst.maxX - dst.minX) * dCell, dH = (dst.maxY - dst.minY) * dCell;
  const dx0 = 8.35 - dW / 2 - dst.minX * dCell, dy0 = -1.35 - dH / 2 - dst.minY * dCell;
  // «ЦЕ» стоит, «НА» осыпается потоком; доллар почти собран (верхние ряды ещё достраиваются)
  const S = src.pts.slice().sort((a, b) => a.x - b.x);
  const D = dst.pts.slice();
  const sxMin = S[0].x, sxMax = S[S.length - 1].x, dyMax = dst.maxY, dyMin = dst.minY;
  const flyers = S.filter((p) => (p.x - sxMin) / (sxMax - sxMin) > 0.5);
  const keep = S.filter((p) => (p.x - sxMin) / (sxMax - sxMin) <= 0.5);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const inst = new THREE.InstancedMesh(geo, mat, keep.length + flyers.length + D.length); inst.castShadow = inst.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let n = 0;
  const put = (pos, s, sz, rot) => { e.set(rot[0], rot[1], rot[2]); q.setFromEuler(e); sc.set(s, s, sz); m4.compose(pos, q, sc); inst.setMatrixAt(n++, m4); };
  for (const a of keep) put(new THREE.Vector3(sx0 + a.x * cell, sy0 + a.y * cell, 0.75), cell * 0.96, depth, [0, 0, 0]);
  // доллар: верхние ~18% клеток ещё летят — им цели берём из потока
  const top = (p) => (p.y - dyMin) / (dyMax - dyMin);
  const missing = [];
  for (const b of D) {
    if (top(b) > 0.9 && R() < 0.6) { missing.push(b); continue; }
    put(new THREE.Vector3(dx0 + b.x * dCell, dy0 + b.y * dCell, 1.2), dCell * 1.0, dCell * 1.6, [0, 0, 0]);
  }
  flyers.forEach((a, i) => {
    const u = (a.x - sxMin) / (sxMax - sxMin);
    const b = missing.length ? missing[i % missing.length] : D[(R() * D.length) | 0];
    const p0 = new THREE.Vector3(sx0 + a.x * cell, sy0 + a.y * cell, 0.75);
    const p1 = new THREE.Vector3(dx0 + b.x * dCell, dy0 + b.y * dCell, 1.2);
    const t = clamp((u - 0.5) * 1.5 + (R() - 0.5) * 0.28, 0, 0.92);
    if (t < 0.03) { put(p0, cell * 0.96, depth, [0, 0, 0]); return; }
    if (R() < 0.35 && t > 0.2 && t < 0.8) return;            // прореживаем поток
    const k = t * t * (3 - 2 * t);
    v.lerpVectors(p0, p1, k);
    const arc = Math.sin(Math.PI * k);
    v.z += arc * (0.8 + R() * 1.0); v.y += arc * (1.1 + R() * 0.6);
    const s = cell + (dCell - cell) * k;
    put(v.clone(), s * 0.9, s * 0.9, [(R() - 0.5) * 2.4 * arc, (R() - 0.5) * 2.4 * arc, (R() - 0.5) * 2.4 * arc]);
  });
  inst.count = n;
  scene.add(inst);

  pulseLine(scene, { x0: -10.9, x1: 2.2, xs: -1.2, y: -2.6, dash: -6.6 });
  camera.position.set(-2.6, -0.3, 30); camera.lookAt(0.2, 0.15, 0);
  return {
    post: { focus: 30, aperture: 0, bloom: [0.1, 0.4, 1.6], vig: 0.22, ca: 0.6, tm: 0, lock: 1 },
    overlay(ctx) { watermark(ctx, { dark: true }); section(ctx, '01 / Механика', { dark: true }); grain(ctx, 0.06); },
  };
}

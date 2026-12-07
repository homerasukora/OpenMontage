// Кадр 4 · ДА + НЕТ = $1 (2.5D): две ровные стенки из кубиков фронтально — 54 оранжевых и 46 графитовых.
// Сверху светящаяся скоба и объёмный «$1», снизу глянцевое отражение. Подписи — плоский 2D-слой, привязанный к 3D.
import { THREE, RoundedBoxGeometry, C, F, txt, textGeo, watermark, section, subs, grain } from './common.js';
import { glossFloor, glowPlane, siteLines, toScreen } from './ui.js';

export const ENGINE = { bg: '#08090B', fov: 20 };

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  const or = new THREE.Color(C.or);
  glowPlane(scene, renderer, { x: 0, y: 3.2, z: -10, w: 30, h: 14, opacity: 0.45 });
  siteLines(scene, { z: -11, y0: 0.6, n: 6, gap: 1.5, hi: 2 });
  const cs = 0.5, sp = 0.56;
  const geo = new RoundedBoxGeometry(cs, cs, cs, 3, 0.05);
  const matYes = new THREE.MeshPhysicalMaterial({ color: C.or, emissive: or, emissiveIntensity: 0.5, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.2, envMap: env, envMapIntensity: 0.05 });
  const matNo = new THREE.MeshPhysicalMaterial({ color: '#1C1D22', roughness: 0.45, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.2, envMap: env, envMapIntensity: 0.25 });
  const wall = (count, cx, mat) => {
    const im = new THREE.InstancedMesh(geo, mat, count), m = new THREE.Matrix4(), cols = 6;
    for (let i = 0; i < count; i++) { const c = i % cols, r = Math.floor(i / cols); m.makeTranslation(cx + (c - (cols - 1) / 2) * sp, cs / 2 + r * sp, 0); im.setMatrixAt(i, m); }
    scene.add(im); return [im, Math.ceil(count / cols) * sp];
  };
  const xY = -2.25, xN = 2.25;
  const [wY, hY] = wall(54, xY, matYes), [wN, hN] = wall(46, xN, matNo);
  // скоба и «$1»
  const yB = Math.max(hY, hN) + 0.75, glowM = new THREE.MeshBasicMaterial({ color: or.clone().multiplyScalar(2.4), toneMapped: false });
  const bp = [[xY, hY + 0.25], [xY, yB], [xN, yB], [xN, hN + 0.25]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const pc = new THREE.CurvePath(); for (let i = 0; i < 3; i++) pc.add(new THREE.LineCurve3(bp[i], bp[i + 1]));
  const br = new THREE.Mesh(new THREE.TubeGeometry(pc, 300, 0.025, 8, false), glowM); scene.add(br);
  const white = new THREE.MeshPhysicalMaterial({ color: '#E2E3E8', roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.15, envMap: env, envMapIntensity: 0.25 });
  const one = new THREE.Mesh(textGeo('$1', { size: 1.55, depth: 0.35, bevel: 0.04, align: 'center' }), white); one.position.set(0, yB + 0.32, 0); scene.add(one);
  const key = new THREE.DirectionalLight('#eef0ff', 1.1); key.position.set(-5, 8, 10); scene.add(key, new THREE.HemisphereLight('#9aa3c0', '#050506', 0.25));
  const warm = new THREE.PointLight(or, 10, 7, 2); warm.position.set(0, 2, 2); scene.add(warm);
  glossFloor(scene, [wY, wN, one, br], { y: 0, center: [0, 0], warm: [-2.2, 0.5], refl: 0.22, size: [200, 200] });

  camera.position.set(0, 3.6, 38); camera.lookAt(0, 2.75, 0);
  const lab = [toScreen(camera, new THREE.Vector3(xY, -0.2, 1.2)), toScreen(camera, new THREE.Vector3(xN, -0.2, 1.2))];
  return {
    post: { focus: 38, aperture: 0, bloom: [0.45, 0.55, 0.85], vig: 0.55, ca: 0.8, tm: 0, lock: 1 },
    overlay(ctx) {
      watermark(ctx); section(ctx, '04 / Два исхода');
      [['ДА', '54¢', C.or], ['НЕТ', '46¢', C.t2]].forEach(([a, b, col], i) => {
        const [x, y] = lab[i];
        const w1 = txt(ctx, a, 0, -100, { w: 700, size: 30, fam: F.mono, col }), w2 = txt(ctx, b, 0, -100, { w: 700, size: 30, fam: F.mono, col: C.t1 });
        const x0 = x - (w1 + 18 + w2) / 2; txt(ctx, a, x0, y, { w: 700, size: 30, fam: F.mono, col }); txt(ctx, b, x0 + w1 + 18, y, { w: 700, size: 30, fam: F.mono, col: C.t1 });
      });
      subs(ctx, ['«Да»', 'и', '«Нет»', 'вместе', '—', 'это', '$1'], 6);
      grain(ctx, 0.06);
    },
  };
}

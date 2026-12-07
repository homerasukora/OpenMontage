// Кадр 4 · ДА + НЕТ = $1 — предметная съёмка (как кадр 5): одна чеканная монета $1 на столе, разрезанная на два сектора.
// Оранжевый «Да» — ровно 54% круга, графитовый «Нет» — 46%. По канту 100 рисок (1 риска = 1¢), граница секторов ложится на риску.
// Сектора чуть раздвинуты; над ними стеклянные плашки (2.5D) с выноской.
import { THREE, C, watermark, section, subs, grain } from './common.js';
import { faceMaps, chipCanvas, table, studio, contact, chip, TAU } from './tabletop.js';
import { tex } from './common.js';

export const ENGINE = { bg: '#060607', fov: 28 };
const RAD = 2.7, T = 0.26, BEV = 0.035, GAP = 0.2;

function sector(renderer, env, maps, a0, a1, color, envI) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, RAD, a0, a1, false); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 4, curveSegments: 160 });
  g.rotateX(-Math.PI / 2); g.translate(0, BEV, 0);
  // крышки: UV = (x, y) формы → в [0..1] через repeat/offset у каждой карты
  const [cc, bc, rc] = maps;
  const fit = (t) => { t.repeat.set(1 / (2 * RAD), 1 / (2 * RAD)); t.offset.set(0.5, 0.5); t.needsUpdate = true; return t; };
  const map = fit(tex(cc, renderer)), bump = fit(tex(bc, renderer, false)), rm = fit(tex(rc, renderer, false));
  const face = new THREE.MeshPhysicalMaterial({ color, map, bumpMap: bump, bumpScale: 4.5, roughness: 1, roughnessMap: rm, metalness: 1, envMap: env, envMapIntensity: envI, clearcoat: 0.25, clearcoatRoughness: 0.2 });
  const side = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 1, envMap: env, envMapIntensity: envI * 1.1 });
  const m = new THREE.Mesh(g, [face, side]); m.castShadow = m.receiveShadow = true;
  const mid = (a0 + a1) / 2; m.position.set(Math.cos(mid) * GAP, 0, -Math.sin(mid) * GAP);
  m.userData.mid = mid;
  return m;
}

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  table(scene, renderer, env);
  const maps = faceMaps('$1', null, { ticks: 100, beads: false });
  const a0 = Math.PI / 2, aY = a0 + TAU * 0.54;               // «Да»: от верха против часовой — 54%
  const yes = sector(renderer, env, maps, a0, aY, '#F24A06', 1.35);
  const no = sector(renderer, env, maps, aY, a0 + TAU, '#34363C', 0.9);
  const coin = new THREE.Group(); coin.add(yes, no); coin.position.set(0, 0, 0.35); coin.rotation.y = 0.08; scene.add(coin);
  contact(scene, renderer, 0.25, 0.5, 6.9);
  studio(scene, renderer);

  camera.position.set(-0.3, 13.4, 13.8); camera.lookAt(0.1, 0.5, 1.0);
  // точки выносок: у канта, в верхней части каждого сектора — линия короткая и не пересекает номинал
  const at = (m, k, deg) => { const a = deg * Math.PI / 180 + coin.rotation.y; return new THREE.Vector3(coin.position.x + Math.cos(a) * (RAD * k + GAP), T + BEV + 0.02, coin.position.z - Math.sin(a) * (RAD * k + GAP)); };
  const pY = at(yes, 0.86, 140), pN = at(no, 0.86, 38);
  chip(scene, renderer, camera, chipCanvas('ДА', '54¢', null, true), new THREE.Vector3(pY.x - 1.5, 1.55, pY.z - 0.9), pY, true, 3.0);
  chip(scene, renderer, camera, chipCanvas('НЕТ', '46¢', null, false), new THREE.Vector3(pN.x + 1.5, 1.55, pN.z - 0.9), pN, false, 3.0);

  const focus = camera.position.distanceTo(new THREE.Vector3(0, 0.3, 0.3));
  return {
    post: { focus, aperture: 420, maxBlur: 14, bloom: [0.45, 0.5, 0.95], vig: 0.62, ca: 0.8, exposure: 1.0, tm: 0, lock: 1 },
    overlay(ctx) {
      watermark(ctx); section(ctx, '04 / Два исхода');
      subs(ctx, ['«Да»', 'и', '«Нет»', 'вместе', '—', 'это', '$1'], 6);
      grain(ctx, 0.06);
    },
  };
}

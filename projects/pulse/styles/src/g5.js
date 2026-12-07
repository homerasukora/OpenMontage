// Кадр 5 · КОНТРАКТ — предметная съёмка: две чеканные монеты лежат на тёмном столе.
// «Да» — оранжевый анодированный металл, «Нет» — графит. Над монетами — стеклянные UI-плашки (2.5D) с тонкой выноской вниз.
import { THREE, C, watermark, section, subs, grain } from './common.js';
import { coin, chipCanvas, table, studio, contact, chip } from './tabletop.js';

export const ENGINE = { bg: '#060607', fov: 28 };

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  table(scene, renderer, env);
  const T = 0.24;
  const yes = coin(renderer, env, '$1', 'ЕСЛИ «ДА»', '#F24A06', { envI: 1.35 });
  const no = coin(renderer, env, '$0', 'ЕСЛИ «НЕТ»', '#34363C', { envI: 0.9 });
  yes.position.set(-2.4, T / 2, 0.3); yes.rotation.set(0.0, Math.PI / 2 + 0.16, 0.0);
  no.position.set(2.6, T / 2, -1.0); no.rotation.set(0.0, Math.PI / 2 - 0.12, 0.0);
  scene.add(yes, no);
  for (const k of [yes, no]) contact(scene, renderer, k.position.x + 0.25, k.position.z + 0.15);
  studio(scene, renderer);
  camera.position.set(-0.5, 13.4, 13.8); camera.lookAt(0.1, 0.5, 1.0);
  chip(scene, renderer, camera, chipCanvas('ДА', '54¢', '$1', true), new THREE.Vector3(-2.4, 1.85, -1.55), new THREE.Vector3(-2.4, T + 0.02, 0.3 - 1.55), true);
  chip(scene, renderer, camera, chipCanvas('НЕТ', '46¢', '$0', false), new THREE.Vector3(2.6, 1.85, -2.85), new THREE.Vector3(2.6, T + 0.02, -1.0 - 1.55), false);
  const focus = camera.position.distanceTo(new THREE.Vector3(-1.2, 0.3, -0.4));
  return {
    post: { focus, aperture: 420, maxBlur: 14, bloom: [0.45, 0.5, 0.95], vig: 0.62, ca: 0.8, exposure: 1.0, tm: 0, lock: 1 },
    overlay(ctx) {
      watermark(ctx); section(ctx, '05 / Контракт');
      subs(ctx, ['В', 'конце', 'контракт', 'стоит', '$1', 'или', '$0'], 4);
      grain(ctx, 0.06);
    },
  };
}

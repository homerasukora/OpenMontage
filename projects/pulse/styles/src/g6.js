// Кадр 6 · ФИНАЛ (оранжевый режим, 2.5D): знак Pulse Market — плоская чёрная наклейка с тенью на оранжевой стене,
// под ним объёмная линия пульса с белым штрихом; справа кубики складываются в растущий график. Без субтитров.
import { THREE, C, W, H, cv, tex, txt, logoImg, textGeo, orangeSet, inkMat, pulseLine, grain } from './common.js';

export const ENGINE = { bg: C.or, fov: 24 };

export async function build(E) {
  const { scene, camera, renderer } = E;
  orangeSet(scene, { shadow: [-18, 18, 12, -12] });
  const ink = inkMat();
  // знак: оригинальный PNG, перекрашенный в чёрный (как в водяном знаке на оранжевом), плоский слой с тенью
  const L = logoImg(), c = cv(L.width * 4, L.height * 4), g = c.getContext('2d');
  g.drawImage(L, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = C.ink; g.fillRect(0, 0, c.width, c.height);
  const t = tex(c, renderer), hL = 2.6, wL = hL * L.width / L.height;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(wL, hL), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 }));
  mark.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 });
  mark.castShadow = true; mark.receiveShadow = false;
  // слово: «Pulse» — чёрный объём, «Market» — белый объём (цвета водяного знака на оранжевом)
  const size = 2.35, gP = textGeo('Pulse', { size, depth: 0.45, bevel: 0.03, weight: 'bold' }), gM = textGeo('Market', { size, depth: 0.45, bevel: 0.03, weight: 'bold' });
  const white = new THREE.MeshLambertMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: 0.78 });
  const P = new THREE.Mesh(gP, ink), M = new THREE.Mesh(gM, white);
  [P, M].forEach((m) => { m.castShadow = m.receiveShadow = true; });
  const gap = 0.75, gap2 = 0.55, total = wL + gap + gP.userData.width + gap2 + gM.userData.width, x0 = -total / 2, yT = -0.2;
  mark.position.set(x0 + wL / 2, yT + size * 0.36, 0.9);
  P.position.set(x0 + wL + gap, yT, 0.75); M.position.set(x0 + wL + gap + gP.userData.width + gap2, yT, 0.75);
  scene.add(mark, P, M);
  // линия пульса во всю ширину, удар под словом
  pulseLine(scene, { x0: -16, x1: 16, xs: 3.4, y: -2.55, amp: 1.0, wid: 0.9, dash: -7.4 });
  camera.position.set(-1.2, -0.4, 34); camera.lookAt(0, 0.2, 0);
  return {
    post: { focus: 34, aperture: 0, bloom: [0.1, 0.4, 1.6], vig: 0.22, ca: 0.6, tm: 0, lock: 1 },
    overlay(ctx) { grain(ctx, 0.06); },
  };
}

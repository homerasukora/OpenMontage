// Стиль 2 «ОРАНЖЕВЫЙ СРЕЗ»: hero сайта в 3D. Оранжевая стена, огромные чёрные объёмные буквы с тенями,
// под ними чёрная линия пульса, поверх висит тёмная карточка терминала.
// Фирменная фишка: оранжевый «срез» — экран-заголовок между блоками (как первый экран сайта), буквы падают и встают в строку.
import { THREE, RoundedBoxGeometry, C, F, W, H, cv, tex, txt, rr, rng, textGeo, watermark, section, subs, grain, tag } from './common.js';

export const ENGINE = { bg: C.or, fov: 26 };

function cardCanvas() {
  const c = cv(1320, 900), g = c.getContext('2d');
  g.fillStyle = C.bg1; g.fillRect(0, 0, 1320, 900);
  // вкладки как на сайте
  const tabs = ['Рынки', 'Сделка', 'Скринер', 'Аналитика'];
  tabs.forEach((s, i) => txt(g, s, 165 + i * 330, 78, { w: 500, size: 34, fam: F.text, col: i ? C.t2 : C.t1, align: 'center' }));
  g.fillStyle = C.or; g.fillRect(40, 108, 250, 5); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 112, 1320, 2);
  txt(g, 'Решение ФРС в сентябре?', 60, 205, { w: 600, size: 52, col: C.t1, track: -0.01 });
  const rows = [['Повышение на 25 б.п.', 54, C.yes], ['Без изменений', 46, C.no]];
  rows.forEach(([s, p, col], i) => {
    const y = 300 + i * 82;
    g.fillStyle = col; rr(g, 60, y - 40, 7, 50, 3); g.fill();
    txt(g, s, 92, y, { w: 400, size: 40, fam: F.text, col: C.t1 });
    const w = txt(g, '%', 1260, y, { w: 400, size: 30, fam: F.text, col: C.t2, align: 'right' });
    txt(g, String(p), 1256 - w, y, { w: 700, size: 52, col: C.t1, align: 'right' });
  });
  // мини-график двух исходов
  const R = rng(4), x0 = 60, x1 = 1140, yT = 470, yB = 800;
  g.setLineDash([3, 9]); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { const y = yT + (yB - yT) * k / 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); txt(g, `${100 - k * 25}%`, 1260, y + 10, { w: 400, size: 26, fam: F.text, col: C.t3, align: 'right' }); }
  g.setLineDash([]);
  let a = 0.22, series = [[], []];
  for (let i = 0; i <= 120; i++) { a += (R() - 0.5) * 0.05 + (i > 40 && i < 50 ? 0.03 : 0) + (i > 95 ? 0.006 : 0); a = Math.min(0.8, Math.max(0.12, a)); series[0].push(a); series[1].push(1 - a - 0.01 + (R() - 0.5) * 0.02); }
  series[0][120] = 0.54; series[1][120] = 0.46;
  [[series[0], C.yes], [series[1], C.no]].forEach(([s, col]) => {
    g.strokeStyle = col; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
    s.forEach((v, i) => { const x = x0 + (x1 - x0) * i / 120, y = yB - (yB - yT) * v; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  });
  txt(g, 'Объём $2.0M  ·  до 15 сен', 60, 868, { w: 400, size: 28, fam: F.text, col: C.t3 });
  return c;
}

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  scene.environment = env;
  // стена
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.MeshLambertMaterial({ color: C.or, emissive: C.or, emissiveIntensity: 0.6 }));
  wall.receiveShadow = true; scene.add(wall);
  // свет: мягкий ключ сверху-слева, тёплый отражённый снизу
  const key = new THREE.DirectionalLight('#ffffff', 1.35); key.position.set(-9, 11, 14); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 11, bottom: -11, near: 1, far: 60 });
  key.shadow.radius = 7; key.shadow.blurSamples = 24; key.shadow.bias = -0.0005; key.shadow.camera.updateProjectionMatrix();
  scene.add(key, new THREE.HemisphereLight('#ffffff', '#ff5a10', 0.08));
  const rim = new THREE.DirectionalLight('#ffffff', 0.25); rim.position.set(10, 4, 6); scene.add(rim);

  // буквы
  const mat = new THREE.MeshPhysicalMaterial({ color: '#070708', roughness: 0.62, metalness: 0.0, specularIntensity: 0.35, clearcoat: 0.25, clearcoatRoughness: 0.08, envMapIntensity: 0.0 });
  const lines = [['У ИСХОДА', 2.62], ['ЕСТЬ ЦЕНА', -0.32]];
  const grp = new THREE.Group(); scene.add(grp);
  const maxW = 17.2, R = rng(9);
  let size = 3.0;
  const wmax = Math.max(...lines.map(([s]) => textGeo(s, { size, depth: 0.6, bevel: 0.03 }).userData.width));
  size *= maxW / wmax;
  lines.forEach(([s, y], li) => {
    // каждая буква отдельно: в ролике падают и встают в строку
    let x = -10.95 + (li ? 0.7 : 0);
    const full = textGeo(s, { size, depth: 0.6, bevel: 0.035 });
    for (const ch of s) {
      if (ch === ' ') { x += size * 0.24; continue; }
      const geo = textGeo(ch, { size, depth: 0.6, bevel: 0.035 });
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
      m.position.set(x, y, 0.75); m.rotation.z = (R() - 0.5) * 0.0; grp.add(m);
      x += geo.userData.width + size * 0.035;
    }
    full.dispose();
  });
  // линия пульса под заголовком: прямая + удар, белый штрих (как на сайте)
  const yL = -1.5, pts = [];
  const add = (x, y) => pts.push(new THREE.Vector3(x, y, 0.35));
  add(-10.9, yL); add(-0.6, yL);
  const EC = [[-1, 0], [-0.42, 0], [-0.27, -0.42], [-0.12, 0.3], [0.03, -0.72], [0.17, 0.6], [0.3, -0.12], [0.42, 0], [1, 0]];
  for (const [u, v] of EC) add(0.5 + u * 0.95, yL - v * 1.05);
  add(4.0, yL);
  const pc = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) pc.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const line = new THREE.Mesh(new THREE.TubeGeometry(pc, 600, 0.045, 8, false), new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.4 }));
  line.castShadow = true; scene.add(line);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.13), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  dash.position.set(-6.2, yL, 0.38); dash.castShadow = true; scene.add(dash);

  // карточка терминала
  const cc = cardCanvas();
  const cw = 5.0, ch = cw * 900 / 1320;
  const body = new THREE.Mesh(new RoundedBoxGeometry(cw + 0.12, ch + 0.12, 0.14, 6, 0.16), new THREE.MeshPhysicalMaterial({ color: '#141518', roughness: 0.4, clearcoat: 0.6, envMapIntensity: 0.5 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), new THREE.MeshBasicMaterial({ map: tex(cc, renderer), toneMapped: false }));
  face.material.color = new THREE.Color(0.86, 0.86, 0.86);
  face.position.z = 0.072;
  // скругление лица: маска через alphaMap
  const am = cv(660, 450), ag = am.getContext('2d'); ag.fillStyle = '#000'; ag.fillRect(0, 0, 660, 450); ag.fillStyle = '#fff'; rr(ag, 0, 0, 660, 450, 14); ag.fill();
  face.material.alphaMap = tex(am, renderer, false); face.material.transparent = true;
  const card = new THREE.Group(); card.add(body, face); body.castShadow = true;
  card.position.set(6.55, -2.72, 2.2); card.rotation.set(-0.06, -0.3, 0.03); scene.add(card);

  camera.position.set(-2.6, -0.3, 30); camera.lookAt(0.2, 0.15, 0);
  return {
    post: { focus: 30, aperture: 0, bloom: [0.12, 0.4, 1.6], vig: 0.22, ca: 0.6, exposure: 1.0, tm: 0 },
    overlay(ctx, t, board) {
      watermark(ctx, { dark: true });
      section(ctx, '02 / Pulse Market', { dark: true });
      subs(ctx, ['Каждый', 'исход', 'события', 'имеет', 'цену'], 1, { col: C.ink, acc: C.t1, shade: false });
      grain(ctx, 0.06);
      if (board) tag(ctx, 'СТИЛЬ 2 · ОРАНЖЕВЫЙ СРЕЗ', true);
    },
  };
}

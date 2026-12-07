// Стиль 1 «ПУЛЬС»: светящаяся линия ЭКГ из логотипа идёт сквозь пространство и превращается в график цены.
// Фирменная фишка: одна непрерывная линия-пульс ведёт через весь ролик; удар пульса = смена сцены.
import { THREE, C, F, W, H, cv, plane, txt, rr, rng, watermark, section, subs, grain, tag } from './common.js';

export const ENGINE = { bg: '#07080A', fov: 28 };
const FLOOR = -1.05;

function pathPoints() {
  const pts = [], R = rng(11);
  const push = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
  const zOf = (x) => -13 * Math.pow(Math.max(0, (2 - x) / 18), 1.25); // хвост уходит вглубь
  // ровный пульс
  for (let x = -18; x < -4.2; x += 0.25) push(x, 0, zOf(x));
  // удар (форма знака)
  const EC = [[-1, 0], [-0.42, 0], [-0.27, -0.42], [-0.12, 0.3], [0.03, -0.72], [0.17, 0.6], [0.3, -0.12], [0.42, 0], [1, 0]];
  for (const [u, v] of EC) { const x = -3 + u * 1.25; push(x, -v * 1.85, zOf(x)); }
  // дальше пульс становится графиком цены: случайное блуждание к 64%
  let y = 0;
  const end = 5.2, yEnd = 1.32;
  for (let x = -1.6; x <= end + 1e-6; x += 0.16) {
    const k = (x + 1.6) / (end + 1.6);
    y += (yEnd * Math.pow(k, 0.9) - y) * 0.22 + (R() - 0.5) * 0.36 * (1 - k * 0.7);
    if (x > end - 0.2) y = yEnd;
    push(x, y, zOf(x));
  }
  return pts;
}

function tube(curve, n, r, colorFn) {
  const geo = new THREE.TubeGeometry(curve, n, r, 10, false);
  const col = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i <= n; i++) {
    const c = colorFn(i / n);
    for (let j = 0; j <= 10; j++) { const k = (i * 11 + j) * 3; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

export async function build(E) {
  const { scene, camera, renderer } = E;
  const or = new THREE.Color(C.or), hot = new THREE.Color('#FFB089');
  const pts = pathPoints(), head = pts[pts.length - 1];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const N = 1400;
  const lum = (u) => { const a = Math.pow(u, 1.6); return or.clone().multiplyScalar(0.25 + 3.4 * a).lerp(hot.clone().multiplyScalar(4), Math.pow(u, 30) * 0.6); };
  const core = new THREE.Mesh(tube(curve, N, 0.034, lum), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const halo = new THREE.Mesh(tube(curve, N, 0.14, (u) => or.clone().multiplyScalar(0.05 + 0.32 * Math.pow(u, 2))),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  scene.add(core, halo);
  // отражение линии в полу
  const refl = new THREE.Group(); refl.add(core.clone(), halo.clone());
  refl.scale.y = -1; refl.position.y = 2 * FLOOR; refl.children.forEach((m) => { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.22; });
  scene.add(refl);

  // пол-осциллограф: тонкая сетка, тёплое пятно под головой линии
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { head: { value: new THREE.Vector2(head.x, head.z) }, or: { value: or } },
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 wp; uniform vec2 head; uniform vec3 or;
      float grid(vec2 p, float s){ vec2 q = p / s; vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main(){
        float d = length(wp.xz - vec2(0., -2.));
        float fade = exp(-d * 0.075);
        float l = grid(wp.xz, 1.0) * 0.07 + grid(wp.xz, 5.0) * 0.08;
        float pool = exp(-length(wp.xz - head) * 0.55);
        vec3 c = vec3(0.012, 0.013, 0.016) + vec3(0.75, 0.78, 0.85) * l * fade + or * pool * 0.22;
        gl_FragColor = vec4(c, 0.86);
      }` }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.renderOrder = 2; scene.add(floor);

  // голова: яркая точка + свечение
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFE2D2').multiplyScalar(6), toneMapped: false }));
  dot.position.copy(head); scene.add(dot);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.235, 64), new THREE.MeshBasicMaterial({ color: or.clone().multiplyScalar(2.2), transparent: true, opacity: 0.9, toneMapped: false, side: THREE.DoubleSide }));
  ring.position.copy(head); scene.add(ring);
  const ring2 = ring.clone(); ring2.scale.setScalar(1.9); ring2.material = ring.material.clone(); ring2.material.opacity = 0.35; scene.add(ring2);

  // правая шкала вероятности (как ось графика на сайте): 0…100%
  const y0 = -0.6, y1 = 2.4, ax = 7.1;
  const axisC = cv(560, 1400), g = axisC.getContext('2d');
  const py = (p) => 1400 - 100 - (p / 100) * 1200;
  for (const p of [0, 20, 40, 60, 80, 100]) {
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, py(p) - 1, 60, 2);
    txt(g, `${p}%`, 84, py(p) + 12, { w: 500, size: 34, fam: F.text, col: 'rgba(200,202,210,.55)' });
  }
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, py(100), 2, py(0) - py(100));
  const axis = plane(axisC, renderer, 400, { emissive: true }); // 1200px = 3 ед.
  axis.position.set(ax + 0.7, (y0 + y1) / 2 + (1400 / 2 - (100 + 600)) / 400, head.z); scene.add(axis);
  // пунктир от головы к шкале
  const dashC = cv(1024, 16), dg = dashC.getContext('2d');
  for (let x = 0; x < 1024; x += 28) { dg.fillStyle = 'rgba(255,120,60,.9)'; dg.fillRect(x, 6, 14, 4); }
  const dash = plane(dashC, renderer, 1024 / (ax - head.x - 0.3), { emissive: true }); dash.material.color = new THREE.Color(1.6, 1.6, 1.6);
  dash.position.set((head.x + 0.3 + ax) / 2, head.y, head.z); scene.add(dash);

  // ценник у головы: стеклянная плашка «64¢»
  const pc = cv(620, 300), p2 = pc.getContext('2d');
  p2.fillStyle = 'rgba(20,21,25,.78)'; rr(p2, 4, 4, 612, 292, 44); p2.fill();
  p2.strokeStyle = 'rgba(255,77,0,.85)'; p2.lineWidth = 4; rr(p2, 4, 4, 612, 292, 44); p2.stroke();
  txt(p2, 'ЦЕНА ДА', 52, 88, { w: 500, size: 34, fam: F.text, col: C.t2, track: 0.08 });
  const wN = txt(p2, '64', 46, 246, { w: 700, size: 168, col: C.t1, track: -0.04 });
  txt(p2, '¢', 52 + wN, 246, { w: 600, size: 96, col: C.or });
  txt(p2, '= 64%', 572, 246, { w: 600, size: 64, col: C.t2, align: 'right' });
  const pill = plane(pc, renderer, 300, { emissive: true }); pill.material.color = new THREE.Color(0.92, 0.92, 0.92);
  pill.position.set(head.x - 0.15, head.y + 1.0, head.z + 0.05); scene.add(pill);

  // пыль в воздухе
  const R = rng(5), n = 700, pos = new Float32Array(n * 3), cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos.set([(R() - 0.5) * 34, FLOOR + R() * 6.5, -16 + R() * 18], i * 3);
    const c = (R() < 0.35 ? or.clone() : new THREE.Color('#9aa0b0')).multiplyScalar(0.35 + R() * 0.9); cols.set([c.r, c.g, c.b], i * 3);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })));

  camera.position.set(-1.2, 1.65, 15.5); camera.lookAt(1.2, 0.55, -1.5);
  ring.lookAt(camera.position); ring2.lookAt(camera.position); pill.lookAt(camera.position); axis.lookAt(camera.position.clone().setY(axis.position.y)); dash.lookAt(camera.position.clone().setY(dash.position.y));
  const focus = camera.position.distanceTo(head);

  return {
    post: { focus, aperture: 260, maxBlur: 16, bloom: [1.0, 0.62, 0.95], vig: 0.55, ca: 1.1, exposure: 1.0 },
    overlay(ctx, t, board) {
      watermark(ctx);
      section(ctx, '01 / Механика');
      txt(ctx, 'Цена —', 72, 250, { w: 700, size: 104, col: C.t1, track: -0.035 });
      txt(ctx, 'это вероятность', 72, 362, { w: 700, size: 104, col: C.or, track: -0.035 });
      subs(ctx, ['Контракт', 'стоит', '64', 'цента', '—', 'рынок', 'видит', 'шанс', '64%'], 8);
      grain(ctx, 0.07);
      if (board) tag(ctx, 'СТИЛЬ 1 · ПУЛЬС');
    },
  };
}

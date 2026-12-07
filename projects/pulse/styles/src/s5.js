// Стиль 5 «КОНТРАКТ»: предметная студия. Контракт — физическая фишка из чёрной керамики с оранжевым кантом,
// стоит на глянцевом полу в студийном свете, сзади оранжевая контровая подсветка и луч в дымке.
// Фирменная фишка: «фишка-контракт» — один предмет-маскот, который в каждом ролике показывает механику (цена, $1/$0, исход).
import { THREE, C, F, W, H, cv, tex, txt, rr, rng, watermark, section, subs, grain, tag } from './common.js';

export const ENGINE = { bg: '#0B0C0E', fov: 26 };
const FLOOR = -2.2;

function faceCanvases(big, small, hot) {
  const N = 1024, c = cv(N, N), g = c.getContext('2d'), e = cv(N, N), eg = e.getContext('2d');
  const rg = g.createRadialGradient(N * 0.42, N * 0.38, 40, N / 2, N / 2, N / 2);
  rg.addColorStop(0, hot ? '#232428' : '#1C1D21'); rg.addColorStop(1, '#0B0B0D');
  g.fillStyle = rg; g.fillRect(0, 0, N, N);
  eg.fillStyle = '#000'; eg.fillRect(0, 0, N, N);
  // гильош: тонкие концентрические кольца
  for (let r = 40; r < 500; r += 9) { g.strokeStyle = `rgba(255,255,255,${0.018 + (r % 45 === 4 ? 0.03 : 0)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(N / 2, N / 2, r, 0, 7); g.stroke(); }
  // внутренний кант
  const ring = (gg, col, w, r) => { gg.strokeStyle = col; gg.lineWidth = w; gg.beginPath(); gg.arc(N / 2, N / 2, r, 0, 7); gg.stroke(); };
  ring(g, 'rgba(255,255,255,.12)', 3, 455);
  if (hot) { ring(eg, '#FF4D00', 6, 455); }
  // знак ЭКГ над числом
  const ecg = (gg, col) => {
    gg.strokeStyle = col; gg.lineWidth = 12; gg.lineJoin = 'round'; gg.lineCap = 'round'; gg.beginPath();
    const P = [[-1, 0], [-0.42, 0], [-0.27, -0.42], [-0.12, 0.3], [0.03, -0.72], [0.17, 0.6], [0.3, -0.12], [0.42, 0], [1, 0]];
    P.forEach(([u, v], i) => { const x = N / 2 + u * 110, y = 250 + v * 70; i ? gg.lineTo(x, y) : gg.moveTo(x, y); }); gg.stroke();
  };
  ecg(g, hot ? '#FF4D00' : '#55575E'); if (hot) ecg(eg, '#FF4D00');
  txt(g, big, N / 2, 640, { w: 700, size: 330, col: hot ? '#D9DADF' : '#7B7D85', align: 'center', track: -0.04 });
  txt(g, small, N / 2, 780, { w: 600, size: 56, fam: F.disp, col: hot ? '#FF4D00' : '#6B6D75', align: 'center', track: 0.12 });
  if (hot) txt(eg, small, N / 2, 780, { w: 600, size: 56, fam: F.disp, col: '#FF4D00', align: 'center', track: 0.12 });
  return [c, e];
}

function chip(renderer, big, small, hot) {
  const R = 2.0, T = 0.34;
  const [fc, ec] = faceCanvases(big, small, hot);
  const fmap = tex(fc, renderer), emap = tex(ec, renderer);
  for (const t of [fmap, emap]) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; }
  const faceMat = new THREE.MeshPhysicalMaterial({ map: fmap, emissiveMap: emap, emissive: new THREE.Color(hot ? 1.4 : 0, hot ? 1.4 : 0, hot ? 1.4 : 0),
    roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9 });
  const sideMat = new THREE.MeshPhysicalMaterial({ color: '#0E0E10', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T, 128, 1), [sideMat, faceMat, faceMat]);
  body.rotation.x = Math.PI / 2; body.castShadow = true;
  const g = new THREE.Group(); g.add(body);
  // металлический кант по краю (оранжевый анодированный алюминий у «Да», графит у «Нет»)
  const rimMat = hot ? new THREE.MeshPhysicalMaterial({ color: '#FF4D00', metalness: 1, roughness: 0.5, envMapIntensity: 1.0, emissive: new THREE.Color(C.or), emissiveIntensity: 0.25 })
    : new THREE.MeshPhysicalMaterial({ color: '#3A3B40', metalness: 1, roughness: 0.5, envMapIntensity: 1.0 });
  for (const z of [T / 2, -T / 2]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R - 0.015, 0.05, 20, 160), rimMat); t.position.z = z; g.add(t); }
  return g;
}

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  scene.environment = env;
  const or = new THREE.Color(C.or);

  // циклорама: пол, плавно переходящий в стену
  const prof = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; prof.push([Math.sin(a) * 4, -Math.cos(a) * 4 + 4]); }
  const shape = new THREE.Shape(); shape.moveTo(-30, 0); prof.forEach(([z, y]) => shape.lineTo(-30, 0));
  const cyc = new THREE.Group();
  {
    const pts = [new THREE.Vector2(0.4, 0)]; for (const [z, y] of prof) pts.push(new THREE.Vector2(-z, y)); pts.push(new THREE.Vector2(-4, 22));
    const curve = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p.x, p.y)));
    const P = curve.getPoints(80), pos = [], idx = [];
    for (let i = 0; i < P.length; i++) for (const x of [-40, 40]) pos.push(x, P[i].y, P[i].x);
    for (let i = 0; i < P.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#0E0F12', side: THREE.DoubleSide }));
    m.position.set(0, FLOOR, -5.5); m.receiveShadow = true; cyc.add(m);
  }
  scene.add(cyc);

  // фишки
  const yes = chip(renderer, '$1', 'ЕСЛИ «ДА»', true), no = chip(renderer, '$0', 'ЕСЛИ «НЕТ»', false);
  yes.position.set(2.0, FLOOR + 2.02, 0.6); yes.rotation.set(0, -0.68, 0.0);
  no.position.set(5.9, FLOOR + 2.02, -3.0); no.rotation.set(0, -0.95, 0);
  scene.add(yes, no);
  // отражение фишек в глянцевом полу
  const refl = new THREE.Group();
  for (const c of [yes, no]) { const q = c.clone(); q.traverse((m) => { if (m.material) { const mm = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); (Array.isArray(mm) ? mm : [mm]).forEach((x) => { x.transparent = true; x.opacity = 0.2; }); m.material = mm; } }); refl.add(q); }
  refl.scale.y = -1; refl.position.y = 2 * FLOOR; scene.add(refl);
  const gloss = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { or: { value: or } },
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 wp; uniform vec3 or; void main(){ float d = length(wp.xz - vec2(3.0, -1.0));
      vec3 c = vec3(0.045, 0.047, 0.055) * exp(-d * 0.09) + or * exp(-length(wp.xz - vec2(3.6, -2.4)) * 0.6) * 0.06;
      gl_FragColor = vec4(c, mix(0.7, 0.98, smoothstep(1.0, 12.0, d))); }` }));
  gloss.rotation.x = -Math.PI / 2; gloss.position.set(0, FLOOR + 0.002, -1); scene.add(gloss);

  // свет: студийный софтбокс слева-сверху, оранжевая контра сзади справа
  const key = new THREE.SpotLight('#fff6ee', 140, 40, 0.42, 0.9, 2); key.position.set(-6, 7.5, 7); key.target.position.set(2.5, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0004; scene.add(key, key.target);
  const rim = new THREE.SpotLight(or, 650, 30, 0.5, 0.7, 2); rim.position.set(7.5, 5.5, -7); rim.target.position.set(2.2, 0, 0.5); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight('#9fb0ff', 0.25); fill.position.set(4, 2, 10); scene.add(fill);
  // луч света в дымке
  const bc = cv(256, 512), bg = bc.getContext('2d'), lg = bg.createLinearGradient(0, 0, 0, 512);
  lg.addColorStop(0, 'rgba(255,110,40,.0)'); lg.addColorStop(0.25, 'rgba(255,100,30,.55)'); lg.addColorStop(0.8, 'rgba(255,77,0,.12)'); lg.addColorStop(1, 'rgba(255,77,0,0)');
  bg.fillStyle = lg; bg.fillRect(0, 0, 256, 512);
  const hg = bg.createLinearGradient(0, 0, 256, 0); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(0.5, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,1)');
  bg.globalCompositeOperation = 'destination-out'; bg.fillStyle = hg; bg.fillRect(0, 0, 256, 512);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(5, 15), new THREE.MeshBasicMaterial({ map: tex(bc, renderer), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.5, side: THREE.DoubleSide }));
  beam.position.set(6.2, 4.8, -6.0); beam.rotation.set(0, -0.3, 0.42); scene.add(beam);
  // пылинки в луче
  const R = rng(8), n = 420, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const t = R(); pos.set([5.6 - t * 3.0 + (R() - 0.5) * 2.2, FLOOR + 0.5 + t * 6.5 + (R() - 0.5), -5 + (R() - 0.5) * 4 + t * 2], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.028, color: new THREE.Color('#ffc09a').multiplyScalar(1.3), transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })));

  camera.position.set(-1.6, 1.5, 17.5); camera.lookAt(1.3, -0.15, 0);
  const focus = camera.position.distanceTo(yes.position);
  return {
    post: { focus, aperture: 380, maxBlur: 15, bloom: [0.55, 0.5, 0.9], vig: 0.62, ca: 0.9, exposure: 1.0 },
    overlay(ctx, t, board) {
      watermark(ctx);
      section(ctx, '05 / Контракт');
      txt(ctx, '$1', 72, 290, { w: 700, size: 190, col: C.t1, track: -0.04 });
      txt(ctx, 'или $0', 72, 400, { w: 700, size: 96, col: C.or, track: -0.03 });
      subs(ctx, ['В', 'конце', 'каждый', 'контракт', 'стоит', '$1', 'или', '$0'], 3);
      grain(ctx, 0.06);
      if (board) tag(ctx, 'СТИЛЬ 5 · КОНТРАКТ');
    },
  };
}

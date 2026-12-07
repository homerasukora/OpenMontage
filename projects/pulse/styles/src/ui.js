// 2.5D-кирпичики: плоские слои интерфейса в пространстве, глянцевый пол с отражением, проекция 3D-точки в 2D-оверлей.
import { THREE, RoundedBoxGeometry, C, F, W, H, cv, tex, txt, rr } from './common.js';

export function panelBase(w, h, title, { glow = true } = {}) {
  const c = cv(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1B1C21'); gr.addColorStop(1, '#131418');
  g.fillStyle = gr; rr(g, 0, 0, w, h, 34); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, 33); g.stroke();
  if (glow) { const eg = g.createLinearGradient(0, 0, w, 0); eg.addColorStop(0, 'rgba(255,77,0,0)'); eg.addColorStop(0.5, 'rgba(255,110,40,.95)'); eg.addColorStop(1, 'rgba(255,77,0,0)'); g.fillStyle = eg; g.fillRect(60, 0, w - 120, 4); }
  if (title) { txt(g, '+', 44, 72, { w: 500, size: 34, fam: F.text, col: C.or }); txt(g, title, 78, 72, { w: 500, size: 30, fam: F.text, col: C.t2, track: 0.02 }); }
  return [c, g];
}

// плоский слой: canvas → плоскость (+ стеклянное тело, если body)
export function layer(scene, c, renderer, { x = 0, y = 0, z = 0, px = 200, body = false, thick = 0.1, bright = 0.92, opacity = 1 } = {}) {
  const w = c.width / px, h = c.height / px, grp = new THREE.Group();
  if (body) grp.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, thick, 5, Math.min(0.17, h / 2 - 0.01)),
    new THREE.MeshPhysicalMaterial({ color: '#101115', roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.5 })));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, opacity, toneMapped: false, alphaTest: 0.005 }));
  face.material.color = new THREE.Color(bright, bright, bright); face.position.z = body ? thick / 2 + 0.002 : 0;
  grp.add(face); grp.position.set(x, y, z); scene.add(grp);
  return grp;
}

// глянцевый тёмный пол: отражение объектов + тёплое пятно
export function glossFloor(scene, objs, { y = 0, center = [0, 0], warm = [0, -2], refl = 0.2, size = [80, 60] } = {}) {
  const or = new THREE.Color(C.or), r = new THREE.Group();
  for (const o of objs) {
    const q = o.clone();
    q.traverse((m) => { if (m.material) { const mm = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); (Array.isArray(mm) ? mm : [mm]).forEach((x) => { x.transparent = true; x.opacity = (x.opacity ?? 1) * refl; x.depthWrite = false; }); m.material = mm; } });
    r.add(q);
  }
  r.scale.y = -1; r.position.y = 2 * y; scene.add(r);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { or: { value: or }, c0: { value: new THREE.Vector2(...center) }, c1: { value: new THREE.Vector2(...warm) } },
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 wp; uniform vec3 or; uniform vec2 c0, c1;
      void main(){ float d = length(wp.xz - c0); vec3 c = vec3(0.012, 0.013, 0.016) + or * exp(-length(wp.xz - c1) * 0.3) * 0.06;
        gl_FragColor = vec4(c, mix(0.66, 0.97, smoothstep(2.0, 16.0, d))); }` }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = y + 0.001; scene.add(floor);
  return r;
}

// оранжевое зарево за сценой
export function glowPlane(scene, renderer, { x = 0, y = 0, z = -8, w = 26, h = 15, opacity = 0.7 } = {}) {
  const gc = cv(512, 512), gg = gc.getContext('2d'), rg = gg.createRadialGradient(256, 256, 0, 256, 256, 256);
  rg.addColorStop(0, 'rgba(255,90,20,.85)'); rg.addColorStop(0.35, 'rgba(255,77,0,.28)'); rg.addColorStop(1, 'rgba(255,77,0,0)');
  gg.fillStyle = rg; gg.fillRect(0, 0, 512, 512);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(gc, renderer), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity }));
  m.position.set(x, y, z); scene.add(m); return m;
}

// тонкие горизонтальные линии-разделители (как на сайте)
export function siteLines(scene, { z = -11, y0 = -2.6, n = 7, gap = 1.35, hi = 3 } = {}) {
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(0.06 + (i === hi ? 0.1 : 0)), toneMapped: false }));
    l.position.set(0, y0 + i * gap, z); scene.add(l);
  }
}

// 3D-точка → пиксели оверлея
export function toScreen(camera, v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }

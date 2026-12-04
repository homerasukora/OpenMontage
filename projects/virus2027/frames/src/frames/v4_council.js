// v4_council — THE COUNCIL: a long dark table seen low from its foot; eleven faceless suits, eyes barred;
// one overhead lamp, an orange sun-ring on the far wall. Signal layer: a consensus gauge, 9 of 11 lit.
import { THREE } from '../world.js';
import * as T from '../tex.js';
import { C, MONO, rng, text, finish, W, H, VERT } from '../brand.js';

const TAU = Math.PI * 2;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const TOP = 0.76;

function wallTex() {
  const w = 1024, h = 512, cv = T.canvas(w, h), g = cv.getContext('2d'), r = rng(4);
  g.fillStyle = '#16120f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '90,70,55'},${0.05 + r() * 0.08})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 6); }
  for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, 0, 5, h); g.fillStyle = 'rgba(120,95,70,.12)'; g.fillRect(x + 5, 0, 2, h); }
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 330, w, 4); g.fillStyle = 'rgba(120,95,70,.1)'; g.fillRect(0, 334, w, 2);
  return cv;
}
function ringCanvas() {
  const s = 1024, cv = T.canvas(s, s), g = cv.getContext('2d'), c = s / 2, R = 400;
  g.globalCompositeOperation = 'lighter';
  for (let i = 14; i >= 1; i--) { g.strokeStyle = `rgba(255,77,0,${0.028})`; g.lineWidth = i * 9; g.beginPath(); g.arc(c, c, R, 0, TAU); g.stroke(); }
  g.strokeStyle = 'rgba(255,90,20,.85)'; g.lineWidth = 7; g.beginPath(); g.arc(c, c, R, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,150,80,.7)'; g.lineWidth = 2.5; g.beginPath(); g.arc(c, c, R, 0, TAU); g.stroke();
  const gr = g.createRadialGradient(c, c, 0, c, c, R); gr.addColorStop(0, 'rgba(255,77,0,.10)'); gr.addColorStop(0.85, 'rgba(255,77,0,.05)'); gr.addColorStop(1, 'rgba(255,77,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill();
  return cv;
}

function figure(A, mats, { x, z, face, seed }) {
  const r = rng(seed), G = new THREE.Group(), sc = 0.95 + r() * 0.12;
  const add = (geo, mat, p, rot) => { const m = new THREE.Mesh(geo, mat); m.position.copy(p); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  // chair back
  add(new THREE.BoxGeometry(0.62, 1.35, 0.09), mats.chair, V(0, 0.95, -0.34));
  add(new THREE.BoxGeometry(0.58, 0.08, 0.55), mats.chair, V(0, 0.46, -0.05));
  // torso, shoulders, neck, head
  const torso = add(new THREE.CylinderGeometry(0.23, 0.19, 0.62, 24), mats.suit, V(0, TOP + 0.24, -0.08)); torso.scale.set(1, 1, 0.62);
  add(new THREE.CapsuleGeometry(0.1, 0.34, 6, 16), mats.suit, V(0, TOP + 0.52, -0.08), [0, 0, Math.PI / 2]);
  add(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 12), mats.skin, V(0, TOP + 0.64, -0.06));
  const head = add(new THREE.SphereGeometry(0.115, 24, 18), mats.skin, V(0, TOP + 0.79, -0.05)); head.scale.set(0.92, 1.22, 1.0);
  // shirt V + tie
  const sh = new THREE.Shape(); sh.moveTo(-0.075, 0.2); sh.lineTo(0.075, 0.2); sh.lineTo(0, -0.06); sh.closePath();
  const shirt = new THREE.Mesh(new THREE.ShapeGeometry(sh), mats.shirt); shirt.position.set(0, TOP + 0.36, 0.068); G.add(shirt);
  const tie = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.2), mats.bar); tie.position.set(0, TOP + 0.47, 0.071); G.add(tie);
  // eye bar
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.045, 0.05), mats.bar); bar.position.set(0, TOP + 0.81, 0.09); G.add(bar);
  // forearms on the table
  [-1, 1].forEach((s) => { const a = add(new THREE.CapsuleGeometry(0.06, 0.36, 6, 12), mats.suit, V(s * 0.17, TOP + 0.07, 0.2), [Math.PI / 2 - 0.15, 0, -s * 0.35]); a.scale.set(1, 1, 0.8);
    add(new THREE.SphereGeometry(0.045, 12, 10), mats.skin, V(s * 0.08, TOP + 0.04, 0.4)); });
  G.scale.setScalar(sc); G.position.set(x, 0, z); G.rotation.y = face; A.add(G);
  return G;
}

function drawGauge(h, G) {
  const gc = G.c, R = G.R, n = 11, lit = 9;
  h.save(); h.strokeStyle = 'rgba(242,242,244,.22)'; h.lineWidth = G.tk; h.beginPath(); h.arc(gc[0], gc[1], R, Math.PI, TAU); h.stroke();
  h.strokeStyle = 'rgba(242,242,244,.10)'; h.setLineDash([2, 8]); h.beginPath(); h.arc(gc[0], gc[1], R + G.d * 3.6, Math.PI, TAU); h.stroke(); h.restore();
  const ang = (i) => Math.PI + (i / (n - 1)) * Math.PI;
  h.strokeStyle = 'rgba(255,77,0,.75)'; h.lineWidth = G.tk * 1.7; h.beginPath(); h.arc(gc[0], gc[1], R, ang(0), ang(lit - 1)); h.stroke();
  for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI, l = (i % 4 ? 6 : 12) * G.d / 9, o = G.d * 1.3; h.strokeStyle = 'rgba(242,242,244,.28)'; h.lineWidth = G.tk;
    h.beginPath(); h.moveTo(gc[0] + Math.cos(a) * (R + o), gc[1] + Math.sin(a) * (R + o)); h.lineTo(gc[0] + Math.cos(a) * (R + o + l), gc[1] + Math.sin(a) * (R + o + l)); h.stroke(); }
  for (let i = 0; i < n; i++) {
    const a = ang(i), x = gc[0] + Math.cos(a) * R, y = gc[1] + Math.sin(a) * R, on = i < lit;
    if (on) { const g2 = h.createRadialGradient(x, y, 0, x, y, G.glow); g2.addColorStop(0, 'rgba(255,77,0,.45)'); g2.addColorStop(1, 'rgba(255,77,0,0)'); h.fillStyle = g2; h.beginPath(); h.arc(x, y, G.glow, 0, TAU); h.fill(); }
    h.fillStyle = on ? C.sig : '#55565c'; h.beginPath(); h.arc(x, y, on ? G.d : G.d2, 0, TAU); h.fill();
    if (!on) { h.strokeStyle = 'rgba(242,242,244,.35)'; h.lineWidth = G.tk; h.beginPath(); h.arc(x, y, G.d * 1.35, 0, TAU); h.stroke(); }
    text(h, String(i + 1).padStart(2, '0'), gc[0] + Math.cos(a) * (R + G.numOff), gc[1] + Math.sin(a) * (R + G.numOff) + G.num * 0.38, { f: MONO, size: G.num, ls: 2, color: on ? 'rgba(242,242,244,.7)' : C.t3, align: 'center', shadow: 'rgba(0,0,0,.9)', blur: 10 });
  }
  if (VERT) {
    text(h, 'CONSENSUS', gc[0], gc[1] - G.yr * 0.55 - 30, { f: MONO, w: 500, size: G.lab, ls: 8, color: C.t2, align: 'center', shadow: 'rgba(0,0,0,.9)', blur: 16 });
    text(h, '2027', gc[0], gc[1] + G.yr * 0.25, { size: G.yr, ls: 8, color: C.t1, align: 'center', shadow: 'rgba(0,0,0,.85)', blur: 26 });
    text(h, '9 / 11', gc[0], gc[1] + G.yr * 0.25 + 56, { f: MONO, w: 500, size: G.sub, ls: 6, color: C.sig2, align: 'center', shadow: 'rgba(0,0,0,.9)', blur: 16 });
  } else {
    text(h, 'CONSENSUS', gc[0], gc[1] - 4, { f: MONO, w: 500, size: G.lab, ls: 6, color: C.t2, align: 'center', shadow: 'rgba(0,0,0,.9)', blur: 14 });
    text(h, '9 / 11', gc[0], gc[1] + 26, { f: MONO, size: G.sub, ls: 4, color: C.sig2, align: 'center', shadow: 'rgba(0,0,0,.9)', blur: 14 });
    text(h, '2027', gc[0], 250, { size: G.yr, ls: 6, color: C.t1, align: 'center', shadow: 'rgba(0,0,0,.8)', blur: 20 });
  }
}

export default async function ({ out, gl, Wd }) {
  const A = Wd.A, cam = Wd.camera;
  A.children.filter((m) => m.isMesh && m.geometry?.parameters?.width === 72).forEach((m) => (m.visible = false));
  A.background = new THREE.Color('#030303');
  if (VERT) { cam.fov = 52; cam.updateProjectionMatrix(); cam.position.set(0, 3.0, 20.5); cam.up.set(0, 1, 0); cam.lookAt(0, 0.2, 0); }
  else { cam.fov = 30; cam.updateProjectionMatrix(); cam.position.set(0, 1.12, 21.5); cam.up.set(0, 1, 0); cam.lookAt(0, 2.05, 0); }
  cam.updateMatrixWorld(true);
  const toScreen = (p) => { const v = p.clone().project(cam); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]; };

  // room
  const wt = new THREE.CanvasTexture(wallTex()); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 1.5);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.95, bumpMap: wt, bumpScale: 0.6 }));
  wall.position.set(0, 5, 0); wall.receiveShadow = true; A.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 40), new THREE.MeshStandardMaterial({ color: '#0a0908', roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 15); floor.receiveShadow = true; A.add(floor);

  // table
  const tmat = new THREE.MeshPhysicalMaterial({ color: '#0b0a09', roughness: 0.55, metalness: 0.05, clearcoat: 0.15, clearcoatRoughness: 0.5, envMapIntensity: 0 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.07, 15), tmat); table.position.set(0, TOP - 0.035, 10.6); table.receiveShadow = table.castShadow = true; A.add(table);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 14.8), new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.6 })); apron.position.set(0, TOP - 0.16, 10.6); A.add(apron);
  // inlaid ring on the table (faint)
  const inl = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff4d00').multiplyScalar(0.18), transparent: true, opacity: 0.9 }));
  inl.rotation.x = -Math.PI / 2; inl.position.set(0, TOP + 0.002, 7.2); A.add(inl);

  // members
  const mats = {
    suit: new THREE.MeshStandardMaterial({ color: '#131315', roughness: 0.62 }),
    skin: new THREE.MeshStandardMaterial({ color: '#7a7068', roughness: 0.7 }),
    chair: new THREE.MeshStandardMaterial({ color: '#0d0b0a', roughness: 0.55 }),
    shirt: new THREE.MeshStandardMaterial({ color: '#8f8a83', roughness: 0.8 }),
    bar: new THREE.MeshBasicMaterial({ color: '#000000' }),
  };
  figure(A, mats, { x: 0, z: 2.55, face: 0, seed: 1 });
  [3.9, 6.6, 9.3, 12.0, 14.7].forEach((z, i) => {
    const t = i / 4;
    figure(A, mats, { x: -1.62, z, face: Math.PI / 2 + 0.35 + t * 0.35, seed: 10 + i });
    figure(A, mats, { x: 1.62, z, face: -Math.PI / 2 - 0.35 - t * 0.35, seed: 20 + i });
  });

  // light: one overhead lamp
  const LZ = VERT ? 11 : 8.2, LY = VERT ? 5.5 : 4.15;
  Wd.hemi.intensity = 0.09; Wd.hemi.color.set('#b08a6a');
  const k = Wd.key; k.color.set('#ffb27a'); k.intensity = 0.7; k.angle = 0.62; k.penumbra = 0.75; k.decay = 0;
  k.position.set(0, LY - 0.1, LZ); k.target.position.set(0, 0, LZ + 0.3); k.target.updateMatrixWorld();
  k.shadow.camera.near = 0.5; k.shadow.camera.far = 12; k.shadow.camera.updateProjectionMatrix();
  const ringC = VERT ? V(0, 4.2, 0.02) : V(0, 3.3, 0.02), RW = VERT ? 7 : 4.1;
  const glow = new THREE.PointLight('#ff4d00', 0.7, 6, 2); glow.position.set(0, ringC.y - 0.3, 0.9); A.add(glow);
  const rim = new THREE.DirectionalLight('#ff8a4a', 1.1); rim.position.set(0, 3.5, -4); rim.target.position.set(0, 1, 14); A.add(rim, rim.target);
  const fillL = new THREE.PointLight('#ff8a4a', 0.25, 6, 2); fillL.position.set(0, 1.4, 17); A.add(fillL);

  // lamp shade + cord
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.5, 0.36, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#0e0d0c', roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }));
  shade.position.set(0, LY, LZ); A.add(shade);
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.47, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc89a').multiplyScalar(0.8) }));
  bulb.rotation.x = Math.PI / 2; bulb.position.set(0, LY - 0.17, LZ); A.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 4, 6), new THREE.MeshBasicMaterial({ color: '#111' })); cord.position.set(0, LY + 2.1, LZ); A.add(cord);

  // volumetric cone (additive, thicker toward the axis)
  const coneH = LY - 0.17 - TOP;
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 1.85, coneH, 64, 16, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.); vV = normalize(-mv.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(abs(dot(vN, vV)), 2.2); float a = 0.0038 * f * (0.35 + 0.65 * vY) * smoothstep(0.0, 0.12, vY); gl_FragColor = vec4(vec3(1.0, 0.62, 0.36) * a, 1.0); }',
  }));
  cone.position.set(0, TOP + coneH / 2, LZ); A.add(cone);

  // dust motes in the cone
  const r = rng(77), N = 900, pos = new Float32Array(N * 3), al = new Float32Array(N), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = r(), y = TOP + 0.1 + t * (coneH - 0.2), rad = (0.47 + (1 - (y - TOP) / coneH) * 1.38) * Math.sqrt(r()) * 0.95, a = r() * TAU;
    pos.set([Math.cos(a) * rad, y, LZ + Math.sin(a) * rad], i * 3); al[i] = 0.25 + r() * 0.75; sz[i] = 0.006 + r() * r() * 0.02;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('al', new THREE.BufferAttribute(al, 1)); pg.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const projK = H / (2 * Math.tan((cam.fov * Math.PI) / 360));
  const motes = new THREE.Points(pg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { projK: { value: projK } },
    vertexShader: 'attribute float al; attribute float sz; uniform float projK; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); float s = sz * projK / -mv.z; float D = max(s, 1.4); vA = al * min(1.0, (s*s)/(D*D) * 1.6 + 0.25); gl_PointSize = D + 1.0; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = vA * smoothstep(1.0, 0.2, r) * 0.35; gl_FragColor = vec4(vec3(1.0, 0.78, 0.56) * a, 1.0); }',
  }));
  motes.frustumCulled = false; A.add(motes);

  // the sun-ring on the far wall
  const ring = Wd.canvasMesh(ringCanvas(), RW, { parent: A, order: 2 }); ring.position.copy(ringC);
  ring.material.depthTest = true;

  // soft reflection of the ring on the table (additive streak, fading toward the viewer)
  { const cv = T.canvas(256, 1024), g = cv.getContext('2d');
    const gy = g.createLinearGradient(0, 0, 0, 1024); gy.addColorStop(0, 'rgba(255,77,0,.55)'); gy.addColorStop(0.35, 'rgba(255,77,0,.22)'); gy.addColorStop(1, 'rgba(255,77,0,0)');
    g.fillStyle = gy; g.fillRect(0, 0, 256, 1024);
    g.globalCompositeOperation = 'destination-in'; const gx = g.createLinearGradient(0, 0, 256, 0);
    gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.2, 'rgba(0,0,0,.8)'); gx.addColorStop(0.35, 'rgba(0,0,0,.25)'); gx.addColorStop(0.65, 'rgba(0,0,0,.25)'); gx.addColorStop(0.8, 'rgba(0,0,0,.8)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gx; g.fillRect(0, 0, 256, 1024);
    const rf = Wd.canvasMesh(cv, 2.0, { parent: A, order: 3, alpha: 0.32 }); rf.material.blendDst = THREE.OneFactor; rf.material.depthTest = true;
    rf.rotation.x = -Math.PI / 2; rf.position.set(0, TOP + 0.004, 3.1 + 4.0); }

  // ── render the room ──
  const hp = toScreen(V(0, TOP + 0.8, 2.55));
  Wd.render({ focus: 19, aperture: 120, maxBlur: 18, tint: 0, vig: 0.62, ca: 0.7, exposure: 1.0, bloom: [0.22, 0.5, 1.1] });

  // ── signal layer: consensus gauge (2D, exact brand colour) ──
  const hud = T.canvas(W, H), h = hud.getContext('2d');
  const rs = toScreen(ringC), rEdge = toScreen(V(RW * 0.39, ringC.y, ringC.z));
  const G = VERT ? { c: [rs[0], rs[1]], R: (rEdge[0] - rs[0]) + 70, d: 15, d2: 12, glow: 52, num: 26, numOff: 52, tk: 1.6, lab: 30, sub: 28, yr: 150 }
    : { c: [960, 700], R: 470, d: 9, d2: 7.5, glow: 34, num: 13, numOff: 62, tk: 1.2, lab: 18, sub: 15, yr: 92 };
  drawGauge(h, G);
  console.warn('head', hp.map(Math.round), 'ring', rs.map(Math.round), 'R', Math.round(G.R));

  const comp = T.canvas(W, H), cg = comp.getContext('2d');
  cg.drawImage(gl, 0, 0, W, H); cg.drawImage(hud, 0, 0);
  finish(out, comp, VERT ? { caption: 'EVERY THEORY IS A PREDICTION', active: 4 } : { caption: 'EVERY CONSPIRACY THEORY IS A PREDICTION', active: 5 });
}

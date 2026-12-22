// Ganesha Pay News — three.js news graphics. Driver: window.setupScene(name) -> {dur, opaque}; window.renderAt(t) -> dataURL
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const VERT = new URLSearchParams(location.search).get('v') === '1';
const W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080; canvasEl0(); function canvasEl0() { const c = document.getElementById('c'); c.width = W; c.height = H; }
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const GOLD = 0xcfa54a, GOLD_HI = 0xe2c27a, CHAMP = 0xe6d6a8, EMER = 0x0f3d2e, EMER_HI = 0x34d399, RED = 0xe24a3c;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const eout = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
const eback = x => { x = clamp(x); const c = 1.70158 * 1.25; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const prog = (t, a, d) => clamp((t - a) / d);
const lerp = (a, b, k) => a + (b - a) * k;

await Promise.all([['assets/Manrope-ExtraBold.ttf', '800'], ['assets/Manrope-Bold.ttf', '700'], ['assets/Manrope-SemiBold.ttf', '600']].map(async ([u, w]) => {
  const ff = new FontFace('Manrope', `url(${u})`, { weight: w }); await ff.load(); document.fonts.add(ff); }));
const TTF = await new Promise(r => new TTFLoader().load('assets/Manrope-ExtraBold.ttf', j => r(new Font(j))));
const texLoader = new THREE.TextureLoader();
const loadTex = u => new Promise(r => texLoader.load(u, t => { t.colorSpace = THREE.SRGBColorSpace; r(t); }));

const mGold = (o = {}) => new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: .26, envMap: ENV, envMapIntensity: 1.4, ...o });
const mDark = (o = {}) => new THREE.MeshStandardMaterial({ color: 0x1b1f1d, metalness: .55, roughness: .45, envMap: ENV, envMapIntensity: .8, ...o });
const mGlow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });

// ---------- labels (camera-facing sprites) ----------
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function labelCanvas(lines, { plate = true, accent = '#cfa54a', pad = 34, gap = 10, align = 'left' } = {}) {
  // lines: [{t, size, w, c}]
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const ms = lines.map(l => { g.font = `${l.w || 800} ${l.size}px Manrope`; return g.measureText(l.t).width; });
  const wd = Math.ceil(Math.max(...ms) + pad * 2), ht = Math.ceil(lines.reduce((s, l) => s + l.size * 1.18, 0) + gap * (lines.length - 1) + pad * 1.6);
  c.width = wd; c.height = ht;
  if (plate) { rr(g, 2, 2, wd - 4, ht - 4, Math.min(28, ht / 3)); g.fillStyle = 'rgba(10,11,10,0.82)'; g.fill(); g.lineWidth = 3; g.strokeStyle = accent; g.stroke(); }
  let y = pad * .8;
  lines.forEach((l, i) => { g.font = `${l.w || 800} ${l.size}px Manrope`; g.fillStyle = l.c || '#f6f4ec'; g.textBaseline = 'top';
    const x = align === 'center' ? (wd - ms[i]) / 2 : pad; if (!plate) { g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 18; } g.fillText(l.t, x, y + l.size * .06); y += l.size * 1.18 + gap; });
  return c;
}
function label(lines, h, o = {}) {
  const c = labelCanvas(lines, o); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  sp.scale.set(h * c.width / c.height, h, 1); sp.renderOrder = 20; sp.userData.h = h; sp.userData.aspect = c.width / c.height;
  if (o.anchor) sp.center.set(...o.anchor); return sp;
}
function setLabel(sp, lines, o = {}) { const c = labelCanvas(lines, o); sp.material.map.dispose(); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; sp.material.map = tex; sp.material.needsUpdate = true; sp.scale.set(sp.userData.h * c.width / c.height, sp.userData.h, 1); }
const pop = (obj, k, base = 1) => { const s = Math.max(1e-4, eback(k) * base); obj.scale.setScalar(s); obj.visible = k > 0; };
const popSprite = (sp, k) => { const s = Math.max(1e-4, eback(k)); sp.scale.set(sp.userData.h * sp.userData.aspect * s, sp.userData.h * s, 1); sp.material.opacity = clamp(k * 2); sp.visible = k > 0; };

// ---------- scene base ----------
function bgTexture() {
  const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d');
  g.fillStyle = '#0a0b0a'; g.fillRect(0, 0, 1920, 1080);
  const rg = g.createRadialGradient(960, 500, 50, 960, 540, 1150); rg.addColorStop(0, 'rgba(24,96,72,0.95)'); rg.addColorStop(.45, 'rgba(15,61,46,0.55)'); rg.addColorStop(1, 'rgba(10,11,10,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 1920, 1080);
  g.strokeStyle = 'rgba(207,165,74,0.05)'; g.lineWidth = 1; for (let x = 0; x < 1920; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1080); g.stroke(); } for (let y = 20; y < 1080; y += 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(1920, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function base({ opaque = true, bloom = null, fov = 35 } = {}) {
  const scene = new THREE.Scene(); scene.environment = ENV;
  if (opaque) scene.background = bgTexture();
  const camera = new THREE.PerspectiveCamera(fov, W / H, .05, 200); scene.add(camera);
  scene.add(new THREE.AmbientLight(0xffffff, .35));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.2); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x5fe0b0, 1.2); rim.position.set(-4, 2, -3); scene.add(rim);
  let composer = null;
  if (bloom && opaque) {
    composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W, H);
    composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), ...bloom)); composer.addPass(new OutputPass());
  }
  renderer.setClearColor(0x000000, 0);
  return { scene, camera, composer };
}

// ---------- dotted world map ----------
let LANDTOPO = null;
async function landPoints(step, box = [-180, 180, -56, 80]) {
  if (!LANDTOPO) LANDTOPO = await (await fetch('node_modules/world-atlas/land-50m.json')).json();
  const land = topojson.feature(LANDTOPO, LANDTOPO.objects.land);
  const Wc = 4096, Hc = 2048; const c = document.createElement('canvas'); c.width = Wc; c.height = Hc; const g = c.getContext('2d');
  const proj = d3.geoEquirectangular().scale(Wc / (2 * Math.PI)).translate([Wc / 2, Hc / 2]);
  g.fillStyle = '#fff'; g.beginPath(); d3.geoPath(proj, g)(land); g.fill();
  const img = g.getImageData(0, 0, Wc, Hc).data; const pts = [];
  for (let lat = box[2]; lat <= box[3]; lat += step) for (let lon = box[0]; lon < box[1]; lon += step) {
    const x = Math.floor((lon + 180) / 360 * Wc), y = Math.floor((90 - lat) / 180 * Hc); if (img[(y * Wc + x) * 4] > 128) pts.push([lon, lat]);
  }
  return pts;
}
const MAPW = 8, MAPH = 4;
const ll = (lon, lat, y = 0) => new THREE.Vector3(lon / 180 * MAPW / 2, y, -lat / 90 * MAPH / 2);
function dotTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const rg = g.createRadialGradient(32, 32, 0, 32, 32, 30); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.6, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); return new THREE.CanvasTexture(c); }
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,240,200,1)'); rg.addColorStop(.25, 'rgba(226,194,122,.6)'); rg.addColorStop(1, 'rgba(226,194,122,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
function dots(pts, size, hot = [], fade = null) {
  const pos = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 4);
  const base = new THREE.Color(0xa39672), hi = new THREE.Color(CHAMP);
  pts.forEach(([lo, la], i) => { const v = ll(lo, la); pos.set([v.x, 0, v.z], i * 3);
    let k = 0; hot.forEach(([hl, ha, r]) => { const d = Math.hypot(lo - hl, la - ha); k = Math.max(k, clamp(1 - d / r)); });
    const c = base.clone().lerp(hi, k); let a = 1; if (fade) { const d = Math.hypot(lo - fade[0], (la - fade[1]) * 1.25); a = clamp(1 - (d - fade[2]) / (fade[3] - fade[2])); } col.set([c.r, c.g, c.b, a], i * 4); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotTex(), vertexColors: true, transparent: true, opacity: .9, depthWrite: false, alphaTest: .02, toneMapped: false }));
}
function pin(pos, h = .45, color = GOLD_HI) {
  const g = new THREE.Group(); g.position.copy(pos);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, h, 8), mGlow(color)); beam.position.y = h / 2; g.add(beam);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.032, 24, 16), mGlow(0xfff3d0)); head.position.y = h; g.add(head);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(.28); glow.position.y = h; g.add(glow);
  const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.05, .062, 64), mGlow(color, { transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .004; g.add(m); return m; });
  g.userData.update = (t, k = 1) => { g.scale.set(1, Math.max(1e-3, eout(k)), 1); rings.forEach((m, i) => { const p = ((t * .7 + i * .5) % 1); m.scale.setScalar(1 + p * 4); m.material.opacity = (1 - p) * .9 * k; }); glow.material.opacity = k; };
  return g;
}
function arc(A, B, hgt, r = .013) {
  const c1 = A.clone().lerp(B, .22); c1.y = hgt; const c2 = A.clone().lerp(B, .78); c2.y = hgt;
  const curve = new THREE.CubicBezierCurve3(A, c1, c2, B);
  const TS = 300, RS = 10; const geo = new THREE.TubeGeometry(curve, TS, r, RS, false);
  const mesh = new THREE.Mesh(geo, mGlow(GOLD_HI)); const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); head.scale.setScalar(.35);
  const grp = new THREE.Group(); grp.add(mesh); grp.add(head);
  grp.userData = { curve, update: p => { geo.setDrawRange(0, Math.floor(TS * clamp(p)) * RS * 6); head.position.copy(curve.getPoint(clamp(p))); head.visible = p > 0 && p < 1; } };
  return grp;
}
function roundedAlpha(w, h, r) { const c = document.createElement('canvas'); c.width = Math.round(w * 400); c.height = Math.round(h * 400); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; rr(g, 0, 0, c.width, c.height, r * 400); g.fill(); return new THREE.CanvasTexture(c); }
function photoPanel(tex, w, h) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + .05, h + .05), mGlow(GOLD_HI, { transparent: true, alphaMap: roundedAlpha(w + .05, h + .05, .07) })); g.add(frame);
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaMap: roundedAlpha(w, h, .06), toneMapped: false, color: 0xe8e8e8 })); ph.position.z = .002; g.add(ph);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(w + .14, h + .14), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .35, alphaMap: roundedAlpha(w + .14, h + .14, .1) })); sh.position.set(.05, -.06, -.02); g.add(sh);
  g.userData.mats = [frame.material, ph.material, sh.material]; return g;
}
function text3d(str, size, depth = .12) {
  const geo = new TextGeometry(str, { font: TTF, size, depth, curveSegments: 10, bevelEnabled: true, bevelThickness: .02, bevelSize: .012, bevelSegments: 4 });
  geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -depth / 2);
  return new THREE.Mesh(geo, [mGold({ roughness: .2 }), mGold({ color: 0xa8843a, roughness: .35 })]);
}
function sparkles(n, spread, color = GOLD_HI) {
  const pos = new Float32Array(n * 3), seed = []; for (let i = 0; i < n; i++) { seed.push([Math.random() * 2 - 1, Math.random(), Math.random() * 2 - 1, Math.random()]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: .05, map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color, toneMapped: false }));
  p.userData.update = t => { seed.forEach(([x, y, z, ph], i) => { const yy = ((y + t * .12 + ph) % 1); pos.set([x * spread[0], yy * spread[1], z * spread[2]], i * 3); }); geo.attributes.position.needsUpdate = true; };
  return p;
}


// ---------- export items (sector models) ----------
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function sectorItem(kind) {
  const g = new THREE.Group(); const std = (o) => new THREE.MeshStandardMaterial({ envMap: ENV, ...o });
  if (kind === 'Textiles') {             // fabric roll with a block-print pattern and a loose drape
    const tex = canvasTex(512, 256, (g2, w, h) => { g2.fillStyle = '#8c1d2c'; g2.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g2.fillStyle = y % 64 ? '#e0a23a' : '#f2c75c'; g2.fillRect(0, y + 12, w, 6); }
      for (let x = 16; x < w; x += 48) for (let y = 4; y < h; y += 32) { g2.fillStyle = '#f6e3b0'; g2.beginPath(); g2.ellipse(x + (y % 64 ? 24 : 0), y + 4, 7, 4, .6, 0, 7); g2.fill(); } });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 1);
    const cap = canvasTex(128, 128, (g2) => { g2.fillStyle = '#6e1422'; g2.fillRect(0, 0, 128, 128); g2.strokeStyle = '#e0a23a'; g2.lineWidth = 3; g2.beginPath(); for (let a = 0; a < 26; a += .2) { const r = 2 + a * 2.3; g2.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g2.stroke(); });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .3, 40), [std({ map: tex, roughness: .85 }), std({ map: cap, roughness: .8 }), std({ map: cap, roughness: .8 })]); roll.rotation.z = Math.PI / 2; g.add(roll);
    const dr = new THREE.Mesh(new THREE.PlaneGeometry(.3, .16, 12, 6), std({ map: tex, roughness: .85, side: THREE.DoubleSide })); const pa = dr.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setZ(i, Math.sin((y + .08) * 14) * .012 + (y + .08) * .25); } dr.geometry.computeVertexNormals(); dr.position.set(0, -.08, .07); dr.rotation.x = .25; g.add(dr);
  } else if (kind === 'Gems & jewellery') {   // cut gem + gold ring
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.09, 0), new THREE.MeshPhysicalMaterial({ color: 0x3ff0b8, metalness: 0, roughness: .02, envMap: ENV, envMapIntensity: 2.2, clearcoat: 1, flatShading: true, emissive: 0x0a5a40, emissiveIntensity: .35 }));
    gem.scale.set(1, 1.25, 1); gem.position.x = -.05; g.add(gem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.075, .016, 16, 48), mGold({ roughness: .18 })); ring.position.set(.1, -.03, 0); ring.rotation.set(.3, .6, 0); g.add(ring);
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(.025, 0), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, envMap: ENV, envMapIntensity: 2.5, flatShading: true })); st.position.set(.1, .05, 0); g.add(st);
  } else if (kind === 'Leather') {            // leather handbag
    const lt = std({ color: 0x7a4322, roughness: .55, metalness: .05 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(.28, .19, .1, 4, .03), lt); g.add(body);
    const flap = new THREE.Mesh(new RoundedBoxGeometry(.285, .08, .105, 3, .02), std({ color: 0x5e3118, roughness: .5 })); flap.position.y = .06; g.add(flap);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.075, .012, 10, 40, Math.PI), lt); hd.position.y = .095; g.add(hd);
    const cl = new THREE.Mesh(new RoundedBoxGeometry(.04, .03, .02, 2, .006), mGold()); cl.position.set(0, .03, .055); g.add(cl);
  } else if (kind === 'Toys') {               // ABC toy blocks
    const cols = ['#e24a3c', '#2f7de1', '#f2c23a']; const L = ['A', 'B', 'C'];
    const pos = [[-.055, -.045, 0], [.055, -.045, 0], [0, .065, 0]];
    L.forEach((ch, i) => { const tex = canvasTex(128, 128, (g2) => { g2.fillStyle = cols[i]; g2.fillRect(0, 0, 128, 128); g2.strokeStyle = '#fff6dc'; g2.lineWidth = 8; g2.strokeRect(8, 8, 112, 112); g2.fillStyle = '#fff6dc'; g2.font = '800 84px Manrope'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(ch, 64, 70); });
      const b = new THREE.Mesh(new RoundedBoxGeometry(.1, .1, .1, 3, .012), std({ map: tex, roughness: .45 })); b.position.set(...pos[i]); b.rotation.y = (i - 1) * .25; g.add(b); });
  } else if (kind === 'Seafood') {            // fish
    const sh = new THREE.Shape(); sh.moveTo(-.16, 0); sh.bezierCurveTo(-.1, .09, .06, .09, .11, .015); sh.lineTo(.19, .07); sh.lineTo(.17, 0); sh.lineTo(.19, -.07); sh.lineTo(.11, -.015); sh.bezierCurveTo(.06, -.09, -.1, -.09, -.16, 0);
    const fish = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelThickness: .018, bevelSize: .014, bevelSegments: 4, curveSegments: 24 }), std({ color: 0x9fc6d8, metalness: .85, roughness: .22, envMapIntensity: 1.6 }));
    fish.geometry.translate(0, 0, -.0175); g.add(fish);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.013, 12, 10), std({ color: 0x0a0b0a, roughness: .2 })); eye.position.set(-.11, .02, .04); g.add(eye);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(.03, .06, 3), std({ color: 0x7fa9bd, metalness: .8, roughness: .3 })); fin.position.set(-.01, .075, 0); g.add(fin);
  }
  return g;
}

// =================== scenes ===================
const IN = [79, 22], US = [-97, 38], VIZAG = [83.22, 17.69];
const S = {};

S.open = async () => {   // 3.1 s: dotted map, India→US arc, handshake photo panel
  const { scene, camera, composer } = base({ bloom: [.55, .45, .82], fov: 34 });
  const pts = await landPoints(.75); scene.add(dots(pts, .045, [[...IN, 14], [...US, 18]]));
  const A = ll(...IN), B = ll(...US); const ar = arc(A, B, 1.25); scene.add(ar);
  const pA = pin(A), pB = pin(B); scene.add(pA, pB);
  const panel = photoPanel(await loadTex('assets/handshake.jpg'), 1.55, 1.55 * 1604 / 2200); camera.add(panel);
  return { dur: 3.1, opaque: true, scene, camera, composer, update: t => {
    const k = ease(t / 3.1); camera.position.set(lerp(.3, 0, k), lerp(4.7, 4.1, k), lerp(4.6, 3.9, k)); camera.lookAt(lerp(.15, 0, k), 0, -.3);
    ar.userData.update(eout(prog(t, .05, 1.35))); pA.userData.update(t, prog(t, 0, .3)); pB.userData.update(t, prog(t, 1.05, .35));
    const q = eout(prog(t, 1.45, .6)); panel.position.set(0, lerp(-1.6, .17, q), -3.3); panel.rotation.set(lerp(.5, -.04, q), lerp(.25, 0, q), 0);
    panel.userData.mats.forEach((m, i) => m.opacity = (i === 2 ? .45 : 1) * clamp(q * 1.6)); panel.visible = q > 0;
  } };
};

S.trade = async () => {  // 12.36 s: sector items India→US, then $500 BN
  const { scene, camera, composer } = base({ bloom: [.38, .45, .9], fov: 34 });
  const pts = await landPoints(.6); const dm = dots(pts, .04, [[...IN, 14], [...US, 18]]); scene.add(dm);
  const A = ll(...IN), B = ll(...US); const ar = arc(A, B, 1.25); scene.add(ar);
  const pA = pin(A), pB = pin(B); scene.add(pA, pB);
  const sectors = [['Textiles', 1.35], ['Gems & jewellery', 2.45], ['Leather', 3.6], ['Toys', 4.3], ['Seafood', 4.95]];
  const boxes = sectors.map(([s]) => { const m = sectorItem(s); scene.add(m); return m; });
  const labs = sectors.map(([s]) => { const l = label([{ t: s, size: 64, c: '#f6f4ec' }], .2, { anchor: [.5, 0] }); scene.add(l); return l; });
  const mapGrp = [dm, ar, pA, pB];
  const big = text3d('$500 BN', .5, .15); scene.add(big);
  const sub = label([{ t: 'India–US trade a year by 2030', size: 60, w: 700, c: '#e6d6a8' }], .2, { plate: false, anchor: [.5, 1] }); scene.add(sub);
  const sp = sparkles(70, [4, 2.4, 1.5]); scene.add(sp);
  return { dur: 12.4, opaque: true, scene, camera, composer, update: t => {
    const k = ease(t / 7); const z = ease(prog(t, 6.9, 1.4));
    camera.position.set(lerp(lerp(.6, .1, k), 0, z), lerp(lerp(3.4, 3.0, k), 1.2, z), lerp(lerp(3.7, 3.3, k), 4.4, z)); camera.lookAt(lerp(.1, 0, z), lerp(0, 1.05, z), lerp(.2, -.2, z));
    ar.userData.update(eout(prog(t, 0, .8))); pA.userData.update(t, prog(t, 0, .3)); pB.userData.update(t, prog(t, .4, .3));
    sectors.forEach(([s, c], i) => { const b = boxes[i]; const pk = prog(t, c - .05, .45); const u = prog(t, c + .55, 2.3); b.visible = pk > 0 && u < 1;
      if (b.visible) {
        if (u <= 0) { b.position.set(A.x, .34, A.z); b.scale.setScalar(Math.max(1e-3, eback(pk) * 1.9)); b.rotation.set(.15, t * 1.6, 0); }
        else { const e = eout(u) * .97 + .015; const P = ar.userData.curve.getPointAt(e); const P0 = new THREE.Vector3(A.x, .34, A.z); const m = clamp(u * 4);
          b.position.copy(P0.clone().lerp(P, m)); b.scale.setScalar(lerp(1.9, 1.0, eout(u * 1.6))); b.rotation.set(.15, t * 1.6, 0); } }
      const l = labs[i]; const lk = prog(t, c - .05, .35); const nx = i < sectors.length - 1 ? sectors[i + 1][1] - .12 : c + 1.6; const lo = 1 - prog(t, Math.min(c + 1.6, nx), .18); popSprite(l, lk); l.material.opacity = clamp(lk * 2) * lo; l.position.set(A.x - .05, .62 + prog(t, c, 1.7) * .1, A.z); l.visible = lk > 0 && lo > 0; });
    const dimk = 1 - .75 * z; dm.material.opacity = .75 * dimk;
    const bk = prog(t, 8.05, .7); big.visible = bk > 0; big.scale.setScalar(Math.max(1e-3, eback(bk))); big.position.set(0, 1.25, .6); big.rotation.set(-.08, lerp(-.9, -.08, eout(bk)) + Math.sin(t * .6) * .04, 0);
    const sk = prog(t, 8.8, .5); sub.visible = sk > 0; sub.material.opacity = sk; sub.position.set(0, .82, .6);
    sp.visible = z > 0; sp.material.opacity = z * .8; sp.position.set(0, .2, .4); sp.userData.update(t);
  } };
};

S.factory = async () => {  // overlay 9.2 s, left side: factory → orders, jobs, signing pending
  const { scene, camera } = base({ opaque: false, fov: 30 });
  const G = new THREE.Group(); G.position.set(-1.35, -.1, 0); scene.add(G);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, .08, 72), new THREE.MeshStandardMaterial({ color: 0x0f3d2e, metalness: .35, roughness: .22, envMap: ENV, transparent: true, opacity: .93 })); G.add(plat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.35, .014, 12, 120), mGlow(GOLD_HI)); rim.rotation.x = Math.PI / 2; rim.position.y = .04; G.add(rim);
  const F = new THREE.Group(); F.position.set(-.25, .04, -.25); G.add(F);
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.05, .5, .62, 2, .02), mDark()); body.position.y = .25; F.add(body);
  for (let i = 0; i < 3; i++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.35, 0); sh.lineTo(.35, .22); sh.closePath();
    const r = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .62, bevelEnabled: false }), mGold({ roughness: .35 })); r.position.set(-.525 + i * .35, .5, -.31); F.add(r); }
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .55, 24), mDark()); ch.position.set(.38, .72, -.12); F.add(ch);
  const chr = new THREE.Mesh(new THREE.TorusGeometry(.065, .012, 8, 32), mGold()); chr.rotation.x = Math.PI / 2; chr.position.set(.38, .99, -.12); F.add(chr);
  for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(.16, .07, .01), mGlow(0x5ff0c0)); w.position.set(-.38 + i * .25, .3, .315); F.add(w); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(.18, .22, .01), mGlow(0xffe2a0)); door.position.set(.3, .11, .315); F.add(door);
  const boxes = []; const stack = [[.55, 0, .25], [.75, 0, .25], [.65, 0, .45], [.55, 1, .25], [.75, 1, .25], [.65, 1, .45], [.65, 2, .33]];
  stack.forEach(() => { const b = new THREE.Mesh(new RoundedBoxGeometry(.17, .15, .17, 2, .02), mGold({ color: 0xd9b25e, roughness: .4 })); G.add(b); boxes.push(b); });
  const people = []; const ppos = [[-.85, .45], [-.55, .7], [-.2, .85], [.15, .8], [-.95, .1], [.95, .7]];
  ppos.forEach(() => { const p = new THREE.Group(); const bd = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .14, 6, 16), new THREE.MeshStandardMaterial({ color: CHAMP, metalness: .3, roughness: .4, envMap: ENV })); bd.position.y = .14; p.add(bd);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.05, 20, 14), new THREE.MeshStandardMaterial({ color: CHAMP, metalness: .3, roughness: .4, envMap: ENV })); hd.position.y = .31; p.add(hd); G.add(p); people.push(p); });
  const doc = new THREE.Group(); const dc = document.createElement('canvas'); dc.width = 300; dc.height = 400; { const g = dc.getContext('2d'); g.fillStyle = '#f2efe6'; g.fillRect(0, 0, 300, 400); g.fillStyle = '#b9b2a0'; for (let i = 0; i < 9; i++) g.fillRect(36, 60 + i * 28, i === 8 ? 120 : 228, 9); g.fillStyle = '#cfa54a'; g.fillRect(36, 340, 150, 4); }
  const dtex = new THREE.CanvasTexture(dc); dtex.colorSpace = THREE.SRGBColorSpace;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(.42, .56), new THREE.MeshBasicMaterial({ map: dtex, toneMapped: false })); doc.add(paper);
  const pen = new THREE.Group(); const pb = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .34, 16), mGold()); pen.add(pb); const tip = new THREE.Mesh(new THREE.ConeGeometry(.016, .05, 16), mDark()); tip.position.y = -.195; tip.rotation.x = Math.PI; pen.add(tip); pen.rotation.z = .6; doc.add(pen);
  doc.position.set(1.0, .6, .95); G.add(doc);
  const L1 = label([{ t: 'More orders', size: 64 }], .19, { anchor: [.5, 0] }); L1.position.set(.65, .62, .3); G.add(L1);
  const L2 = label([{ t: 'More jobs', size: 64 }], .19, { anchor: [.5, 0] }); L2.position.set(-.55, .62, .75); G.add(L2);
  const L3 = label([{ t: 'Not signed yet', size: 64 }], .19, { anchor: [.5, 0] }); L3.position.set(1.12, 1.32, .95); G.add(L3);
  return { dur: 9.2, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 2.1, 6.4); camera.lookAt(0, .55, 0);
    const gin = eout(prog(t, 0, .6)); const gout = 1 - ease(prog(t, 8.9, .3)); G.scale.setScalar(Math.max(1e-3, gin * gout)); G.rotation.y = -.35 + Math.sin(t * .35) * .08 + (1 - gin) * .5; G.position.y = -.1 + Math.sin(t * .8) * .015;
    stack.forEach(([x, lvl, z], i) => { const k = prog(t, 1.45 + i * .13, .45); const b = boxes[i]; b.visible = k > 0; const k2 = eout(k);
      b.position.set(lerp(.1, x, k2), lerp(.11, .12 + lvl * .155, k2) + Math.sin(k * Math.PI) * .25, lerp(.1, z, k2)); b.rotation.y = (1 - k2) * 1.5; });
    ppos.forEach(([x, z], i) => { const p = people[i]; const k = prog(t, 3.55 + i * .1, .4); pop(p, k); p.position.set(x, .04, z); p.rotation.y = Math.sin(t * 2 + i) * .3; });
    const dk = prog(t, 5.5, .5); pop(doc, dk); doc.rotation.set(-.15, -.3, 0); pen.position.set(.08 + Math.sin(t * 5) * .05, -.12 + Math.cos(t * 7) * .015, .06);
    popSprite(L1, prog(t, 1.75, .35)); popSprite(L2, prog(t, 3.8, .35)); popSprite(L3, prog(t, 5.75, .35));
  } };
};

S.coins = async () => {  // 9.25 s: 1 US$ = ₹91.99 today vs ₹96.83 in May (coin stacks)
  const { scene, camera, composer } = base({ bloom: [.35, .4, .9], fov: 34 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 96), new THREE.MeshStandardMaterial({ color: 0x050d09, metalness: .85, roughness: .3, envMap: ENV, envMapIntensity: .22 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const fr = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.62, 128), mGlow(GOLD, { transparent: true, opacity: .5 })); fr.rotation.x = -Math.PI / 2; fr.position.y = .002; scene.add(fr);
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; { const g = cc.getContext('2d'); g.fillStyle = '#cfa54a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#8a6a2a'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = '#8a6a2a'; g.font = '800 150px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₹', 128, 136); }
  const ctex = new THREE.CanvasTexture(cc); ctex.colorSpace = THREE.SRGBColorSpace;
  const coinGeo = new THREE.CylinderGeometry(.42, .42, .026, 64);
  const mk = (col) => [mGold({ color: col }), mGold({ color: col, map: ctex, roughness: .3 }), mGold({ color: col })];
  const mkStack = (n, col, x) => { const m = new THREE.InstancedMesh(coinGeo, mk(col), n); m.position.x = x; scene.add(m); const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) { d.position.set(Math.sin(i * 1.7) * .005, .013 + i * .0272, Math.cos(i * 2.3) * .005); d.rotation.y = i * .7; d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.count = 0; m.frustumCulled = false; return m; };
  const R = mkStack(92, GOLD, .95), L = mkStack(97, 0xa08c62, -.95);
  const top = (n) => .026 + n * .0275;
  const lR = label([{ t: '₹0.00', size: 120 }, { t: 'Today', size: 50, w: 600, c: '#cfa54a' }], VERT ? .72 : .55, { anchor: [.5, 0], plate: false, align: 'center' }); scene.add(lR);
  const lL = label([{ t: '₹96.83', size: 120, c: '#cfc6b0' }, { t: 'May 2026', size: 50, w: 600, c: '#a8a08a' }], VERT ? .72 : .55, { anchor: [.5, 0], plate: false, align: 'center' }); scene.add(lL);
  const tag = label([{ t: '▲ Strongest since March', size: 58, c: '#5ff0c0' }], VERT ? .26 : .17, { anchor: [.5, 0], accent: '#34d399' }); scene.add(tag);
  const ttl = label([{ t: '1 US dollar =', size: 70 }], VERT ? .4 : .3, { anchor: [.5, 0], plate: false, align: 'center' }); scene.add(ttl);
  let lastShown = '';
  return { dur: 9.3, opaque: true, scene, camera, composer, update: t => {
    const k = ease(prog(t, 4.6, 2.2));
    if (VERT) { camera.fov = 52; camera.updateProjectionMatrix(); camera.position.set(lerp(.95, 0, k), lerp(2.2, 2.0, k), lerp(4.6, 6.2, k)); camera.lookAt(lerp(.95, 0, k), lerp(1.9, 1.75, k), 0); }
    else { camera.position.set(lerp(1.9, 0, k), lerp(2.3, 2.0, k), lerp(6.2, 7.6, k)); camera.lookAt(lerp(.95, 0, k), lerp(1.85, 1.55, k), 0); }
    const nR = Math.round(92 * eout(prog(t, .15, 2.3))); R.count = nR; R.instanceMatrix.needsUpdate = true;
    const nL = Math.round(97 * eout(prog(t, 6.0, 1.8))); L.count = nL;
    const vR = (91.99 * nR / 92).toFixed(2); if (vR !== lastShown) { setLabel(lR, [{ t: '₹' + vR, size: 120 }, { t: 'Today', size: 50, w: 600, c: '#cfa54a' }], { plate: false, align: 'center' }); lastShown = vR; }
    lR.position.set(.95, top(nR) + .12, 0); lR.visible = nR > 0;
    lL.position.set(-.95, top(nL) + .12, 0); popSprite(lL, prog(t, 7.4, .4));
    if (VERT) tag.position.set(.95, top(nR) + .85, 0); else tag.position.set(2.15, top(nR) - .3, 0); popSprite(tag, prog(t, 3.95, .35));
    ttl.position.set(0, VERT ? 3.75 : 3.3, 0); popSprite(ttl, prog(t, 5.0, .4));
  } };
};

S.behind = async () => {  // overlay 5.87 s: trade deal / foreign money / cheaper oil
  const { scene, camera } = base({ opaque: false, fov: 32 });
  const mk = () => { const g = new THREE.Group(); scene.add(g); return g; };
  const I1 = mk(), I2 = mk(), I3 = mk();
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(.42, .075, 24, 96), mGold()); r1.position.x = -.22; I1.add(r1);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(.42, .075, 24, 96), mGold({ color: GOLD_HI })); r2.position.x = .22; r2.rotation.y = Math.PI / 2; I1.add(r2);
  const bars = [.4, .65, .95].map((h, i) => { const b = new THREE.Mesh(new RoundedBoxGeometry(.24, 1, .24, 2, .02), new THREE.MeshStandardMaterial({ color: 0x1f8a63, metalness: .4, roughness: .25, envMap: ENV, emissive: 0x0b3d2a })); b.position.set(-.32 + i * .32, 0, 0); b.userData.h = h; I2.add(b); return b; });
  const arw = new THREE.Group(); const as = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .7, 16), mGold()); arw.add(as); const ah = new THREE.Mesh(new THREE.ConeGeometry(.12, .22, 24), mGold()); ah.position.y = .46; arw.add(ah); arw.position.set(.45, .2, .25); arw.rotation.z = -.5; I2.add(arw);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .95, 48), mDark({ color: 0x232826 })); I3.add(barrel);
  [-.3, 0, .3].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(.365, .022, 10, 64), mGold()); r.rotation.x = Math.PI / 2; r.position.y = y; I3.add(r); });
  const da = new THREE.Group(); const ds = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .5, 16), mGlow(0x5ff0c0)); da.add(ds); const dh = new THREE.Mesh(new THREE.ConeGeometry(.12, .22, 24), mGlow(0x5ff0c0)); dh.position.y = -.33; dh.rotation.x = Math.PI; da.add(dh); da.position.set(.58, .15, .2); I3.add(da);
  const xs = [-2.35, 0, 2.35]; const ys = [1.75, 0, -1.75]; const cues = [1.2, 2.5, 4.7];
  const labs = ['Trade deal', 'Foreign money', 'Cheaper oil'].map(s => { const l = label([{ t: s, size: 64 }], VERT ? .36 : .24, { anchor: [.5, 1] }); scene.add(l); return l; });
  return { dur: 5.9, opaque: false, scene, camera, update: t => {
    if (VERT) { camera.fov = 50; camera.updateProjectionMatrix(); camera.position.set(0, .3, 7.6); camera.lookAt(0, -.05, 0); } else { camera.position.set(0, .7, 7.2); camera.lookAt(0, .05, 0); }
    [I1, I2, I3].forEach((g, i) => { const k = prog(t, cues[i], .45); pop(g, k); const gx = VERT ? -.55 : xs[i], gy = VERT ? ys[i] + .1 : .15; g.position.set(gx, gy + Math.sin(t * 1.3 + i) * .04, 0); g.rotation.y = Math.sin(t * .7 + i) * .35;
      const l = labs[i]; if (VERT) { l.center.set(0, .5); l.position.set(.25, ys[i] + .1, 0); } else l.position.set(xs[i], -.75, 0); popSprite(l, prog(t, cues[i] + .1, .35)); });
    r1.rotation.z = t * .4; r2.rotation.x = t * .4;
    bars.forEach((b, i) => { const k = eout(prog(t, cues[1] + .15 + i * .1, .5)); b.scale.y = Math.max(.01, b.userData.h * k); b.position.y = -.5 + b.userData.h * k / 2; });
    da.position.y = .15 - ((t * .9) % 1) * .3;
  } };
};

S.chip = async () => {  // overlay 4.4 s, left side: AI chip on a glowing board
  const { scene, camera } = base({ opaque: false, fov: 30 });
  const G = new THREE.Group(); G.position.set(-1.75, 0, -.2); scene.add(G);
  const tc = document.createElement('canvas'); tc.width = tc.height = 512; { const g = tc.getContext('2d'); g.fillStyle = '#121614'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(207,165,74,.35)'; g.lineWidth = 2; for (let i = 24; i < 512; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    g.strokeStyle = '#cfa54a'; g.lineWidth = 10; rr(g, 30, 30, 452, 452, 30); g.stroke(); g.font = '800 230px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#34d399'; g.shadowBlur = 40; g.fillStyle = '#e2c27a'; g.fillText('AI', 256, 270); }
  const ttex = new THREE.CanvasTexture(tc); ttex.colorSpace = THREE.SRGBColorSpace;
  const chip = new THREE.Mesh(new RoundedBoxGeometry(1.3, .16, 1.3, 3, .03), [mDark(), mDark(), new THREE.MeshStandardMaterial({ map: ttex, metalness: .5, roughness: .35, envMap: ENV, emissiveMap: ttex, emissive: 0x6b5a30 }), mDark(), mDark(), mDark()]);
  chip.position.y = .12; G.add(chip);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, .14), mGold()); const o = -.52 + i * .13; const a = s * Math.PI / 2;
    const x = Math.cos(a) * .72, z = Math.sin(a) * .72; p.position.set(x + (s % 2 ? o : 0), .05, z + (s % 2 ? 0 : o)); p.rotation.y = s % 2 ? 0 : Math.PI / 2; G.add(p); }
  const board = new THREE.Mesh(new THREE.CircleGeometry(1.75, 96), new THREE.MeshStandardMaterial({ color: 0x0f3d2e, metalness: .3, roughness: .3, envMap: ENV, transparent: true, opacity: .9 })); board.rotation.x = -Math.PI / 2; G.add(board);
  const traces = []; const rnd = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1;
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const p0 = new THREE.Vector3(Math.cos(a) * .8, .012, Math.sin(a) * .8);
    const p1 = new THREE.Vector3(Math.cos(a) * (1.1 + Math.abs(rnd(i)) * .3), .012, Math.sin(a) * (1.1 + Math.abs(rnd(i)) * .3)); const p2 = p1.clone(); if (i % 2) p2.x += (p2.x > 0 ? .5 : -.5); else p2.z += (p2.z > 0 ? .45 : -.45);
    const path = new THREE.CurvePath(); path.add(new THREE.LineCurve3(p0, p1)); path.add(new THREE.LineCurve3(p1, p2));
    const m = new THREE.Mesh(new THREE.TubeGeometry(path, 40, .008, 6, false), mGlow(0x34d399, { transparent: true, opacity: .8 })); G.add(m);
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0x9fffe0 })); dot.scale.setScalar(.16); G.add(dot);
    traces.push({ path, m, dot, ph: Math.abs(rnd(i + 7)) }); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, .012, 8, 160), mGlow(GOLD_HI)); ring.rotation.x = Math.PI / 2; G.add(ring);
  return { dur: 4.4, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 3.1, 5.6); camera.lookAt(0, .1, 0);
    const k = eout(prog(t, 0, .6)); const ko = 1 - ease(prog(t, 4.1, .3)); G.scale.setScalar(Math.max(1e-3, k * ko * .85)); G.rotation.y = .5 + t * .12;
    chip.position.y = .12 + (1 - eout(prog(t, .1, .7))) * .6;
    traces.forEach(({ path, m, dot, ph }) => { const r = eout(prog(t, .5, .8)); m.material.opacity = .8 * r; const u = ((t * .45 + ph) % 1); dot.position.copy(path.getPointAt(u)); dot.material.opacity = r; });
  } };
};

S.donut = async () => {  // ~7.1 s: LTN Compute ownership 85.96% L&T / 14.04% Nvidia, ₹218.60 crore
  const { scene, camera, composer } = base({ bloom: [.18, .35, .96], fov: 34 });
  const sector = (a0, a1, rIn, rOut, d) => { const s = new THREE.Shape(); s.absarc(0, 0, rOut, a0, a1, false); s.absarc(0, 0, rIn, a1, a0, true); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 3, curveSegments: 120 }); g.rotateX(-Math.PI / 2); return g; };
  const nvA = .1404 * Math.PI * 2, ltA = .8596 * Math.PI * 2, gap = .03, a0 = -Math.PI * .28;
  const mL = mGold(), mN = new THREE.MeshStandardMaterial({ color: 0x1fae74, metalness: .55, roughness: .28, envMap: ENV, emissive: 0x06301f });
  const LT = new THREE.Mesh(new THREE.BufferGeometry(), mL); scene.add(LT); const NV = new THREE.Mesh(new THREE.BufferGeometry(), mN); scene.add(NV);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 96), new THREE.MeshStandardMaterial({ color: 0x08110d, metalness: .7, roughness: .35, envMap: ENV, envMapIntensity: .5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.01; scene.add(floor);
  const lL = label([{ t: 'L&T', size: 56, c: '#cfa54a' }, { t: '85.96%', size: 96 }], .5, { anchor: [.5, 0], plate: false, align: 'center' }); scene.add(lL);
  const lN = label([{ t: 'NVIDIA', size: 56, c: '#5ff0c0' }, { t: '14.04%', size: 96 }], .5, { anchor: [.5, 0], plate: false, align: 'center' }); scene.add(lN);
  const lM = label([{ t: '₹218.60 crore', size: 90, c: '#e2c27a' }], .3, { anchor: [.5, .5], accent: '#cfa54a' }); scene.add(lM);
  let lastL = -1, lastN = -1;
  return { dur: 7.2, opaque: true, scene, camera, composer, update: t => {
    camera.position.set(.2, lerp(4.5, 4.1, ease(t / 7.2)), lerp(6.0, 5.5, ease(t / 7.2))); camera.lookAt(.2, -.25, .3);
    const kL = eout(prog(t, .05, .75)), kN = eout(prog(t, .45, .5));
    const aL = Math.max(.01, ltA * kL), aN = Math.max(.01, nvA * kN);
    if (Math.abs(aL - lastL) > 1e-4) { LT.geometry.dispose(); LT.geometry = sector(a0 + nvA + gap, a0 + nvA + gap + aL - gap, 1.05, 1.9, .32); lastL = aL; }
    if (Math.abs(aN - lastN) > 1e-4) { NV.geometry.dispose(); NV.geometry = sector(a0, a0 + aN, 1.05, 1.9, .32); lastN = aN; }
    const po = eback(prog(t, .95, .5)); const mid = a0 + nvA / 2; NV.position.set(Math.cos(mid) * .35 * po, .12 * po, -Math.sin(mid) * .35 * po);
    NV.scale.y = 1 + po * .55; LT.visible = kL > 0; NV.visible = kN > 0;
    lL.position.set(-2.35, .5, -.3); popSprite(lL, prog(t, .9, .4));
    lN.position.set(Math.cos(mid) * 2.75, .5, -Math.sin(mid) * 2.3); popSprite(lN, prog(t, 1.15, .4));
    lM.position.set(.1, .05, 2.25); popSprite(lM, prog(t, 4.35, .4));
    scene.rotation.y = Math.sin(t * .3) * .05;
  } };
};

S.vizag = async () => {  // ~4.2 s: zoom to Visakhapatnam, pin, $15 BN AI hub
  const { scene, camera, composer } = base({ bloom: [.3, .4, .93], fov: 34 });
  const pts = await landPoints(.3, [40, 125, -12, 55]); scene.add(dots(pts, .02, [[...VIZAG, 4]], [VIZAG[0], VIZAG[1] + 4, 14, 30]));
  const V = ll(...VIZAG); const p = pin(V, .38); scene.add(p);
  const lab = label([{ t: 'GOOGLE AI HUB', size: 46, c: '#cfa54a' }, { t: '$15 billion', size: 92 }, { t: 'Visakhapatnam', size: 50, w: 700, c: '#e6d6a8' }], .3, { anchor: [0, .5] }); scene.add(lab);
  return { dur: 4.2, opaque: true, scene, camera, composer, update: t => {
    const k = ease(t / 4.2); camera.position.set(lerp(V.x - .1, V.x + .05, k), lerp(2.5, 1.8, k), lerp(V.z + 2.2, V.z + 1.6, k)); camera.lookAt(V.x + .15, .05, V.z - .05);
    p.userData.update(t, prog(t, .3, .5)); lab.position.set(V.x + .12, .32, V.z); popSprite(lab, prog(t, .7, .45));
  } };
};


S.rupee_mini = async () => {  // overlay 2.6 s: 1 US$ in rupees, May vs today
  const { scene, camera } = base({ opaque: false, fov: 30 });
  const G = new THREE.Group(); G.position.set(1.3, .42, 0); G.rotation.set(.04, -.22, 0); scene.add(G);
  const card = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.62, .05, 4, .08), new THREE.MeshStandardMaterial({ color: 0x0a0d0b, metalness: .3, roughness: .25, envMap: ENV, transparent: true, opacity: .86 })); G.add(card);
  const rim = new THREE.Mesh(new RoundedBoxGeometry(2.64, 1.66, .03, 4, .09), mGlow(GOLD, { transparent: true, opacity: .95 })); rim.position.z = -.02; G.add(rim);
  const grid = new THREE.Group(); [-.35, .05, .45].forEach(y => { const l = new THREE.Mesh(new THREE.BoxGeometry(2.1, .004, .004), mGlow(0x3a5a4c)); l.position.set(0, y - .1, .04); grid.add(l); }); G.add(grid);
  const P0 = new THREE.Vector3(-.82, .32, .06), P1 = new THREE.Vector3(.82, -.3, .06);
  const curve = new THREE.CubicBezierCurve3(P0, new THREE.Vector3(-.3, .3, .06), new THREE.Vector3(.3, -.28, .06), P1);
  const TS = 120, RS = 8; const lg = new THREE.TubeGeometry(curve, TS, .018, RS, false); const line = new THREE.Mesh(lg, mGlow(GOLD_HI)); G.add(line);
  const dotA = new THREE.Mesh(new THREE.SphereGeometry(.055, 24, 16), mGlow(0xbfb6a0)); dotA.position.copy(P0); G.add(dotA);
  const dotB = new THREE.Mesh(new THREE.SphereGeometry(.065, 24, 16), mGlow(0x5ff0c0)); dotB.position.copy(P1); G.add(dotB);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0x9fffe0 })); glow.scale.setScalar(.5); glow.position.copy(P1); G.add(glow);
  const ttl = label([{ t: '1 US dollar in rupees', size: 54, c: '#e6d6a8', w: 700 }], .17, { plate: false, anchor: [1, .5] }); ttl.position.set(1.15, .64, .06); G.add(ttl);
  const lA = label([{ t: 'May', size: 46, w: 600, c: '#a8a08a' }, { t: '₹96.83', size: 84, c: '#cfc6b0' }], .36, { plate: false, anchor: [0, 0] }); lA.position.set(-1.12, .4, .06); G.add(lA);
  const lB = label([{ t: 'Today', size: 46, w: 600, c: '#cfa54a' }, { t: '₹91.99', size: 92 }], .4, { plate: false, anchor: [1, 1] }); lB.position.set(1.12, -.4, .06); G.add(lB);
  const tag = label([{ t: '▲ Rupee stronger', size: 58, c: '#5ff0c0' }], .16, { anchor: [0, .5], accent: '#34d399' }); tag.position.set(-1.12, -.62, .06); G.add(tag);
  return { dur: 2.7, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 0, 6); camera.lookAt(0, 0, 0);
    const k = eback(prog(t, 0, .4)); G.scale.setScalar(Math.max(1e-3, k)); G.rotation.y = -.22 + Math.sin(t * .8) * .03;
    lg.setDrawRange(0, Math.floor(TS * eout(prog(t, .45, .8))) * RS * 6);
    pop(dotA, prog(t, .3, .3)); pop(dotB, prog(t, 1.2, .3)); glow.material.opacity = prog(t, 1.2, .3) * (.7 + .3 * Math.sin(t * 9));
    popSprite(ttl, prog(t, .2, .3)); popSprite(lA, prog(t, .35, .3)); popSprite(lB, prog(t, 1.25, .3)); popSprite(tag, prog(t, 1.55, .3));
  } };
};

S.comment = async () => {  // overlay 8.7 s (outro): 3D comment bubble with typing dots and small hearts
  const { scene, camera } = base({ opaque: false, fov: 30 });
  const G = new THREE.Group(); G.position.set(-.52, .72, 0); scene.add(G);
  const bub = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(-w * .12, -h / 2); s.lineTo(-w * .3, -h / 2 - h * .32); s.lineTo(-w * .02, -h / 2); s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .035, bevelSegments: 6, curveSegments: 24 }); g.translate(0, 0, -.04); return g; };
  const back = new THREE.Mesh(bub(.5, .34, .1), new THREE.MeshStandardMaterial({ color: 0x1f8a63, metalness: .4, roughness: .25, envMap: ENV, emissive: 0x0b3d2a })); back.position.set(.3, .2, -.2); back.scale.x = -1; G.add(back);
  const main = new THREE.Mesh(bub(.62, .42, .12), new THREE.MeshStandardMaterial({ color: GOLD_HI, metalness: .75, roughness: .32, envMap: ENV, envMapIntensity: 1.6, emissive: 0x3a2a08 })); G.add(main);
  const dots3 = [-.14, 0, .14].map(x => { const d = new THREE.Mesh(new THREE.SphereGeometry(.04, 20, 14), new THREE.MeshStandardMaterial({ color: 0x0a0b0a, metalness: .3, roughness: .3, envMap: ENV })); d.position.set(x, 0, .1); G.add(d); return d; });
  const hearts = [0, 1, 2].map(i => { const sp = label([{ t: '♥', size: 120, c: i === 1 ? '#5ff0c0' : '#e2c27a' }], .26, { plate: false, anchor: [.5, .5] }); G.add(sp); return sp; });
  return { dur: 8.7, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 0, 6); camera.lookAt(0, 0, 0);
    const k = prog(t, 3.0, .45), ko = 1 - ease(prog(t, 8.3, .3)); G.scale.setScalar(Math.max(1e-3, eback(k) * ko)); G.visible = k > 0;
    G.rotation.set(Math.sin(t * .9) * .06, -.35 + Math.sin(t * .7) * .12, Math.sin(t * 1.1) * .03); G.position.y = .7 + Math.sin(t * 1.4) * .03;
    dots3.forEach((d, i) => { const ph = (t * 2.2 - i * .22) % 1; d.position.y = Math.max(0, Math.sin(ph * Math.PI * 2)) * .05; });
    hearts.forEach((h, i) => { const u = ((t - 3.6 - i * .55) % 1.8) / 1.8; const on = t > 3.6 + i * .55; h.visible = on; h.position.set(.28 + i * .07, .25 + u * .45, .12); h.material.opacity = on ? Math.sin(u * Math.PI) : 0; });
  } };
};


S.points = async () => {  // overlay 8.2 s: gold "+15" points coin on the right side
  const { scene, camera } = base({ opaque: false, fov: 30 });
  const G = new THREE.Group(); G.position.set(1.78, .05, 0); scene.add(G);
  const face = canvasTex(512, 512, (g, w, h) => { const rg = g.createRadialGradient(220, 200, 20, 256, 256, 260); rg.addColorStop(0, '#f3d894'); rg.addColorStop(.6, '#cfa54a'); rg.addColorStop(1, '#9c7a33'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a6a2a'; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 228, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(256, 256, 200, 0, 7); g.stroke();
    g.fillStyle = '#6e531f'; g.font = '800 190px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+15', 256, 236); g.font = '800 54px Manrope'; g.fillText('POINTS', 256, 360); });
  face.center.set(.5, .5); face.rotation = Math.PI / 2;
  const rimTex = canvasTex(1024, 32, (g, w, h) => { g.fillStyle = '#b8903f'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2c27a'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h); });
  rimTex.wrapS = THREE.RepeatWrapping;
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .16, 96), [mGold({ map: rimTex, roughness: .3 }), mGold({ map: face, roughness: .22, color: 0xffffff }), mGold({ map: face, roughness: .22, color: 0xffffff })]);
  coin.rotation.x = Math.PI / 2; G.add(coin);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0xffe3a0 })); halo.scale.setScalar(3.4); halo.position.z = -.3; G.add(halo);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, .012, 8, 160), mGlow(GOLD_HI, { transparent: true })); G.add(ring);
  const sp = sparkles(60, [3.2, 2.8, 1.2]); sp.position.set(0, -1.4, 0); G.add(sp);
  return { dur: 8.2, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 0, 6); camera.lookAt(0, 0, 0);
    const k = prog(t, .05, .75); G.scale.setScalar(Math.max(1e-3, eback(k) * .8)); G.visible = k > 0;
    coin.rotation.set(Math.PI / 2, 0, 0); coin.rotateZ(0); G.rotation.y = (1 - eout(k)) * Math.PI * 3 + Math.sin(t * 1.2) * .28; G.rotation.x = Math.sin(t * .9) * .08;
    G.position.y = .05 + Math.sin(t * 1.6) * .05; halo.material.opacity = .55 + .2 * Math.sin(t * 3); ring.scale.setScalar(1 + ((t * .6) % 1) * .35); ring.material.opacity = 1 - ((t * .6) % 1);
    sp.userData.update(t); sp.material.opacity = clamp(k * 2) * .9;
  } };
};

// ---------- onboarding video (YouTube «How to Start Working in P2P Processing in 2027»): overlays beside Arnold ----------
// Cue times come from window.CUES (seconds, set by the driver before setupScene), duration from window.DUR.
const CU = (k, d) => (window.CUES && window.CUES[k] !== undefined ? window.CUES[k] : d);
const mEmer = (o = {}) => new THREE.MeshStandardMaterial({ color: 0x1f8a63, metalness: .4, roughness: .25, envMap: ENV, emissive: 0x0b3d2a, ...o });
const mRed = (o = {}) => new THREE.MeshStandardMaterial({ color: RED, metalness: .2, roughness: .35, envMap: ENV, emissive: 0x3a0a06, ...o });
function figure(mat) {
  const g = new THREE.Group(); const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 32, 20), mat); head.position.y = .44; g.add(head);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.15, .2, 8, 24), mat); body.position.y = .13; g.add(body); return g;
}
function bubbleGeo(w, h, r, flip = false) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(-w * .12, -h / 2); s.lineTo(-w * .3, -h / 2 - h * .32); s.lineTo(-w * .02, -h / 2); s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelThickness: .04, bevelSize: .035, bevelSegments: 6, curveSegments: 24 }); g.translate(0, 0, -.04); if (flip) g.scale(-1, 1, 1); return g;
}
function slab(w, h, d, tex, rim = true) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(.06, d * .45)), mDark({ color: 0x101211 })); g.add(b);
  if (rim) { const e = new THREE.Mesh(new RoundedBoxGeometry(w + .035, h + .035, d * .55, 4, .06), mGold()); e.position.z = -.004; g.add(e); }
  if (tex) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w * .9, h * .92), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true })); s.position.z = d / 2 + .003; g.add(s); g.userData.screen = s; }
  return g;
}
function coinMesh(txt, face1, face2, r = .3) {
  const face = canvasTex(256, 256, (g, w, h) => { const rg = g.createRadialGradient(110, 100, 10, 128, 128, 130); rg.addColorStop(0, face1); rg.addColorStop(1, face2); g.fillStyle = rg; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = 'rgba(10,11,10,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${txt.length > 2 ? 62 : 120}px Manrope`; g.fillText(txt, 128, 134); });
  face.center.set(.5, .5); face.rotation = Math.PI / 2;
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .22, 64), [mGold({ roughness: .3 }), mGold({ map: face, color: 0xffffff }), mGold({ map: face, color: 0xffffff })]);
}
function arrowMesh(len = .9, r = .06, mat = mGold()) {
  const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 24), mat); g.add(s);
  const h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, r * 4, 32), mat); h.position.y = len / 2 + r * 2; g.add(h); return g;
}
function xMark(size = .5, mat = mRed()) {
  const g = new THREE.Group(); [1, -1].forEach(sg => { const b = new THREE.Mesh(new RoundedBoxGeometry(size, size * .2, size * .2, 3, size * .08), mat); b.rotation.z = sg * Math.PI / 4; g.add(b); }); return g;
}
function checkMark(size = .3, mat = mGold()) {
  const g = new THREE.Group(); const a = new THREE.Mesh(new RoundedBoxGeometry(size * .45, size * .16, size * .16, 3, size * .06), mat); a.rotation.z = -Math.PI / 4; a.position.set(-size * .2, -size * .05, 0); g.add(a);
  const b = new THREE.Mesh(new RoundedBoxGeometry(size * .85, size * .16, size * .16, 3, size * .06), mat); b.rotation.z = Math.PI / 4; b.position.set(size * .14, size * .12, 0); g.add(b); return g;
}
function planeMesh(mat = mGold()) {   // paper plane (Telegram-like), built from two thin wings
  const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.9, .32); sh.lineTo(.26, .02); sh.lineTo(.9, .32); sh.lineTo(.12, -.24); sh.lineTo(0, 0);
  const w1 = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 }), mat); g.add(w1);
  const w2 = w1.clone(); w2.rotation.x = .55; w2.material = mGold({ color: 0xa8843a }); g.add(w2); g.children.forEach(c => c.position.x = -.45); return g;
}
const stageK = (t, a, b, din = .45, dout = .3) => eback(prog(t, a, din)) * (1 - ease(prog(t, b - dout, dout)));
function showStage(obj, lab, t, a, b) {
  const k = Math.max(0, stageK(t, a, b)); obj.scale.setScalar(Math.max(1e-4, k)); obj.visible = k > .001;
  if (lab) { const kl = prog(t, a + .12, .35) * (1 - ease(prog(t, b - .3, .3))); popSprite(lab, kl); }
}
const LBL = (s, h = .22) => label(s.split('|').map(t => ({ t, size: 60 })), h * s.split('|').length * .86, { anchor: [0, 1] });

S.onb_pains = async () => {   // p01: exchange P2P → on your own → fake screenshots → disputes → nobody to call
  const { scene, camera } = base({ opaque: false, fov: 30 }); const D = window.DUR || 7.8;
  const root = new THREE.Group(); root.position.set(-1.95, .22, 0); root.scale.setScalar(1.15); scene.add(root);
  const c = [CU('ex', .25), CU('alone', 1.69), CU('fake', 3.07), CU('disp', 4.53), CU('nobody', 5.53), D - .05];
  const ST = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); root.add(g); return g; });
  // 0 · exchange P2P: ₹ and USDT coins swapping around a ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.52, .014, 10, 160), mGlow(GOLD_HI, { transparent: true, opacity: .7 })); ST[0].add(ring);
  const cA = coinMesh('₹', '#f3d894', '#b8903f'), cB = coinMesh('USDT', '#5ff0c0', '#1f8a63'); ST[0].add(cA, cB);
  const arA = new THREE.Mesh(new THREE.ConeGeometry(.07, .16, 24), mGold()), arB = arA.clone(); ST[0].add(arA, arB);
  // 1 · on your own: lone figure in a spotlight
  const fig = figure(mGold()); fig.position.y = -.32; ST[1].add(fig);
  const floor = new THREE.Mesh(new THREE.TorusGeometry(.42, .012, 8, 128), mGlow(GOLD_HI, { transparent: true })); floor.rotation.x = Math.PI / 2; floor.position.y = -.34; ST[1].add(floor);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(.45, 1.4, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe7a8, transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  beam.position.y = .38; ST[1].add(beam);
  // 2 · fake payment screenshot with a FAKE stamp
  const rec = canvasTex(360, 640, (g, w, h) => { g.fillStyle = '#f5f7f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f8a63'; g.beginPath(); g.arc(w / 2, 150, 58, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2 - 26, 150); g.lineTo(w / 2 - 6, 172); g.lineTo(w / 2 + 30, 128); g.stroke();
    g.fillStyle = '#1d2433'; g.textAlign = 'center'; g.font = '800 30px Manrope'; g.fillText('Payment successful', w / 2, 260); g.font = '800 58px Manrope'; g.fillText('₹25,000', w / 2, 340);
    g.fillStyle = '#7a8292'; g.font = '700 22px Manrope'; g.fillText('UPI ref 4021 •••• 77', w / 2, 400); g.fillText('Paid to: P2P seller', w / 2, 436);
    g.fillStyle = '#e3e7ee'; g.fillRect(40, 480, w - 80, 2); g.fillRect(40, 530, w - 140, 14); g.fillRect(40, 560, w - 190, 14); });
  const phone = slab(.6, 1.06, .07, rec); ST[2].add(phone);
  const stampTex = canvasTex(400, 170, (g, w, h) => { g.strokeStyle = '#e24a3c'; g.lineWidth = 14; rr(g, 10, 10, w - 20, h - 20, 22); g.stroke(); g.fillStyle = '#e24a3c'; g.font = '800 104px Manrope'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FAKE', w / 2, h / 2 + 4); });
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(.62, .26), new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, toneMapped: false, depthTest: false })); stamp.renderOrder = 10; stamp.rotation.z = .32; stamp.position.set(.03, -.06, .08); ST[2].add(stamp);
  // 3 · dispute: two bubbles pushing each other
  const b1 = new THREE.Mesh(bubbleGeo(.56, .38, .11), mGold({ color: GOLD_HI, roughness: .3 })), b2 = new THREE.Mesh(bubbleGeo(.56, .38, .11, true), mEmer()); ST[3].add(b1, b2);
  const ex1 = label([{ t: '!', size: 150, c: '#0a0b0a' }], .26, { plate: false, anchor: [.5, .5] }), ex2 = label([{ t: '?', size: 150, c: '#e6d6a8' }], .24, { plate: false, anchor: [.5, .5] }); ST[3].add(ex1, ex2);
  const spark = sparkles(36, [.5, .6, .3], 0xfff0c8); ST[3].add(spark);
  // 4 · nobody to call: ringing handset, ripples, then a red X
  const hs = new THREE.Group(); ST[4].add(hs);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .5, 8, 24), mGold()); grip.rotation.z = Math.PI / 2; hs.add(grip);
  [-1, 1].forEach(sg => { const cup = new THREE.Mesh(new RoundedBoxGeometry(.2, .16, .14, 3, .05), mGold({ color: GOLD_HI })); cup.position.set(sg * .32, -.09, 0); cup.rotation.z = sg * .5; hs.add(cup); });
  const rips = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(.4, .01, 8, 128), mGlow(GOLD_HI, { transparent: true })); ST[4].add(r); return r; });
  const xm = xMark(.42); xm.position.set(.3, .26, .2); ST[4].add(xm);
  const labs = ['Exchange P2P', 'On your own', 'Fake payment|screenshots', 'Disputes', 'Nobody to call'].map(s => { const l = LBL(s); l.visible = false; return l; });   // captions are drawn in 2D by the renderer
  return { dur: D, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 0, 6); camera.lookAt(0, 0, 0);
    ST.forEach((g, i) => showStage(g, labs[i], t, c[i], c[i + 1]));
    root.rotation.y = .22 + Math.sin(t * .6) * .08; root.position.y = .26 + Math.sin(t * 1.3) * .025;
    const a = t * 1.6; cA.position.set(Math.cos(a) * .52, Math.sin(a) * .52, 0); cB.position.set(-Math.cos(a) * .52, -Math.sin(a) * .52, 0);
    cA.rotation.set(Math.PI / 2, 0, 0); cB.rotation.set(Math.PI / 2, 0, 0); cA.rotateZ(Math.sin(t * 2) * .3); cB.rotateZ(-Math.sin(t * 2) * .3);
    arA.position.set(Math.cos(a + 1.57) * .52, Math.sin(a + 1.57) * .52, 0); arA.rotation.z = a + Math.PI; arB.position.set(-arA.position.x, -arA.position.y, 0); arB.rotation.z = a;
    floor.material.opacity = .5 + .3 * Math.sin(t * 3); fig.rotation.y = Math.sin(t * .8) * .4;
    phone.rotation.y = -.25 + Math.sin(t * .9) * .08;
    const ks = prog(t, c[2] + .55, .22); stamp.visible = ks > 0 && ST[2].visible; stamp.scale.setScalar(lerp(2.2, 1, eout(ks))); stamp.material.opacity = clamp(ks * 3);
    phone.position.x = ks > 0 && ks < 1 ? Math.sin(ks * 40) * .015 : 0;
    const push = Math.sin((t - c[3]) * 7) * .5 + .5; b1.position.set(-.2 - push * .05, .12, 0); b2.position.set(.2 + push * .05, -.16, .05); b1.rotation.z = .08 + push * .06; b2.rotation.z = -.08 - push * .06;
    ex1.position.set(b1.position.x, b1.position.y + .02, .14); ex2.position.set(b2.position.x, b2.position.y + .02, .14); spark.userData.update(t); spark.position.set(0, -.3, 0);
    hs.rotation.z = Math.sin(t * 28) * .12 * (t < c[4] + 1.0 ? 1 : 0); hs.position.y = -.05;
    rips.forEach((r, i) => { const u = ((t - c[4]) * .9 + i / 3) % 1; r.scale.setScalar(.6 + u * .9); r.material.opacity = (1 - u) * .8 * (t < c[4] + 1.1 ? 1 : 0); });
    const kx = prog(t, c[4] + 1.0, .3); xm.visible = kx > 0 && ST[4].visible; xm.scale.setScalar(Math.max(1e-4, eback(kx)));
  } };
};

S.onb_path = async () => {   // p02: not alone → step-by-step training → team on Telegram 24/7 → the path
  const { scene, camera } = base({ opaque: false, fov: 30 }); const D = window.DUR || 8.0;
  const root = new THREE.Group(); root.position.set(-1.95, .2, 0); root.scale.setScalar(1.15); scene.add(root);
  const c = [CU('here', 0.0), CU('training', 2.5), CU('telegram', 4.6), CU('path', 6.88), D - .05];
  const ST = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); root.add(g); return g; });
  // 0 · not alone: trader + team member, linked
  const f1 = figure(mGold()); f1.position.set(-.33, -.32, 0); const f2 = figure(mEmer()); f2.position.set(.33, -.32, 0); ST[0].add(f1, f2);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .02, 32), mGold({ color: GOLD_HI })); badge.rotation.x = Math.PI / 2; badge.position.set(.33, -.15, .16); ST[0].add(badge);
  const linkCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.33, .25, 0), new THREE.Vector3(0, .62, 0), new THREE.Vector3(.33, .25, 0));
  const link = new THREE.Mesh(new THREE.TubeGeometry(linkCurve, 40, .012, 8), mGlow(GOLD_HI)); ST[0].add(link);
  // 1 · step-by-step: stairs build up, a dot climbs
  const steps = [0, 1, 2, 3, 4].map(i => { const b = new THREE.Mesh(new RoundedBoxGeometry(.24, .14 + i * .14, .4, 3, .03), i % 2 ? mEmer() : mDark({ color: 0x1b1f1d })); b.position.set(-.5 + i * .25, -.55 + (.14 + i * .14) / 2, 0); ST[1].add(b);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(.25, .025, .41, 2, .01), mGold()); cap.position.set(b.position.x, -.55 + .14 + i * .14, 0); ST[1].add(cap); b.userData.cap = cap; return b; });
  const climber = new THREE.Mesh(new THREE.SphereGeometry(.07, 32, 20), mGlow(0xfff0c8)); ST[1].add(climber);
  // 2 · Telegram 24/7: plane orbiting "24/7"
  const t247 = text3d('24/7', .26, .1); ST[2].add(t247);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(.62, .01, 8, 160), mGlow(GOLD_HI, { transparent: true, opacity: .55 })); orbit.rotation.x = 1.25; ST[2].add(orbit);
  const plane = planeMesh(); plane.scale.setScalar(.42); ST[2].add(plane);
  // 3 · the path: a glowing line drawn towards the screen
  const pathCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-.65, -.5, 0), new THREE.Vector3(-.3, -.05, .15), new THREE.Vector3(.15, .2, 0), new THREE.Vector3(.6, .55, -.1)]);
  const pathGeo = new THREE.TubeGeometry(pathCurve, 120, .045, 12); const pathMesh = new THREE.Mesh(pathGeo, mGlow(GOLD_HI)); ST[3].add(pathMesh);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 16), mGlow(0xfff0c8)); ST[3].add(head);
  const nodes = [0, .33, .66, 1].map(u => { const n = new THREE.Mesh(new THREE.TorusGeometry(.1, .022, 8, 40), mGold()); n.position.copy(pathCurve.getPoint(u)); ST[3].add(n); return n; });
  const labs = ['Not alone', 'Step-by-step|training', 'Team on|Telegram 24/7', 'Your path'].map(s => { const l = LBL(s); l.visible = false; return l; });   // captions are drawn in 2D by the renderer
  return { dur: D, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 0, 6); camera.lookAt(0, 0, 0);
    ST.forEach((g, i) => showStage(g, labs[i], t, c[i], c[i + 1]));
    root.rotation.y = .3 + Math.sin(t * .6) * .08; root.position.y = .26 + Math.sin(t * 1.2) * .025;
    f1.rotation.y = Math.sin(t * 1.1) * .3; f2.rotation.y = -Math.sin(t * 1.1) * .3; badge.rotation.z = t * 2;
    steps.forEach((b, i) => { const k = eout(prog(t, c[1] + .15 + i * .14, .3)); b.scale.y = Math.max(.01, k); b.position.y = -.55 + (.14 + i * .14) * k / 2; b.userData.cap.position.y = -.55 + (.14 + i * .14) * k; b.userData.cap.visible = k > .05; });
    const u = clamp((t - c[1] - .7) / 1.4) * 4.999; const si = Math.floor(u), fr = u - si;
    climber.position.set(-.5 + si * .25 + fr * .25, -.55 + .14 + si * .14 + .07 + Math.sin(fr * Math.PI) * .18 + fr * .14, 0); climber.visible = t > c[1] + .6;
    t247.rotation.y = Math.sin(t * 1.1) * .4; const pa = (t - c[2]) * 2.2; plane.position.set(Math.cos(pa) * .62, Math.sin(pa) * .62 * Math.cos(1.25), Math.sin(pa) * .62 * Math.sin(1.25));
    plane.rotation.set(0, 0, pa + Math.PI / 2 + .3);
    const dp = clamp((t - c[3]) / .9); pathMesh.geometry.setDrawRange(0, Math.floor(pathGeo.index.count * dp / 6) * 6); head.position.copy(pathCurve.getPoint(Math.max(.001, dp)));
    nodes.forEach((n, i) => { const k = prog(t, c[3] + i * .25, .3); n.scale.setScalar(Math.max(1e-4, eback(k))); n.rotation.y = t * 2; });
  } };
};

S.onb_ready = async () => {   // p12: by your first shift you know — the rules, the dashboard, who to message
  const { scene, camera } = base({ opaque: false, fov: 30 }); const D = window.DUR || 6.1;
  const root = new THREE.Group(); root.position.set(-1.98, .12, 0); root.scale.setScalar(1.06); scene.add(root);
  const c = [CU('rules', 2.0), CU('dash', 2.8), CU('msg', 4.26)];
  const head = label([{ t: 'BY YOUR FIRST SHIFT', size: 46, c: '#cfa54a' }], .2, { anchor: [.5, .5] }); head.position.set(0, .9, .2); root.add(head);
  const rows = ['The rules', 'The dashboard', 'Who to message'].map((s, i) => {
    const tex = canvasTex(720, 160, (g, w, h) => { g.fillStyle = '#e6d6a8'; g.font = '800 64px Manrope'; g.textBaseline = 'middle'; g.fillText(s, 150, h / 2 + 4); });
    const tile = slab(1.5, .34, .08, tex, true); tile.userData.screen.scale.set(1, 1, 1); tile.position.set(0, .45 - i * .48, 0); root.add(tile);
    const box = new THREE.Mesh(new RoundedBoxGeometry(.22, .22, .1, 3, .04), mEmer()); box.position.set(-.56, 0, .06); tile.add(box);
    const ck = checkMark(.2, mGold({ color: GOLD_HI })); ck.position.set(-.56, 0, .14); tile.add(ck); tile.userData.ck = ck; return tile; });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0x5ff0c0 })); glow.scale.setScalar(3.2); glow.position.z = -.6; root.add(glow);
  return { dur: D, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 0, 6); camera.lookAt(0, 0, 0);
    const ko = 1 - ease(prog(t, D - .35, .3)); root.rotation.y = .32 + Math.sin(t * .7) * .07; root.position.y = .12 + Math.sin(t * 1.2) * .02; root.position.x = -1.98;
    popSprite(head, prog(t, .05, .4) * ko); glow.material.opacity = .25 * prog(t, .1, .6) * ko;
    rows.forEach((r, i) => { const k = prog(t, c[i] - .55, .45); r.scale.setScalar(Math.max(1e-4, eback(k) * ko)); r.visible = k > 0 && ko > .01;
      const kc = prog(t, c[i], .3); r.userData.ck.scale.setScalar(Math.max(1e-4, eback(kc))); r.userData.ck.visible = kc > 0; r.userData.ck.rotation.y = (1 - eout(kc)) * Math.PI; });
  } };
};

S.onb_cta = async () => {   // p13 + end card: gold link, arrow down, "Link in the description"; glides to the centre on the end card
  const { scene, camera } = base({ opaque: false, fov: 30 }); const D = window.DUR || 6.5; const tEnd = CU('end', 4.3);
  const root = new THREE.Group(); scene.add(root);
  const linkG = new THREE.Group(); root.add(linkG);
  const l1 = new THREE.Mesh(new THREE.TorusGeometry(.26, .07, 24, 80), mGold()); l1.scale.set(1.45, 1, 1); l1.position.x = -.2; linkG.add(l1);
  const l2 = new THREE.Mesh(new THREE.TorusGeometry(.26, .07, 24, 80), mGold({ color: GOLD_HI })); l2.scale.set(1.45, 1, 1); l2.position.x = .2; l2.rotation.x = Math.PI / 2; linkG.add(l2);
  linkG.position.y = .5;
  const arr = arrowMesh(.55, .065, mGold()); arr.rotation.z = Math.PI; arr.position.y = -.12; root.add(arr);
  const lab = label([{ t: 'Link in the description', size: 62 }], .25, { anchor: [.5, 1] }); lab.position.set(0, -.62, .2); root.add(lab);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0xffe3a0 })); halo.scale.setScalar(2.4); halo.position.set(0, .45, -.4); root.add(halo);
  const sp = sparkles(50, [1.6, 1.8, .8]); sp.position.set(0, -.8, 0); root.add(sp);
  return { dur: D, opaque: false, scene, camera, update: t => {
    camera.position.set(0, 0, 6); camera.lookAt(0, 0, 0);
    const k = prog(t, .05, .55), m = ease(prog(t, tEnd, .6)), ko = 1 - ease(prog(t, D - .45, .4));
    root.position.set(lerp(-1.85, 0, m), lerp(.15, -.2, m), 0); root.scale.setScalar(Math.max(1e-4, eback(k) * lerp(1, 1.12, m) * ko)); root.visible = k > 0 && ko > .01;
    linkG.rotation.y = Math.sin(t * 1.3) * .5 + (1 - eout(k)) * 3; linkG.rotation.x = Math.sin(t * .9) * .15;
    arr.position.y = -.12 - Math.abs(Math.sin(t * 3.2)) * .12; popSprite(lab, prog(t, .35, .4) * ko);
    halo.material.opacity = (.45 + .15 * Math.sin(t * 3)) * ko; sp.userData.update(t); sp.material.opacity = clamp(k * 2) * .8 * ko;
  } };
};

let CUR = null;
window.setupScene = async (name) => { if (CUR && CUR.scene) CUR.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); CUR = await S[name](); return { dur: CUR.dur, opaque: CUR.opaque }; };
window.renderAt = (t, fmt = 'png') => { CUR.update(t); if (CUR.composer) CUR.composer.render(); else renderer.render(CUR.scene, CUR.camera); return canvas.toDataURL(fmt === 'jpg' ? 'image/jpeg' : 'image/png', .93); };
window.READY = true;

// VIRUS2027 · 3D world (ported from the Armada kit, re-skinned): evidence board (scene A, Dossier) + analysis layer on top (scene B, Signal).
// Конвейер кадра: A → глубина резкости (+ затемнение доски в режиме «Сигнал») → B поверх, резко → свечение → тон, виньетка, хроматизм.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rng, C } from './brand.js';
import { PPU, S, softRect, blob, boardTex } from './tex.js';

export { THREE };
export let renderer, A, B, camera, env, key, accent, keyB, rimB, hemi;
let rtA, rtB, dofQ, gradeQ, bloom, SOFT, BLOB;
const W_ = { w: 1920, h: 1080 };

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DOF_FRAG = `
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res;
uniform float focus, aperture, maxBlur, cnear, cfar, tint; uniform vec3 tintCol;
varying vec2 vUv;
float lin(float z){ float n = z * 2.0 - 1.0; return 2.0 * cnear * cfar / (cfar + cnear - n * (cfar - cnear)); }
float coc(vec2 uv){ float d = lin(texture2D(tDepth, uv).x); return min(maxBlur, abs(1.0 / focus - 1.0 / d) * aperture); }
void main(){
  float c0 = coc(vUv);
  vec4 acc = vec4(texture2D(tColor, vUv).rgb, 1.0);
  if (c0 > 0.6) {
    for (int i = 1; i < 64; i++) {
      float fi = float(i);
      float r = sqrt(fi / 64.0) * c0;
      float a = fi * 2.39996323;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r / res;
      float w = clamp(coc(uv) - r + 1.0, 0.0, 1.0);
      acc += vec4(texture2D(tColor, uv).rgb * w, w);
    }
  }
  vec3 col = acc.rgb / acc.a;
  gl_FragColor = vec4(mix(col, tintCol, tint), 1.0);
}`;
const GRADE_FRAG = `
uniform sampler2D tColor; uniform vec2 res; uniform float vig, ca, exposure;
varying vec2 vUv;
vec3 neutral(vec3 color){
  const float sc = 0.76; const float desat = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= off;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < sc) return color;
  float d = 1.0 - sc;
  float np = 1.0 - d * d / (peak + d - sc);
  color *= np / peak;
  float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
  return mix(color, vec3(np), g);
}
vec3 srgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec2 d = vUv - 0.5;
  vec2 off = normalize(d + 1e-6) * ca * dot(d, d) * 4.0 / res;
  vec3 col = vec3(texture2D(tColor, vUv + off).r, texture2D(tColor, vUv).g, texture2D(tColor, vUv - off).b);
  col = neutral(col * exposure);
  float v = length(d * vec2(1.0, 0.82));
  col *= mix(1.0, 1.0 - vig, smoothstep(0.28, 0.78, v));
  gl_FragColor = vec4(srgb(col), 1.0);
}`;

export function init(canvas, w = 1920, h = 1080) {
  W_.w = w; W_.h = h;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  A = new THREE.Scene(); A.background = new THREE.Color('#050506');
  B = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, w / h, 0.5, 140);
  const pm = new THREE.PMREMGenerator(renderer);
  env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  rtA = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  rtA.depthTexture = new THREE.DepthTexture(w, h);
  rtB = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  dofQ = new FullScreenQuad(new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: DOF_FRAG, depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(w, h) }, focus: { value: 10 }, aperture: { value: 300 }, maxBlur: { value: 14 }, cnear: { value: 0.5 }, cfar: { value: 140 }, tint: { value: 0 }, tintCol: { value: new THREE.Color('#0b0b0d') } },
  }));
  gradeQ = new FullScreenQuad(new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: GRADE_FRAG, depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: null }, res: { value: new THREE.Vector2(w, h) }, vig: { value: 0.5 }, ca: { value: 0.9 }, exposure: { value: 1 } },
  }));
  bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.6, 0.55, 1.0);

  // доска
  const bt = new THREE.CanvasTexture(boardTex());
  bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(9, 6); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(72, 48), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.94, metalness: 0, bumpMap: bt, bumpScale: 1.2 }));
  board.receiveShadow = true; A.add(board);
  // свет доски: заливка, ключевой прожектор с тенями, фиолетовый акцент от «Сигнала»
  hemi = new THREE.HemisphereLight('#d9d2c6', '#08090b', 0.5); A.add(hemi);
  key = new THREE.SpotLight('#fff0dd', 4.2, 0, 0.5, 0.85, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015; key.shadow.radius = 3;
  key.shadow.camera.near = 2; key.shadow.camera.far = 60;
  A.add(key, key.target);
  accent = new THREE.PointLight('#ff4d00', 0, 5, 2); A.add(accent);
  // свет «Сигнала» (для 3D-предметов слоя B)
  keyB = new THREE.DirectionalLight('#ffffff', 1.3); keyB.position.set(-3, 4, 6); B.add(keyB, keyB.target);
  rimB = new THREE.DirectionalLight('#ff4d00', 4.0); rimB.position.set(4, 2, -3); B.add(rimB, rimB.target);
  B.add(new THREE.HemisphereLight('#d4d4d8', '#0b0c0f', 0.4));
  SOFT = new THREE.CanvasTexture(softRect()); SOFT.colorSpace = THREE.SRGBColorSpace;
  BLOB = new THREE.CanvasTexture(blob(256)); BLOB.colorSpace = THREE.NoColorSpace; BLOB.premultiplyAlpha = true;
}

export function canvasTex(cv, srgb = true) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

// ── бумага ─────────────────────────────────────────────────
function curlGeo(w, h, { curl = 0.06, bow = 0.012, side = 1, seed = 1 } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, 28, 28);
  const p = geo.attributes.position, r = rng(seed), ph = r() * 6.28;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), u = x / w + 0.5, v = y / h + 0.5;
    const su = side > 0 ? u : 1 - u;
    const lift = Math.pow(Math.max(0, 1 - v), 2.2) * curl * (0.5 + 0.5 * su);
    const corner = Math.pow(Math.max(0, su * (1 - v) - 0.5) / 0.5, 2) * curl * 1.4;
    const wave = Math.sin(u * 5 + ph) * 0.004 + Math.sin(v * 8 + ph * 2) * 0.0025;
    p.setZ(i, lift + corner + wave + bow * (1 - Math.pow(2 * u - 1, 2)));
  }
  geo.computeVertexNormals();
  return geo;
}
let layer = 0;
// карточка из холста (размер — по холсту в дизайн-px); возвращает объект с группой, размерами, точками для булавок
export function card(cv, { x = 0, y = 0, rot = 0, curl = 0.06, side = 1, seed = 1, rough = 0.86, shadow = 0.62, parent = A } = {}) {
  const w = cv.width / S / PPU, h = cv.height / S / PPU;
  const z0 = 0.01 + (layer++ % 40) * 0.0045;
  const grp = new THREE.Group(); grp.position.set(x, y, z0); grp.rotation.z = rot;
  const geo = curlGeo(w, h, { curl, side, seed });
  const map = canvasTex(cv);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 }));
  mesh.receiveShadow = true; mesh.castShadow = false;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.36, h * 1.36), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: SOFT, transparent: true, opacity: shadow, depthWrite: false }));
  sh.position.z = -0.003; sh.renderOrder = -1;
  grp.add(sh, mesh); parent.add(grp);
  const o = { grp, mesh, sh, w, h, cv, map, geo, overlays: [] };
  // точка на листе в дизайн-px (от левого верхнего угла) → мир
  o.at = (px, py, dz = 0) => grp.localToWorld(new THREE.Vector3(px / PPU - w / 2, h / 2 - py / PPU, dz));
  return o;
}
// накладка на лист (штамп, маркер): та же изогнутая геометрия, холст ставится в прямоугольник листа
export function overlay(c, cv, { x, y, rot = 0, w, h, rough = 0.7 } = {}) {
  const ow = w ?? cv.width / S, oh = h ?? cv.height / S;
  const Wd = c.w * PPU, Hd = c.h * PPU, co = Math.cos(rot), si = Math.sin(rot);
  const t = canvasTex(cv); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.matrixAutoUpdate = false;
  t.matrix.set(
    (Wd * co) / ow, (-Hd * si) / ow, (-x * co + (Hd - y) * si) / ow + 0.5,
    (Wd * si) / oh, (Hd * co) / oh, 0.5 - (x * si) / oh - ((Hd - y) * co) / oh,
    0, 0, 1);
  const m = new THREE.Mesh(c.geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: rough, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
  m.receiveShadow = true; m.renderOrder = 2;
  c.grp.add(m); c.overlays.push(m);
  return m;
}
export function updateShadows(cards) {
  // мягкая тень листа сдвинута от источника света
  const lp = key.position;
  for (const c of cards) {
    const wp = c.grp.position, dx = wp.x - lp.x, dy = wp.y - lp.y, l = Math.hypot(dx, dy) || 1;
    const off = new THREE.Vector3((dx / l) * 0.07, (dy / l) * 0.07 - 0.03, 0);
    off.applyAxisAngle(new THREE.Vector3(0, 0, 1), -c.grp.rotation.z);
    c.sh.position.x = off.x; c.sh.position.y = off.y;
  }
}

// ── булавки и нити ─────────────────────────────────────────
let PIN_GEO = null, PIN_MAT = null, THREAD_MAT = null;
function pinParts() {
  if (PIN_GEO) return;
  const prof = [[0, 0], [0.07, 0], [0.078, 0.012], [0.07, 0.026], [0.042, 0.04], [0.036, 0.1], [0.04, 0.112], [0.088, 0.124], [0.098, 0.146], [0.094, 0.168], [0.07, 0.186], [0.035, 0.194], [0, 0.196]];
  PIN_GEO = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * 1.25, b * 1.25)), 40);
  PIN_GEO.rotateX(Math.PI / 2);
  PIN_MAT = new THREE.MeshPhysicalMaterial({ color: '#e84300', roughness: 0.34, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, envMap: env, envMapIntensity: 0.32, emissive: '#6a1a00', emissiveIntensity: 0.3 });
  THREAD_MAT = window.THREAD_MAT = new THREE.MeshStandardMaterial({ color: '#ff3b1f', roughness: 0.55, emissive: '#c22a00', emissiveIntensity: 0.55 });
}
export function pin(pos, { tilt = 0.12, seed = 1, parent = A } = {}) {
  pinParts();
  const r = rng(seed), m = new THREE.Mesh(PIN_GEO, PIN_MAT);
  m.position.copy(pos); m.rotation.set((r() - 0.5) * tilt, (r() - 0.5) * tilt, r() * 6.28);
  m.castShadow = true; parent.add(m);
  return m;
}
export const pinTop = (p) => new THREE.Vector3(p.x, p.y, p.z + 0.13);
export function thread(p1, p2, { sag = 0.25, r = 0.012, parent = A } = {}) {
  pinParts();
  const mid = (u) => new THREE.Vector3(
    THREE.MathUtils.lerp(p1.x, p2.x, u), THREE.MathUtils.lerp(p1.y, p2.y, u) - sag * 4 * u * (1 - u),
    THREE.MathUtils.lerp(p1.z, p2.z, u) - 0.06 * Math.sin(Math.PI * u));
  const curve = new THREE.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map(mid));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, r, 6, false), THREAD_MAT);
  m.castShadow = true; parent.add(m);
  return m;
}

// ── «Сигнал»: надписи, точки, ореолы (премультиплицированная альфа, HDR-яркость) ──
const LABEL_FRAG = `
uniform sampler2D map; uniform vec3 tint; uniform float alpha; varying vec2 vUv;
vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main(){ vec4 t = texture2D(map, vUv); vec3 s = t.a > 0.0001 ? t.rgb / t.a : vec3(0.0);
  float a = t.a * alpha; gl_FragColor = vec4(lin(s) * tint * a, a); }`;
const LVERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
export function flatMat(tex, { tint = 1, alpha = 1, additive = false } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: LVERT, fragmentShader: LABEL_FRAG, transparent: true, depthWrite: false,
    uniforms: { map: { value: tex }, tint: { value: new THREE.Vector3(tint, tint, tint) }, alpha: { value: alpha } },
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
}
// плоскость с холстом надписи: h — высота кегля в мире; anchor — точка привязки [0..1, 0..1] по прямоугольнику текста
export function labelMesh(L, { h = 0.5, tint = 1, alpha = 1, anchor = [0.5, 0.5], parent = B } = {}) {
  const tex = new THREE.CanvasTexture(L.canvas); tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 8;
  const k = h / L.size; // мир на px холста; h — кегль в мире
  const geo = new THREE.PlaneGeometry(L.w * k, L.h * k);
  // начало координат плоскости — в точке привязки: x — доля ширины текста, y — 0 базовая линия, 1 — верх прописных
  const axp = L.pad + anchor[0] * L.tw, ayp = L.base - 0.7 * L.size * anchor[1];
  geo.translate(-(axp - L.w / 2) * k, -(L.h / 2 - ayp) * k, 0);
  const m = new THREE.Mesh(geo, flatMat(tex, { tint, alpha }));
  m.renderOrder = 10; parent.add(m);
  return m;
}
// плоскость из произвольного холста (панели «Сигнала»): ширина в мире
export function canvasMesh(cv, worldW, { tint = 1, alpha = 1, parent = B, order = 9 } = {}) {
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(worldW, (worldW * cv.height) / cv.width), flatMat(tex, { tint, alpha }));
  m.renderOrder = order; parent.add(m);
  return m;
}
export function halo(pos, size, col, { a = 1, parent = B } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), flatMat(BLOB, { additive: true, alpha: a }));
  const c = new THREE.Color(col); m.material.uniforms.tint.value.set(c.r, c.g, c.b);
  m.position.copy(pos); m.renderOrder = 5; parent.add(m);
  return m;
}
export function disc(pos, r, col, { k = 1, parent = B, seg = 40 } = {}) {
  const c = new THREE.Color(col).multiplyScalar(k);
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, seg), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false }));
  m.position.copy(pos); m.renderOrder = 8; parent.add(m);
  return m;
}
// сетка сайта на «стекле» слоя анализа (мировые координаты, сглаживание через fwidth)
export function glassGrid({ z = 1.2, step = 0.8, a = 0.07, size = 80, parent = B } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { step: { value: step }, alpha: { value: a } },
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }',
    fragmentShader: `uniform float step, alpha; varying vec3 vP;
      void main(){ vec2 g = abs(fract(vP.xy / step - 0.5) - 0.5) / fwidth(vP.xy / step);
        float l = 1.0 - min(min(g.x, g.y), 1.0); float a = l * alpha; gl_FragColor = vec4(vec3(0.86) * a, a); }`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  m.position.z = z; m.renderOrder = 1; parent.add(m);
  return m;
}
// белый дым (fbm с искажением координат), премультиплицированный
export function smoke({ w = 6, h = 7, alpha = 0.9, seed = 1, col = '#f2ece4', parent = B } = {}) {
  const c = new THREE.Color(col);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, alpha: { value: alpha }, seed: { value: seed }, col: { value: new THREE.Vector3(c.r, c.g, c.b) } },
    vertexShader: LVERT,
    fragmentShader: `uniform float time, alpha, seed; uniform vec3 col; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed * 17.0) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 6; i++){ v += a * noise(p); p = m * p; a *= 0.5; } return v; }
      void main(){
        vec2 uv = vUv;
        vec2 p = vec2(uv.x * 2.6, uv.y * 3.2 - time * 0.55);
        vec2 q = vec2(fbm(p + vec2(0.0, time * 0.12)), fbm(p + vec2(5.2, 1.3)));
        vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2)), fbm(p + 3.0 * q + vec2(8.3, 2.8)));
        float n = fbm(p + 2.4 * r);
        float cx = 0.5 + 0.1 * sin(uv.y * 4.0 + time * 0.6) + (q.x - 0.5) * 0.35;
        float wd = mix(0.07, 0.46, smoothstep(0.0, 1.0, uv.y));
        float shape = smoothstep(wd, wd * 0.15, abs(uv.x - cx));
        float fy = smoothstep(0.0, 0.1, uv.y) * smoothstep(1.0, 0.55, uv.y);
        float d = smoothstep(0.32, 0.9, n) * shape * fy;
        float lit = 0.75 + 0.5 * smoothstep(0.4, 0.9, r.x);
        float a = clamp(d * 1.5, 0.0, 1.0) * alpha;
        gl_FragColor = vec4(col * lit * a, a);
      }`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  m.renderOrder = 6; parent.add(m);
  return m;
}

export function area(pts, baseY, col, { a = 0.35, parent = B } = {}) {
  const pos = [], al = [], idx = [];
  pts.forEach((p, i) => { pos.push(p.x, p.y, p.z, p.x, baseY, p.z); al.push(1, 0); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('al', new THREE.Float32BufferAttribute(al, 1)); geo.setIndex(idx);
  const c = new THREE.Color(col);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { col: { value: new THREE.Vector3(c.r, c.g, c.b) }, alpha: { value: a } },
    vertexShader: 'attribute float al; varying float vA; void main(){ vA = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 col; uniform float alpha; varying float vA; void main(){ float a = vA * vA * alpha; gl_FragColor = vec4(col * a, a); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  m.renderOrder = 4; parent.add(m);
  return m;
}
// ── монета (металл с envMap) ──
export function coin(faceTop, faceBot, bumpTop, bumpBot, ridges, { parent = B } = {}) {
  const geo = new THREE.CylinderGeometry(1, 1, 0.13, 160, 1);
  const metal = (map, bump) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', map, bumpMap: bump, bumpScale: 2.2, metalness: 1, roughness: 0.36, envMap: env, envMapIntensity: 0.7, clearcoat: 0.3, clearcoatRoughness: 0.25 });
  const side = new THREE.MeshPhysicalMaterial({ color: '#c8bfb2', bumpMap: ridges, bumpScale: 3, metalness: 1, roughness: 0.35, envMap: env, envMapIntensity: 0.8 });
  const m = new THREE.Mesh(geo, [side, metal(faceTop, bumpTop), metal(faceBot, bumpBot)]);
  m.castShadow = true; parent.add(m);
  return m;
}

// ── кадр ───────────────────────────────────────────────────
// p: { focus, aperture, maxBlur, tint, vig, ca, exposure, bloom: [strength, radius, threshold] }
export function render(p = {}) {
  const u = dofQ.material.uniforms;
  u.focus.value = p.focus ?? 10; u.aperture.value = p.aperture ?? 300; u.maxBlur.value = p.maxBlur ?? 14; u.tint.value = p.tint ?? 0;
  u.cnear.value = camera.near; u.cfar.value = camera.far;
  renderer.setRenderTarget(rtA); renderer.setClearColor(A.background, 1); renderer.clear(); renderer.render(A, camera);
  u.tColor.value = rtA.texture; u.tDepth.value = rtA.depthTexture;
  renderer.setRenderTarget(rtB); renderer.clear(); dofQ.render(renderer);
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(B, camera); renderer.autoClear = true;
  const [bs, br, bt] = p.bloom || [0.6, 0.55, 1.0];
  bloom.strength = bs; bloom.radius = br; bloom.threshold = bt;
  bloom.render(renderer, null, rtB, 0, false);
  const g = gradeQ.material.uniforms;
  g.tColor.value = rtB.texture; g.vig.value = p.vig ?? 0.5; g.ca.value = p.ca ?? 0.8; g.exposure.value = p.exposure ?? 1;
  renderer.setRenderTarget(null); gradeQ.render(renderer);
}
// глубина точки вдоль взгляда камеры — для фокуса
export function depthOf(v) {
  const d = new THREE.Vector3(); camera.getWorldDirection(d);
  return v.clone().sub(camera.position).dot(d);
}
export function lookFrom(target, off, fov = 30, roll = 0) {
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.position.set(target.x + off[0], target.y + off[1], off[2]);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0); camera.lookAt(target);
}

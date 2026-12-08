// Общий движок мокапов Pulse Market: бренд, шрифты, three.js-конвейер, 3D-текст, 2D-оверлей.
// Кадр: сцена → DOF (по глубине) → bloom → грейд (Khronos Neutral, виньетка, хроматизм) → 2D-слой (лого, субтитры, зерно).
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import opentype from '../node_modules/opentype.js/dist/opentype.module.js';

export { THREE, RoundedBoxGeometry };
export const W = 1920, H = 1080;

// ── бренд (снят с pulsemarket.trade) ─────────────────────────
export const C = {
  or: '#FF4D00',      // акцент сайта (hero, кнопки, номера разделов)
  orLogo: '#FB3F01',  // цвет знака
  orHot: '#FF7A33',   // светлая кромка свечения
  void: '#0A0B0D',    // фон за пределами карточек
  bg0: '#0F1012',     // фон секций
  bg1: '#17181C',     // карточки
  bg2: '#202126',     // поля, чипы
  t1: '#F2F3F5', t2: '#A3A5AD', t3: '#6B6D75',
  yes: '#14A76C',     // зелёная линия исхода
  no: '#E2363A',      // красная линия исхода
  ink: '#0B0B0C',     // чёрный на оранжевом
};
export const F = { disp: '"IDisp"', text: '"IText"', mono: '"JBM"' };

export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);

let LOGO = null, FONT_BLACK = null, FONT_BOLD = null;
export async function ready() {
  const ff = [
    ['IDisp', 'fonts/InterDisplay-Regular.otf', 400], ['IDisp', 'fonts/InterDisplay-Medium.otf', 500],
    ['IDisp', 'fonts/InterDisplay-SemiBold.otf', 600], ['IDisp', 'fonts/InterDisplay-Bold.otf', 700],
    ['IDisp', 'fonts/InterDisplay-Black.otf', 900], ['IText', 'fonts/Inter-Regular.otf', 400],
    ['IText', 'fonts/Inter-Medium.otf', 500], ['IText', 'fonts/Inter-SemiBold.otf', 600], ['JBM', 'fonts/JetBrainsMono-Medium.ttf', 500],
  ];
  for (const [fam, url, w] of ff) { const f = new FontFace(fam, `url(${url})`, { weight: String(w) }); await f.load(); document.fonts.add(f); }
  LOGO = new Image(); LOGO.src = 'assets/pulse_logo.png'; await LOGO.decode();
  FONT_BLACK = opentype.parse(await (await fetch('fonts/InterDisplay-Black.otf')).arrayBuffer());
  FONT_BOLD = opentype.parse(await (await fetch('fonts/InterDisplay-Bold.otf')).arrayBuffer());
}
export const logoImg = () => LOGO;

// ── конвейер ─────────────────────────────────────────────────
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DOF = `
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res;
uniform float focus, aperture, maxBlur, cnear, cfar;
varying vec2 vUv;
float lin(float z){ float n = z * 2.0 - 1.0; return 2.0 * cnear * cfar / (cfar + cnear - n * (cfar - cnear)); }
float coc(vec2 uv){ float d = lin(texture2D(tDepth, uv).x); return min(maxBlur, abs(1.0 / focus - 1.0 / d) * aperture); }
void main(){
  float c0 = coc(vUv);
  vec4 acc = vec4(texture2D(tColor, vUv).rgb, 1.0);
  if (c0 > 0.6) {
    for (int i = 1; i < 64; i++) {
      float fi = float(i); float r = sqrt(fi / 64.0) * c0; float a = fi * 2.39996323;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r / res;
      float w = clamp(coc(uv) - r + 1.0, 0.0, 1.0);
      acc += vec4(texture2D(tColor, uv).rgb * w, w);
    }
  }
  gl_FragColor = vec4(min(acc.rgb / acc.a, vec3(4.0)), 1.0); // клип HDR-бликов: иначе bloom рисует квадраты
}`;
const GRADE = `
uniform sampler2D tColor; uniform vec2 res; uniform float vig, ca, exposure, lift, tm, lock; uniform vec3 tint;
varying vec2 vUv;
vec3 neutral(vec3 color){
  const float sc = 0.76; const float desat = 0.15;
  float x = min(color.r, min(color.g, color.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; color -= off;
  float peak = max(color.r, max(color.g, color.b)); if (peak < sc) return color;
  float d = 1.0 - sc; float np = 1.0 - d * d / (peak + d - sc); color *= np / peak;
  float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0); return mix(color, vec3(np), g);
}
vec3 srgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec2 d = vUv - 0.5;
  vec2 off = normalize(d + 1e-6) * ca * dot(d, d) * 4.0 / res;
  vec3 col = vec3(texture2D(tColor, vUv + off).r, texture2D(tColor, vUv).g, texture2D(tColor, vUv - off).b);
  col = mix(col * exposure, neutral(col * exposure), tm) + tint * lift;
  float v = length(d * vec2(1.0, 0.82));
  col *= mix(1.0, 1.0 - vig, smoothstep(0.3, 0.8, v));
  vec3 c = srgb(col);
  // «оранжевый замок»: тёплые пиксели не уходят в красный — зелёный канал не ниже 0.30·R (пропорция #FF4D00)
  float warm = step(c.b, 0.12 * c.r) * smoothstep(0.015, 0.08, c.r - c.g);
  c.g = mix(c.g, max(c.g, c.r * 0.30), warm * lock);
  gl_FragColor = vec4(c, 1.0);
}`;

// scale: рендер в W·scale × H·scale (превью 480p = 0.4444); размытие и bloom пересчитываются, логика кадра — в 1920×1080
export function engine(canvas, { bg = C.void, fov = 30, scale = 1 } = {}) {
  const SW = 2 * Math.round(W * scale / 2), SH = 2 * Math.round(H * scale / 2);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(SW, SH, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.3, 200);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const rtA = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType, samples: 4 });
  rtA.depthTexture = new THREE.DepthTexture(SW, SH);
  const rtB = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.HalfFloatType });
  const dofQ = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: DOF, depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(SW, SH) }, focus: { value: 10 }, aperture: { value: 0 }, maxBlur: { value: 12 }, cnear: { value: 0.3 }, cfar: { value: 200 } } }));
  const gradeQ = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: GRADE, depthTest: false, depthWrite: false,
    uniforms: { tColor: { value: null }, res: { value: new THREE.Vector2(SW, SH) }, vig: { value: 0.5 }, ca: { value: 0.8 }, exposure: { value: 1 }, lift: { value: 0 }, tm: { value: 1 }, lock: { value: 0 }, tint: { value: new THREE.Color(C.or) } } }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(SW, SH), 0.6, 0.5, 1.0);
  // p: { focus, aperture, maxBlur, bloom:[s,r,t], vig, ca, exposure, lift }
  function render(p = {}, sc = scene, cam = camera) {
    const u = dofQ.material.uniforms;
    renderer.setRenderTarget(rtA); renderer.setClearColor(sc.background, 1); renderer.clear(); renderer.render(sc, cam);
    u.tColor.value = rtA.texture; u.tDepth.value = rtA.depthTexture; u.cnear.value = cam.near; u.cfar.value = cam.far;
    u.focus.value = p.focus ?? 10; u.aperture.value = (p.aperture ?? 0) * scale; u.maxBlur.value = (p.maxBlur ?? 12) * scale;
    renderer.setRenderTarget(rtB); renderer.clear(); dofQ.render(renderer);
    const [bs, br, bt] = p.bloom || [0.6, 0.5, 1.0];
    bloom.strength = bs; bloom.radius = br; bloom.threshold = bt; bloom.render(renderer, null, rtB, 0, false);
    const g = gradeQ.material.uniforms;
    g.tColor.value = rtB.texture; g.vig.value = p.vig ?? 0.5; g.ca.value = (p.ca ?? 0.8) * scale; g.exposure.value = p.exposure ?? 1; g.lift.value = p.lift ?? 0; g.tm.value = p.tm ?? 1; g.lock.value = p.lock ?? 0;
    renderer.setRenderTarget(null); gradeQ.render(renderer);
  }
  return { renderer, scene, camera, env, render, scale, SW, SH };
}

// ── холсты и текстуры ────────────────────────────────────────
export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function tex(c, renderer, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (renderer) t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function font(g, w, s, fam = F.disp) { g.font = `${w} ${s}px ${fam}`; }
// текст с трекингом (letterSpacing поддерживается Chromium)
export function txt(g, s, x, y, { w = 600, size = 40, fam = F.disp, col = C.t1, align = 'left', base = 'alphabetic', track = 0 } = {}) {
  font(g, w, size, fam); g.letterSpacing = `${track * size}px`; g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); g.letterSpacing = '0px';
  return g.measureText(s).width;
}
// знак ЭКГ из логотипа (вектором, для свечения/3D-линий)
export const ECG = [[-1, 0], [-0.42, 0], [-0.27, -0.42], [-0.12, 0.3], [0.03, -0.72], [0.17, 0.6], [0.3, -0.12], [0.42, 0], [1, 0]];
// плоскость с картинкой холста; px — сколько px холста на 1 единицу мира
export function plane(c, renderer, px = 200, { emissive = false, opacity = 1, depthWrite = true } = {}) {
  const m = emissive
    ? new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, opacity, depthWrite, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex(c, renderer), transparent: true, opacity, roughness: 0.6, depthWrite });
  return new THREE.Mesh(new THREE.PlaneGeometry(c.width / px, c.height / px), m);
}

// ── 3D-текст: глифы Inter Display → SVG-путь → ExtrudeGeometry ──
export function textGeo(str, { size = 1, depth = 0.2, bevel = 0.02, track = -0.04, weight = 'black', align = 'left', curve = 6 } = {}) {
  const fnt = weight === 'black' ? FONT_BLACK : FONT_BOLD;
  const sc = 100;
  const glyphs = fnt.stringToGlyphs(str);
  let x = 0, d = '';
  for (let i = 0; i < glyphs.length; i++) {
    const gl = glyphs[i];
    d += gl.getPath(x, 0, sc).toPathData(3) + ' ';
    x += gl.advanceWidth / fnt.unitsPerEm * sc + track * sc;
    if (i < glyphs.length - 1) x += fnt.getKerningValue(gl, glyphs[i + 1]) / fnt.unitsPerEm * sc;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`;
  const data = new SVGLoader().parse(svg);
  const shapes = []; for (const p of data.paths) shapes.push(...SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: depth / size * sc, bevelEnabled: bevel > 0, bevelThickness: bevel / size * sc, bevelSize: bevel / size * sc * 0.8, bevelSegments: 4, curveSegments: curve });
  geo.scale(size / sc, -size / sc, size / sc);   // SVG y вниз → y вверх
  geo.computeBoundingBox();
  const bb = geo.boundingBox, w = bb.max.x - bb.min.x;
  geo.translate(align === 'center' ? -bb.min.x - w / 2 : align === 'right' ? -bb.max.x : -bb.min.x, 0, -depth / 2);
  geo.computeVertexNormals();
  geo.userData.width = w;
  return geo;
}

// ── 2D-оверлей кадра ─────────────────────────────────────────
let grainCv = null;
export function grain(ctx, amt = 0.05, seed = 3) {
  if (!grainCv) {
    grainCv = cv(512, 512); const g = grainCv.getContext('2d'), id = g.createImageData(512, 512), r = rng(seed);
    for (let i = 0; i < id.data.length; i += 4) { const v = (r() * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0);
  }
  ctx.save(); ctx.globalAlpha = amt; ctx.globalCompositeOperation = 'overlay';
  for (let y = 0; y < H; y += 512) for (let x = 0; x < W; x += 512) ctx.drawImage(grainCv, x, y);
  ctx.restore();
}
// водяной знак: знак + «Pulse Market» (как в подвале сайта: Pulse белым, Market оранжевым)
export function watermark(ctx, { x = 72, y = 64, h = 40, dark = false, alpha = 0.92 } = {}) {
  ctx.save(); ctx.globalAlpha = alpha;
  const lw = h * LOGO.width / LOGO.height;
  if (dark) { // на оранжевом — чёрный знак
    const c = cv(LOGO.width, LOGO.height), g = c.getContext('2d'); g.drawImage(LOGO, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = C.ink; g.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(c, x, y, lw, h);
  } else ctx.drawImage(LOGO, x, y, lw, h);
  const fx = x + lw + h * 0.32, fy = y + h * 0.79;
  const w1 = txt(ctx, 'Pulse', fx, fy, { w: 700, size: h * 0.86, col: dark ? C.ink : C.t1, track: -0.02 });
  txt(ctx, 'Market', fx + w1 + h * 0.2, fy, { w: 700, size: h * 0.86, col: dark ? C.t1 : C.or, track: -0.02 });
  ctx.restore();
}
// метка раздела как на сайте: «+ 01 / Механика»
export function section(ctx, s, { x = W - 72, y = 92, dark = false } = {}) {
  font(ctx, 500, 26, F.text); const w = ctx.measureText(s).width;
  txt(ctx, s, x, y, { w: 500, size: 26, fam: F.text, col: dark ? C.ink : C.t2, align: 'right' });
  txt(ctx, '+', x - w - 14, y, { w: 500, size: 30, fam: F.text, col: dark ? C.t1 : C.or, align: 'right' });
}
// субтитры: одна строка, активное слово акцентом
export const SUB_Y = 968;
export function subs(ctx, words, active, { y = SUB_Y, size = 50, col = C.t1, acc = C.or, shade = true } = {}) {
  if (shade) { const gr = ctx.createLinearGradient(0, y - 260, 0, H); gr.addColorStop(0, 'rgba(6,7,8,0)'); gr.addColorStop(1, 'rgba(6,7,8,0.78)'); ctx.fillStyle = gr; ctx.fillRect(0, y - 260, W, H - y + 260); }
  font(ctx, 600, size, F.disp); ctx.letterSpacing = `${-0.01 * size}px`;
  const sp = size * 0.27, ws = words.map((w) => ctx.measureText(w).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let x = (W - tw) / 2;
  words.forEach((w, i) => {
    ctx.fillStyle = i === active ? acc : col; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (shade) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; }
    ctx.fillText(w, x, y); ctx.shadowBlur = 0; x += ws[i] + sp;
  });
  ctx.letterSpacing = '0px';
}
// маленький ярлык стиля в углу мокапа (только для доски сравнения)
export function tag(ctx, s, dark = false) {
  font(ctx, 500, 22, F.mono); const w = ctx.measureText(s).width + 28;
  ctx.fillStyle = dark ? 'rgba(11,11,12,.85)' : 'rgba(255,255,255,.08)'; rr(ctx, 72, H - 70, w, 40, 8); ctx.fill();
  txt(ctx, s, 86, H - 42, { w: 500, size: 22, fam: F.mono, col: dark ? C.t1 : C.t2 });
}

// ── вокселизация текста: слово → клетки сетки (для «текст рассыпается в кубики») ──
// возвращает целочисленные клетки {x, y} (y вверх, базовая линия = 0) и размеры в клетках
export function voxels(str, { px = 300, step = 12, weight = 900, track = -0.04, thr = 140 } = {}) {
  const m = cv(10, 10).getContext('2d'); font(m, weight, px); m.letterSpacing = `${track * px}px`;
  const w = Math.ceil(m.measureText(str).width) + px * 0.2, h = Math.ceil(px * 1.3);
  const c = cv(w, h), g = c.getContext('2d');
  font(g, weight, px); g.letterSpacing = `${track * px}px`; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(str, px * 0.05, px);
  const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
    if (d[((y | 0) * w + (x | 0)) * 4 + 3] > thr) pts.push({ x: Math.round((x - px * 0.05) / step), y: Math.round((px - y) / step) });
  }
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { pts, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}
// оранжевая стена (Lambert без бликов: цвет держится ровно #FF4D00) + свет с мягкими тенями
export function orangeSet(scene, { key = 1.35, emissive = 0.6, w = 80, h = 50, shadow = [-16, 16, 11, -11] } = {}) {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ color: C.or, emissive: C.or, emissiveIntensity: emissive }));
  wall.receiveShadow = true; scene.add(wall);
  const k = new THREE.DirectionalLight('#ffffff', key); k.position.set(-9, 11, 14); k.castShadow = true;
  k.shadow.mapSize.set(4096, 4096); Object.assign(k.shadow.camera, { left: shadow[0], right: shadow[1], top: shadow[2], bottom: shadow[3], near: 1, far: 70 });
  k.shadow.radius = 7; k.shadow.blurSamples = 24; k.shadow.bias = -0.0005; k.shadow.camera.updateProjectionMatrix();
  scene.add(k, new THREE.HemisphereLight('#ffffff', '#ff5a10', 0.08));
  const rim = new THREE.DirectionalLight('#ffffff', 0.25); rim.position.set(10, 4, 6); scene.add(rim);
  return { wall, key: k };
}
// чёрный материал букв и кубиков на оранжевом
export const inkMat = () => new THREE.MeshPhysicalMaterial({ color: '#070708', roughness: 0.62, metalness: 0, specularIntensity: 0.35, clearcoat: 0.25, clearcoatRoughness: 0.08, envMapIntensity: 0 });
// линия пульса с белым штрихом, как под заголовком сайта
export function pulseLine(scene, { x0 = -10.9, x1 = 4, xs = 0.5, y = -1.5, z = 0.35, amp = 1.05, wid = 0.95, r = 0.045, dash = -6.2, color = '#0b0b0c', emissive = null } = {}) {
  const ECGP = [[-1, 0], [-0.42, 0], [-0.27, -0.42], [-0.12, 0.3], [0.03, -0.72], [0.17, 0.6], [0.3, -0.12], [0.42, 0], [1, 0]];
  const pts = [new THREE.Vector3(x0, y, z), new THREE.Vector3(xs - wid, y, z)];
  for (const [u, v] of ECGP) pts.push(new THREE.Vector3(xs + u * wid, y - v * amp, z));
  pts.push(new THREE.Vector3(x1, y, z));
  const pc = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) if (pts[i].distanceTo(pts[i + 1]) > 1e-4) pc.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const mat = emissive ? new THREE.MeshBasicMaterial({ color: new THREE.Color(emissive).multiplyScalar(2.2), toneMapped: false }) : new THREE.MeshStandardMaterial({ color, roughness: 0.4 });
  const line = new THREE.Mesh(new THREE.TubeGeometry(pc, 700, r, 8, false), mat); line.castShadow = true; scene.add(line);
  if (dash !== null) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.42, r * 2.9, r * 2.9), new THREE.MeshBasicMaterial({ color: '#ffffff' })); d.position.set(dash, y, z + 0.03); d.castShadow = true; scene.add(d); }
  return line;
}

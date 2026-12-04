// p2_signal — vertical 9:16 recomposition of v2_signal (+ Dossier wall as bokeh). THE SIGNAL: «Something is broadcasting from 2027».
// One thought: every signal converges on 2027. Board behind = warm bokeh; in front — a receding time axis
// 2024 → 2027, a chirp waveform that tightens toward 01.01.2027, a field of grey theory-dots flowing into one orange point.
import { THREE } from '../world.js';
import * as T from '../tex.js';
import { C, MONO, rng, text, measure, finish, clamp, lerp, W, H } from '../brand.js';

const TAU = Math.PI * 2;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const PREMUL = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

// ── points with real depth of field (per-point circle of confusion, energy preserving) ──
const PVERT = `
attribute vec3 col; attribute float sz; attribute float al;
uniform float projK, focus, aperture, maxCoc, floorA;
varying vec3 vCol; varying float vA; varying float vR; varying float vBok;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = max(-mv.z, 0.01);
  float s = sz * projK / d;
  float c = min(maxCoc, aperture * abs(1.0 / focus - 1.0 / d));
  float D = max(sqrt(s * s + c * c), 1.3);
  float e = (s * s) / (D * D);
  vA = al * clamp(max(e, floorA * smoothstep(2.0, 10.0, c)), 0.0, 1.0);
  vR = D * 0.5; vBok = smoothstep(4.0, 14.0, c); vCol = col;
  gl_PointSize = D + 2.0;
  gl_Position = projectionMatrix * mv;
}`;
const PFRAG = `
varying vec3 vCol; varying float vA; varying float vR; varying float vBok;
void main(){
  vec2 p = (gl_PointCoord - 0.5) * (vR * 2.0 + 2.0);
  float r = length(p);
  float edge = mix(0.6, 1.8, vBok);
  float a = clamp((vR + 0.5 - r) / edge, 0.0, 1.0);
  float rim = mix(1.0, 0.9 + 0.16 * smoothstep(vR * 0.45, vR, r), vBok);
  float A = vA * a;
  gl_FragColor = vec4(vCol * A * rim, A);
}`;
function pointsMat(cam, { focus, aperture = 160, maxCoc = 40, floorA = 0.05 } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false, depthTest: false, ...PREMUL,
    uniforms: { projK: { value: H / (2 * Math.tan((cam.fov * Math.PI) / 360)) }, focus: { value: focus }, aperture: { value: aperture }, maxCoc: { value: maxCoc }, floorA: { value: floorA } },
  });
}
function makePoints(list, mat, order = 6) {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), al = new Float32Array(n);
  list.forEach((q, i) => { pos.set([q.p.x, q.p.y, q.p.z], i * 3); col.set([q.c.r, q.c.g, q.c.b], i * 3); sz[i] = q.s; al[i] = q.a; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 3));
  g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('al', new THREE.BufferAttribute(al, 1));
  const m = new THREE.Points(g, mat); m.frustumCulled = false; m.renderOrder = order;
  return m;
}
// motion streaks: 1-px segments, tail transparent → head opaque (premultiplied vertex colours)
function makeStreaks(segs, order = 5) {
  const pos = new Float32Array(segs.length * 6), col = new Float32Array(segs.length * 8);
  segs.forEach((s, i) => {
    pos.set([s.a.x, s.a.y, s.a.z, s.b.x, s.b.y, s.b.z], i * 6);
    col.set([0, 0, 0, 0, s.c.r * s.al, s.c.g * s.al, s.c.b * s.al, s.al], i * 8);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rgba', new THREE.BufferAttribute(col, 4));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, ...PREMUL,
    vertexShader: 'attribute vec4 rgba; varying vec4 vC; void main(){ vC = rgba; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor = vC; }',
  }));
  m.frustumCulled = false; m.renderOrder = order;
  return m;
}
// site grid on glass, fading out radially from a screen-space centre and above the caption zone
function softGrid(Wd, { z, step, a, cx, cy, r0, r1 }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, ...PREMUL,
    uniforms: { step: { value: step }, alpha: { value: a }, c: { value: new THREE.Vector2(cx, cy) }, r0: { value: r0 }, r1: { value: r1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }',
    fragmentShader: `uniform float step, alpha, r0, r1; uniform vec2 c; varying vec3 vP;
      void main(){ vec2 g = abs(fract(vP.xy / step - 0.5) - 0.5) / fwidth(vP.xy / step);
        float l = 1.0 - min(min(g.x, g.y), 1.0);
        float f = (1.0 - smoothstep(r0, r1, length((gl_FragCoord.xy - c) * vec2(1.0, 1.25)))) * smoothstep(700.0, 860.0, gl_FragCoord.y);
        float a = l * alpha * f; gl_FragColor = vec4(vec3(0.86) * a, a); }`,
  }));
  m.position.z = z; m.renderOrder = 1; Wd.B.add(m);
  return m;
}
// progressive defocus of a canvas along x: sigma(xPx) in canvas px
function dofCanvas(src, sigmaAt) {
  const w = src.width, h = src.height, levels = [0, 1.5, 3, 5, 8, 12, 17];
  const outC = T.canvas(w, h), o = outC.getContext('2d'); o.globalCompositeOperation = 'lighter';
  const N = 48, sig = [...Array(N + 1)].map((_, i) => sigmaAt((i / N) * w));
  levels.forEach((lv, li) => {
    const wt = (s) => { const lo = levels[li - 1], hi = levels[li + 1];
      if (s <= lv) return li === 0 ? 1 : clamp((s - lo) / (lv - lo));
      return li === levels.length - 1 ? 1 : clamp((hi - s) / (hi - lv)); };
    const ws = sig.map(wt); if (Math.max(...ws) < 0.002) return;
    const tmp = T.canvas(w, h), t = tmp.getContext('2d');
    if (lv > 0) t.filter = `blur(${lv}px)`;
    t.drawImage(src, 0, 0); t.filter = 'none';
    t.globalCompositeOperation = 'destination-in';
    const gr = t.createLinearGradient(0, 0, w, 0); ws.forEach((v, i) => gr.addColorStop(i / N, `rgba(0,0,0,${v.toFixed(4)})`));
    t.fillStyle = gr; t.fillRect(0, 0, w, h);
    o.drawImage(tmp, 0, 0);
  });
  return outC;
}

// ── background board: paper, photos, pins — only ever seen as warm bokeh ──
function buildBoard(Wd) {
  const r = rng(27), cards = [];
  const spec = [
    [-2.7, 5.0, 480, 360], [0.5, 5.4, 420, 300], [3.4, 4.7, 460, 380],
    [-3.1, 2.0, 420, 540], [0.1, 2.3, 560, 400], [3.0, 1.6, 400, 520],
    [-2.4, -1.0, 520, 380], [0.9, -0.8, 380, 500], [3.6, -1.6, 440, 340],
    [-3.2, -4.0, 440, 520], [-0.3, -3.9, 560, 400], [3.0, -4.6, 420, 380],
    [-1.4, 7.6, 500, 360], [2.0, -7.0, 480, 360],
  ];
  spec.forEach(([x, y, w, h], i) => {
    const photo = r() < 0.4;
    const cv = T.card(w, h, (g) => {
      if (photo) { g.fillStyle = '#2a2724'; g.fillRect(24, 24, w - 48, h - 90); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(24 + (w - 48) * 0.3, 40, (w - 48) * 0.25, h - 130); }
      else { text(g, 'CASE ' + (100 + i * 7), 34, 70, { size: 46, color: T.INK }); T.ghostLines(g, 34, 110, w - 70, Math.floor((h - 150) / 30), i + 3); }
    }, { seed: i + 1, color: photo ? '#ddd5c6' : T.PAPER });
    cards.push(Wd.card(cv, { x, y, rot: (r() - 0.5) * 0.14, seed: i + 2 }));
  });
  const pins = [[0, 120, 26], [1, 200, 26], [4, 280, 26], [5, 190, 26], [6, 220, 26], [10, 260, 26], [8, 200, 26]].map(([k, px, py], i) => {
    const p = cards[k].at(px, py, 0.02); Wd.pin(p, { seed: i + 4 }); return p;
  });
  Wd.thread(Wd.pinTop(pins[0]), Wd.pinTop(pins[2]), { sag: 0.4 });
  Wd.thread(Wd.pinTop(pins[1]), Wd.pinTop(pins[3]), { sag: 0.5 });
  Wd.thread(Wd.pinTop(pins[2]), Wd.pinTop(pins[4]), { sag: 0.3 });
  Wd.thread(Wd.pinTop(pins[4]), Wd.pinTop(pins[5]), { sag: 0.3 });
  Wd.thread(Wd.pinTop(pins[3]), Wd.pinTop(pins[6]), { sag: 0.4 });
  Wd.updateShadows(cards);
  return cards;
}

export default async function ({ out, gl, Wd }) {
  const cam = Wd.camera;
  Wd.lookFrom(V(0, 0, 0), [0, 0, 20], 30);
  cam.updateMatrixWorld(true);
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
  const fromScreen = (sx, sy, dist) => {
    const p = V(sx / (W / 2) - 1, 1 - sy / (H / 2), 0.5).unproject(cam), dir = p.sub(cam.position).normalize();
    return cam.position.clone().addScaledVector(dir, dist / dir.dot(fwd));
  };
  const toScreen = (p) => { const v = p.clone().project(cam); return [(v.x + 1) * (W / 2), (1 - v.y) * (H / 2)]; };
  const distOf = (p) => p.clone().sub(cam.position).dot(fwd);
  const projK = H / (2 * Math.tan((cam.fov * Math.PI) / 360));
  const dbg = [];

  // ── evidence wall (scene A): very dark, warm, out of focus ──
  buildBoard(Wd);
  Wd.hemi.intensity = 0.05;
  Wd.key.color.set('#ffc08a'); Wd.key.intensity = 2.6; Wd.key.angle = 0.32; Wd.key.penumbra = 1; Wd.key.decay = 0;
  Wd.key.position.set(0.8, 4.0, 12); Wd.key.target.position.set(0.4, 3.0, 0); Wd.key.target.updateMatrixWorld();
  Wd.accent.position.set(0.3, 3.0, 1.4); Wd.accent.intensity = 3; Wd.accent.distance = 5;
  const fill = new THREE.SpotLight('#ffa060', 0.6, 0, 0.45, 1, 0); fill.position.set(-2.5, -3.5, 9); fill.target.position.set(-2.4, -4, 0); Wd.A.add(fill, fill.target);

  // ── signal geometry: the axis rises from the viewer (2024, bottom) to 2027 (top, far) ──
  const S27 = [560, 420], D27 = 15, S24 = [330, 960], D24 = 10.4;
  const P27 = fromScreen(S27[0], S27[1], D27), P24 = fromScreen(S24[0], S24[1], D24);
  const ax = P27.clone().sub(P24), Dy = ax.length() / 3; ax.normalize();
  const ref = V(1, 0, 0), ay = ref.clone().addScaledVector(ax, -ax.dot(ref)).normalize(), az = new THREE.Vector3().crossVectors(ax, ay);
  const G = new THREE.Group(); G.position.copy(P27);
  G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, az)); Wd.B.add(G); G.updateMatrixWorld(true);
  const L = (x, y = 0, z = 0) => G.localToWorld(V(x, y, z));
  const APT = 190;
  const cocAt = (d) => APT * Math.abs(1 / D27 - 1 / d);

  const env = (x) => { const tau = Math.max(0, -x / Dy); return Dy * (0.016 + 0.42 * Math.exp(-tau / 0.7) + 0.1 * Math.exp(-tau / 0.06)) * sstep(0, 0.03, tau); };
  const phase = (x) => { const tau = Math.max(0, -x / Dy); return (5.2 * Math.pow(tau + 0.05, 0.8)) / 0.8; };
  const ph0 = phase(-0.035 * Dy);
  const chirp = (x) => {
    if (x >= 0) return 0;
    const nz = 0.0025 * Dy * Math.sin(x * 41.3) * Math.sin(x * 13.1 + 1.2) * clamp(-x / Dy - 1);
    return env(x) * Math.cos(TAU * (phase(x) - ph0)) + nz;
  };

  const xa = -4.3 * Dy, xb = 1.4 * Dy, Yh = 0.75 * Dy, K = 320;
  const cw = Math.round((xb - xa) * K), ch = Math.round(2 * Yh * K);
  const X = (x) => (x - xa) * K, Y = (y) => (Yh - y) * K;
  const fadeL = (x) => sstep(xa, xa + 1.1 * Dy, x);
  const scope = T.canvas(cw, ch), sg = scope.getContext('2d');
  { const gr = sg.createLinearGradient(X(xa), 0, X(0), 0); gr.addColorStop(0, 'rgba(242,242,244,0)'); gr.addColorStop(0.22, 'rgba(242,242,244,.42)'); gr.addColorStop(1, 'rgba(242,242,244,.75)');
    sg.strokeStyle = gr; sg.lineWidth = 3; sg.beginPath(); sg.moveTo(X(xa), Y(0)); sg.lineTo(X(-0.05 * Dy), Y(0)); sg.stroke();
    const g2 = sg.createLinearGradient(X(0.1 * Dy), 0, X(xb), 0); g2.addColorStop(0, 'rgba(242,242,244,.4)'); g2.addColorStop(1, 'rgba(242,242,244,0)');
    sg.strokeStyle = g2; sg.setLineDash([12, 14]); sg.lineWidth = 2.4; sg.beginPath(); sg.moveTo(X(0.12 * Dy), Y(0)); sg.lineTo(X(xb), Y(0)); sg.stroke(); sg.setLineDash([]); }
  for (let m = -52; m <= -1; m++) {
    const x = (m / 12) * Dy, f = fadeL(x);
    const yr = m % 12 === 0, q = m % 3 === 0, len = (yr ? 0.11 : q ? 0.06 : 0.032) * Dy;
    sg.strokeStyle = `rgba(242,242,244,${(yr ? 0.9 : q ? 0.6 : 0.36) * f})`; sg.lineWidth = yr ? 3.2 : 2.2;
    sg.beginPath(); sg.moveTo(X(x), Y(0) - (yr ? len * 0.5 * K : 0)); sg.lineTo(X(x), Y(0) + len * K); sg.stroke();
  }
  const traceFade = (g) => {
    g.save(); g.globalCompositeOperation = 'destination-in';
    const gr = g.createLinearGradient(X(xa), 0, X(0), 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.12, 'rgba(0,0,0,.3)'); gr.addColorStop(0.4, 'rgba(0,0,0,.85)'); gr.addColorStop(0.7, '#000'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch); g.restore();
  };
  const trace = (g, lw, col, a = 1) => {
    g.save(); g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); let first = true;
    for (let px = X(xa + 0.1 * Dy); px <= X(0); px += 1.2) { const x = px / K + xa; first ? g.moveTo(px, Y(chirp(x))) : g.lineTo(px, Y(chirp(x))); first = false; }
    g.stroke(); g.restore();
  };
  const waveCv = T.canvas(cw, ch), wg = waveCv.getContext('2d');
  trace(wg, 4.8, C.sig); traceFade(wg);
  const glowCv = T.canvas(cw, ch), gg = glowCv.getContext('2d');
  gg.filter = `blur(${0.035 * Dy * K}px)`; trace(gg, 10, C.sig); gg.filter = 'none'; traceFade(gg);
  const sigmaAt = (px) => { const x = px / K + xa; if (x > -0.2 * Dy) return 0; const d = distOf(L(x)); return (cocAt(d) / 2.6) * (K * d) / projK; };
  const scopeD = dofCanvas(scope, sigmaAt), waveD = dofCanvas(waveCv, sigmaAt);

  const planeGeo = (w, h, cx) => { const g = new THREE.PlaneGeometry(w, h); g.translate(cx, 0, 0); return g; };
  const texOf = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 16; return t; };
  const scopeM = new THREE.Mesh(planeGeo(xb - xa, 2 * Yh, (xa + xb) / 2), Wd.flatMat(texOf(scopeD), { tint: 1 })); scopeM.renderOrder = 3; G.add(scopeM);
  const glowM = new THREE.Mesh(planeGeo(xb - xa, 2 * Yh, (xa + xb) / 2), Wd.flatMat(texOf(glowCv), { tint: 0.6, additive: true })); glowM.renderOrder = 4; G.add(glowM);
  const waveM = new THREE.Mesh(planeGeo(xb - xa, 2 * Yh, (xa + xb) / 2), Wd.flatMat(texOf(waveD), { tint: 1 })); waveM.renderOrder = 7; G.add(waveM);

  const RR = 1.0 * Dy, rk = 800, rc = T.canvas(rk * 2, rk * 2), rg = rc.getContext('2d'), RU = rk / RR;
  const ringsSpec = [[0.065, C.sig, 0.95, 4.5, 0], [0.13, C.sig2, 0.7, 3.6, 1], [0.24, '#f2f2f4', 0.5, 3.4, 2], [0.38, '#f2f2f4', 0.24, 3.2, 1]];
  ringsSpec.forEach(([rr, col, a, lw, kind]) => {
    const R = rr * Dy * RU;
    rg.save(); rg.strokeStyle = col; rg.globalAlpha = a; rg.lineWidth = lw;
    if (kind === 1) rg.setLineDash([6, 12]);
    rg.beginPath(); rg.arc(rk, rk, R, 0, TAU); rg.stroke(); rg.setLineDash([]);
    if (kind === 2) for (let i = 0; i < 96; i++) { const an = (i / 96) * TAU, l = i % 8 ? 10 : 24; rg.beginPath(); rg.moveTo(rk + Math.cos(an) * R, rk + Math.sin(an) * R); rg.lineTo(rk + Math.cos(an) * (R + l), rk + Math.sin(an) * (R + l)); rg.stroke(); }
    rg.restore();
  });
  const ringM = new THREE.Mesh(new THREE.PlaneGeometry(2 * RR, 2 * RR), Wd.flatMat(texOf(rc), { tint: 1 }));
  ringM.material.side = THREE.DoubleSide; ringM.rotation.y = -Math.PI / 2; ringM.renderOrder = 4; G.add(ringM);

  // ── year labels: to the left of the trace envelope ──
  const years = [[2024, 3, C.t3], [2025, 2, C.t2], [2026, 1, C.t2]].map(([yr, k, col]) => {
    const x = -k * Dy, d = distOf(L(x)), padW = (34 * d) / projK, s = toScreen(L(x, -(env(x) + padW), 0));
    return { yr, col, sx: s[0], sy: s[1] };
  });
  const s27 = toScreen(P27), l27 = toScreen(L(0, -0.44 * Dy, 0));
  dbg.push('l27 ' + l27.map(Math.round));
  const RD = { y0: 965, y1: 1195 };                                     // readout block
  const CO = { x0: 440, x1: 935, y0: 168, y1: 318 };                     // callout block
  const keepOut = [
    (s) => s[1] > RD.y0 && s[1] < RD.y1 && s[0] < 960,
    (s) => s[0] > CO.x0 && s[0] < CO.x1 && s[1] > CO.y0 && s[1] < CO.y1,
    ...years.map((y) => (s) => s[0] > y.sx - 100 && s[0] < y.sx + 6 && s[1] > y.sy - 26 && s[1] < y.sy + 20),
    (s) => s[0] > l27[0] - 150 && s[0] < l27[0] + 6 && s[1] > l27[1] - 34 && s[1] < l27[1] + 30,
  ];
  const calm = (s) => keepOut.some((f) => f(s));

  const r = rng(2027), pts = [], streaks = [];
  const grey = new THREE.Color('#9a9aa3'), pale = new THREE.Color('#d4d4d8'), warm = new THREE.Color(C.sig2), orange = new THREE.Color(C.sig);
  const push = (q) => { const s = toScreen(q.p); if (distOf(q.p) < 6.4) return false; if (calm(s)) q.a *= 0.15; if (s[1] > 1180) q.a *= clamp((1260 - s[1]) / 80); if (s[0] < -40 || s[0] > W + 40) return false; pts.push(q); return true; };
  const flow = (th0, rad, twist, u, yS = 0.85) => {
    const x = lerp(-4.4 * Dy, -0.012 * Dy, u);
    const R = (0.03 + 0.95 * Math.pow(1 - u, 1.6)) * Dy * rad;
    const th = th0 + twist * Math.pow(1 - u, 2);
    return L(x, Math.sin(th) * R * yS, Math.cos(th) * R);
  };
  const colAt = (u, lock) => (lock ? orange.clone().lerp(warm, r() * 0.7) : grey.clone().lerp(pale, clamp(u * 1.3) * 0.45));
  const lockP = (u) => sstep(0.5, 0.97, u) * 0.92;
  for (let s = 0; s < 190; s++) {
    const th0 = r() * TAU, rad = 0.12 + 0.88 * Math.pow(r(), 0.8), twist = 1.0 + r() * 0.7, n = 40 + Math.floor(r() * 30), ph = r();
    for (let k = 0; k < n; k++) {
      const u = Math.pow((k + ph + (r() - 0.5) * 0.3) / n, 0.95);
      if (!(u > 0 && u < 1)) continue;
      const p = flow(th0, rad, twist, u);
      const lock = r() < lockP(u), c = colAt(u, lock);
      const ok = push({ p, c, s: 0.0095 + r() * 0.007, a: (0.45 + r() * 0.5) * (0.25 + 0.75 * clamp(u * 1.4)) * (lock ? 1 : 1 - 0.55 * sstep(0.7, 1, u)) });
      if (ok && r() < 0.075 && u > 0.42 && u < 0.97) {
        const p0 = flow(th0, rad, twist, Math.max(0, u - 0.014 - r() * 0.022)), sm = toScreen(p0.clone().lerp(p, 0.5)), s0 = toScreen(p0);
        if (!calm(s0) && !calm(sm) && s0[1] < 1170 && distOf(p0) > 7.5) streaks.push({ a: p0, b: p, c, al: (0.22 + 0.4 * u) * (lock ? 1 : 1 - 0.5 * sstep(0.7, 1, u)) });
      }
    }
  }
  for (let i = 0; i < 1000; i++) {
    const u = r(), x = lerp(-4.8 * Dy, 0.35 * Dy, u), R = (0.18 + 1.1 * Math.pow(1 - u, 1.1)) * Dy * Math.sqrt(r()), th = r() * TAU;
    push({ p: L(x, Math.sin(th) * R * 0.85, Math.cos(th) * R), c: grey.clone(), s: 0.008 + r() * 0.006, a: 0.12 + r() * 0.22 });
  }
  Wd.B.add(makePoints(pts, pointsMat(cam, { focus: D27, aperture: APT, maxCoc: 30, floorA: 0.035 }), 6));
  Wd.B.add(makeStreaks(streaks, 5));
  const sp = [];
  for (let i = 0; i < 360; i++) {
    const u = 1 - Math.pow(r(), 2.4) * 0.5, x = lerp(-3.5 * Dy, -0.02 * Dy, u);
    sp.push({ p: L(x, chirp(x) + (r() - 0.5) * 0.05 * Dy, (r() - 0.5) * 0.06 * Dy), c: orange.clone().lerp(warm, r() * 0.6), s: 0.009 + r() * 0.008, a: 0.35 + r() * 0.5 });
  }
  Wd.B.add(makePoints(sp, pointsMat(cam, { focus: D27, aperture: APT, maxCoc: 30, floorA: 0.03 }), 8));

  Wd.halo(P27, 6, C.sig, { a: 0.08 });
  Wd.halo(P27, 3.0, C.sig, { a: 0.38 });
  Wd.halo(P27, 0.8, C.sig2, { a: 0.85 });
  Wd.disc(P27, 0.06, '#ff6a26', { k: 1.0 }).renderOrder = 9;
  Wd.disc(P27.clone().add(V(0, 0, 0.001)), 0.032, '#fff1e6', { k: 1.1 }).renderOrder = 9;

  softGrid(Wd, { z: 3.5, step: 0.85, a: 0.036, cx: S27[0], cy: H - S27[1], r0: 150, r1: 1150 });

  // ── HUD (screen space, crisp) ──
  const hud = T.canvas(W, H), h = hud.getContext('2d');
  const x0 = 78, ML = 28;
  // readout block (bottom of the safe zone)
  h.fillStyle = C.sig; h.beginPath(); h.arc(x0 + 7, 1003, 7, 0, TAU); h.fill();
  text(h, 'INCOMING TRANSMISSION', x0 + 28, 1013, { f: MONO, w: 500, size: ML, ls: 5, color: C.sig2 });
  let RS = 120;
  const rwOf = (rs) => measure(h, '01.01.2027', { size: rs, ls: 2 }) + measure(h, '00:00', { size: rs, ls: 2 }) + measure(h, 'UTC', { size: rs, ls: 2 }) + rs * 0.6;
  while (rwOf(RS) > 846 && RS > 110) RS -= 1;
  const by = 1128;
  let xx = x0 - 4;
  const seg = (s, col) => { text(h, s, xx, by, { size: RS, ls: 2, color: col }); xx += measure(h, s, { size: RS, ls: 2 }); };
  seg('01.01.2027', C.t1); xx += RS * 0.21; h.fillStyle = C.sig; h.beginPath(); h.arc(xx, by - RS * 0.34, RS * 0.065, 0, TAU); h.fill(); xx += RS * 0.24;
  seg('00:00', C.t1); xx += RS * 0.16; seg('UTC', C.t2);
  const rw = xx - x0;
  h.fillStyle = 'rgba(242,242,244,.45)'; h.fillRect(x0, by + 22, rw, 2);
  for (let i = 0; i <= 24; i++) h.fillRect(x0 + (rw * i) / 24, by + 22, 2, i % 6 ? 6 : 12);
  text(h, 'FREQ 20.27 MHZ', x0, by + 72, { f: MONO, size: ML, ls: 3, color: C.t2 });
  text(h, '00°00′00″N', x0 + rw, by + 72, { f: MONO, size: ML, ls: 3, color: C.t3, align: 'right' });
  dbg.push('RS ' + RS + ' rw ' + Math.round(rw));
  // callout from the source (top right)
  const cx1 = 470, cy1 = 238, cx2 = 922;
  const dx = cx1 - s27[0], dy = cy1 - s27[1], dl = Math.hypot(dx, dy);
  h.strokeStyle = 'rgba(242,242,244,.66)'; h.lineWidth = 2;
  h.beginPath(); h.moveTo(s27[0] + (dx / dl) * 46, s27[1] + (dy / dl) * 46); h.lineTo(cx1, cy1); h.lineTo(cx2, cy1); h.stroke();
  h.fillStyle = C.t1; h.beginPath(); h.arc(cx2, cy1, 4, 0, TAU); h.fill();
  text(h, 'SOURCE', cx1 + 4, cy1 - 18, { f: MONO, size: ML, ls: 3, color: C.t2 });
  text(h, 'UNKNOWN', cx2, cy1 - 18, { f: MONO, w: 500, size: ML, ls: 3, color: C.t1, align: 'right' });
  text(h, 'SIGNAL STRENGTH', cx1 + 4, cy1 + 46, { f: MONO, size: ML, ls: 2, color: C.t2 });
  text(h, '0.97', cx2, cy1 + 46, { f: MONO, w: 500, size: ML, ls: 2, color: C.sig2, align: 'right' });
  const nb = 31, bw = (cx2 - cx1 - 4) / nb;
  for (let i = 0; i < nb; i++) { const on = i < 30, hh = 7 + (i / nb) * 12; h.fillStyle = on ? (i >= 22 ? C.sig : 'rgba(242,242,244,.72)') : 'rgba(242,242,244,.28)'; h.fillRect(cx1 + 4 + i * bw, cy1 + 82 - hh, bw * 0.48, hh); }
  // broadcast: faint wavefronts radiating upward/outward from the source
  [[230, 0.18, 0], [360, 0.15, 1], [520, 0.11, 0], [720, 0.08, 1]].forEach(([R, a, dash]) => {
    h.save(); h.lineWidth = 1.6; if (dash) h.setLineDash([4, 9]);
    const n = 120, a0 = -Math.PI / 2 - 1.9, a1 = -Math.PI / 2 + 1.9;
    for (let i = 0; i < n; i++) {
      const t0 = a0 + ((a1 - a0) * i) / n, t1 = a0 + ((a1 - a0) * (i + 1)) / n, tm = (t0 + t1) / 2;
      const yv = s27[1] + Math.sin(tm) * R, xv = s27[0] + Math.cos(tm) * R;
      const f = Math.pow(Math.max(0, Math.cos((tm + Math.PI / 2) * 0.8)), 1.4) * clamp((yv - 20) / 80) * clamp((900 - yv) / 200) * (xv > CO.x0 - 10 && yv > CO.y0 - 10 && yv < CO.y1 + 10 ? 0 : 1);
      if (f <= 0.01) continue;
      h.strokeStyle = `rgba(242,242,244,${(a * f).toFixed(4)})`;
      h.beginPath(); h.arc(s27[0], s27[1], R, t0, t1); h.stroke();
    }
    h.restore();
  });
  years.forEach(({ yr, col, sx, sy }) => text(h, String(yr), sx, sy + 15, { size: 44, ls: 4, color: col, align: 'right', shadow: 'rgba(5,5,6,.95)', blur: 16 }));
  text(h, '2027', l27[0], l27[1] + 22, { size: 68, ls: 4, color: C.sig, align: 'right', shadow: 'rgba(5,5,6,.85)', blur: 18 });

  Wd.render({ focus: 2.5, aperture: 400, maxBlur: 48, tint: 0.84, vig: 0.6, ca: 0.75, exposure: 1.0, bloom: [0.5, 0.6, 0.95] });
  dbg.push('2027 ' + s27.map(Math.round), 'Dy ' + Dy.toFixed(2), 'pts ' + pts.length, 'streaks ' + streaks.length, 'years ' + years.map((y) => y.yr + ':' + Math.round(y.sx) + ',' + Math.round(y.sy)).join(' '));
  console.warn(dbg.join(' | '));
  const comp = T.canvas(W, H), cg = comp.getContext('2d');
  cg.drawImage(gl, 0, 0, W, H);
  { const gr = cg.createLinearGradient(0, 940, 0, 1240); gr.addColorStop(0, 'rgba(5,5,6,0)'); gr.addColorStop(0.3, 'rgba(5,5,6,.55)'); gr.addColorStop(0.8, 'rgba(5,5,6,.55)'); gr.addColorStop(1, 'rgba(5,5,6,0)'); cg.fillStyle = gr; cg.fillRect(0, 940, W, 300); }
  cg.drawImage(hud, 0, 0);
  finish(out, comp, { caption: 'SOMETHING IS BROADCASTING FROM 2027', active: 4 });
}

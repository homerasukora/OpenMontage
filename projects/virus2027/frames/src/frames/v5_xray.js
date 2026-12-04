// v5_xray — X-RAY. An aged paper city survey lies curled on the graphite board under a warm key; a round X-ray lens
// hovers over it. Through the glass only, the hidden layer shows: a darkened map, an orange network of nodes and paths,
// three anomalies with coordinates, and a tiny Vira hiding in one district. Outside the lens the map is just paper.
import { THREE } from '../world.js';
import * as T from '../tex.js';
import { C, MONO, TYPE, IMG, rng, text, finish, W, H } from '../brand.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const MW = 1400, MH = 1000;           // map sheet, design px (7 × 5 world units)

// ── the survey drawing (shared by paper and x-ray versions; pal switches ink) ──
const riverY = (x) => 600 + 70 * Math.sin(x / 230 + 0.6) + 26 * Math.sin(x / 97);
const aveA = (y) => 430 + (y - 60) * 0.16;     // N–S avenue (left)
const aveB = (y) => 985 - (y - 60) * 0.09;     // N–S avenue (right)
const aveC = (x) => 250 + (x - 60) * 0.1;      // E–W boulevard (north)
const DISTRICTS = [
  { name: 'NORTH WARD', poly: [[60, 60], [430, 60], [aveA(560), 520], [60, 560]], ang: 0.05, s: [46, 34], lab: [120, 170] },
  { name: 'OLD MILL', poly: [[430, 60], [985, 60], [aveB(520), 520], [aveA(520), 520]], ang: -0.12, s: [40, 30], lab: [560, 140] },
  { name: 'MERIDIAN', poly: [[985, 60], [1340, 60], [1340, 600], [aveB(560), 560]], ang: 0.22, s: [38, 44], lab: [1060, 200] },
  { name: 'DOCKS', poly: [[60, 640], [aveA(700), 640], [aveA(940), 940], [60, 940]], ang: -0.04, s: [60, 26], lab: [110, 900] },
  { name: 'HILLCREST', poly: [[aveA(640), 660], [aveB(640), 660], [aveB(940), 940], [aveA(940), 940]], ang: 0.31, s: [34, 34], lab: [560, 905] },
  { name: 'CANAL ST.', poly: [[aveB(700), 700], [1340, 640], [1340, 940], [aveB(940), 940]], ang: -0.18, s: [44, 30], lab: [1080, 905] },
];
function drawMap(g, pal, seed = 5) {
  const r = rng(seed);
  g.save();
  if (pal.bg) { g.fillStyle = pal.bg; g.fillRect(0, 0, MW, MH); }
  // blocks per district (streets are the gaps)
  for (const d of DISTRICTS) {
    g.save(); g.beginPath(); d.poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    const cx = d.poly.reduce((a, p) => a + p[0], 0) / 4, cy = d.poly.reduce((a, p) => a + p[1], 0) / 4;
    g.translate(cx, cy); g.rotate(d.ang);
    const [sx, sy] = d.s;
    for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
      if (r() < 0.06) continue;                              // squares / lots
      const gap = r() < 0.12 ? 11 : 6, x = i * sx + gap / 2, y = j * sy + gap / 2, w = sx - gap, h = sy - gap;
      const k = r();
      g.fillStyle = k < 0.18 ? pal.blockD : pal.block; g.fillRect(x, y, w, h);
      g.strokeStyle = pal.edge; g.lineWidth = 0.8; g.strokeRect(x, y, w, h);
      if (k > 0.86) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = pal.hatch; g.lineWidth = 0.7; for (let t = -h; t < w; t += 5) { g.beginPath(); g.moveTo(x + t, y + h); g.lineTo(x + t + h, y); g.stroke(); } g.restore(); }
    }
    g.restore();
  }
  // parks (stipple)
  for (const [px, py, pr] of [[250, 400, 62], [1180, 420, 54], [720, 800, 46]]) {
    g.fillStyle = pal.bg2; g.beginPath(); g.ellipse(px, py, pr * 1.25, pr, 0.3, 0, TAU); g.fill();
    g.strokeStyle = pal.edge; g.lineWidth = 1; g.stroke();
    g.fillStyle = pal.ink2;
    for (let i = 0; i < pr * 2.2; i++) { const a = r() * TAU, d = Math.sqrt(r()) * pr * 0.9; g.beginPath(); g.arc(px + Math.cos(a) * d * 1.2, py + Math.sin(a) * d, 1.1, 0, TAU); g.fill(); }
  }
  // river: water band with ripple hatching and double banks
  const bank = (off) => { const p = []; for (let x = 40; x <= MW - 40; x += 6) p.push([x, riverY(x) + off]); return p; };
  const top = bank(-26), bot = bank(26);
  g.fillStyle = pal.water; g.beginPath(); top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); bot.slice().reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill();
  g.strokeStyle = pal.ink; g.lineWidth = 1.6;
  for (const b of [top, bot]) { g.beginPath(); b.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  g.strokeStyle = pal.edge; g.lineWidth = 0.7;
  for (const off of [-34, 34]) { g.beginPath(); bank(off).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  g.strokeStyle = pal.hatch; g.lineWidth = 0.8;
  for (let x = 70; x < MW - 70; x += 22) for (const o of [-12, 0, 12]) { const y = riverY(x + o) + o * 0.9; g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + 5, y - 3, x + o + 10, y); g.stroke(); }
  // avenues: paper road with double edges, bridges over the river
  const road = (pts, w) => {
    g.lineCap = 'butt'; g.lineJoin = 'round';
    g.strokeStyle = pal.ink; g.lineWidth = w + 3; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.strokeStyle = pal.road; g.lineWidth = w; g.stroke();
  };
  const ys = []; for (let y = 60; y <= MH - 60; y += 20) ys.push(y);
  road(ys.map((y) => [aveA(y), y]), 13);
  road(ys.map((y) => [aveB(y), y]), 11);
  const xs = []; for (let x = 60; x <= MW - 60; x += 20) xs.push(x);
  road(xs.map((x) => [x, aveC(x)]), 10);
  road([[60, 960], [aveA(900), 900], [aveB(860), 860], [1340, 820]], 8);
  // rail: line with cross ties
  g.strokeStyle = pal.ink; g.lineWidth = 1.4; const rail = []; for (let x = 60; x <= MW - 60; x += 10) rail.push([x, 470 + 40 * Math.sin(x / 300)]);
  g.beginPath(); rail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  for (let i = 0; i < rail.length - 1; i += 2) { const [x, y] = rail[i]; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.stroke(); }
  // district names (typewritten, tracked)
  for (const d of DISTRICTS) text(g, d.name, d.lab[0], d.lab[1], { f: TYPE, w: 700, size: 17, ls: 5, color: pal.label, shadow: pal.labelHalo, blur: 6 });
  text(g, 'RIVER  SAL', 640, riverY(640) + 6, { f: TYPE, w: 400, size: 15, ls: 9, color: pal.label });
  // frame + grid references
  g.strokeStyle = pal.ink; g.lineWidth = 2.2; g.strokeRect(40, 40, MW - 80, MH - 80);
  g.lineWidth = 0.8; g.strokeRect(60, 60, MW - 120, MH - 120);
  g.setLineDash([2, 6]); g.strokeStyle = pal.grid;
  const cols = 'ABCDEFGH', cw = (MW - 120) / 8, rh = (MH - 120) / 6;
  for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(60 + i * cw, 60); g.lineTo(60 + i * cw, MH - 60); g.stroke(); }
  for (let j = 1; j < 6; j++) { g.beginPath(); g.moveTo(60, 60 + j * rh); g.lineTo(MW - 60, 60 + j * rh); g.stroke(); }
  g.setLineDash([]);
  for (let i = 0; i < 8; i++) { text(g, cols[i], 60 + (i + 0.5) * cw, 56, { f: TYPE, size: 15, color: pal.ink, align: 'center' }); text(g, cols[i], 60 + (i + 0.5) * cw, MH - 45, { f: TYPE, size: 15, color: pal.ink, align: 'center' }); }
  for (let j = 0; j < 6; j++) { text(g, String(j + 1), 50, 60 + (j + 0.5) * rh + 5, { f: TYPE, size: 15, color: pal.ink, align: 'center' }); text(g, String(j + 1), MW - 50, 60 + (j + 0.5) * rh + 5, { f: TYPE, size: 15, color: pal.ink, align: 'center' }); }
  g.restore();
}
// paper-only furniture: title block, legend, compass, stains
function drawPaperExtras(g) {
  const ink = T.INK, ink2 = T.INK2;
  // title block (top-left, inside frame)
  g.fillStyle = 'rgba(230,223,210,.92)'; g.fillRect(74, 74, 330, 70); g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(74, 74, 330, 70);
  text(g, 'DISTRICT SURVEY', 90, 104, { f: TYPE, w: 700, size: 22, ls: 4, color: ink });
  text(g, 'SHEET 27 · NOT TO BE COPIED', 90, 130, { f: TYPE, size: 13, ls: 2, color: ink2 });
  // legend (bottom-right)
  const lx = 1086, ly = 706, lw = 236, lh = 196;
  g.fillStyle = 'rgba(232,225,212,.95)'; g.fillRect(lx, ly, lw, lh); g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(lx, ly, lw, lh);
  text(g, 'LEGEND', lx + 16, ly + 28, { f: TYPE, w: 700, size: 16, ls: 5, color: ink });
  g.fillStyle = ink; g.fillRect(lx + 16, ly + 38, lw - 32, 1);
  const rows = [['road', 'AVENUE'], ['rail', 'RAILWAY'], ['block', 'BUILT AREA'], ['park', 'PARK'], ['water', 'WATER']];
  rows.forEach(([k, s], i) => {
    const y = ly + 62 + i * 24, x = lx + 18;
    g.strokeStyle = ink; g.lineWidth = 1;
    if (k === 'road') { g.lineWidth = 7; g.strokeStyle = ink; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 34, y - 4); g.stroke(); g.lineWidth = 4.5; g.strokeStyle = '#ebe4d8'; g.stroke(); }
    if (k === 'rail') { g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 34, y - 4); g.stroke(); for (let t = 0; t <= 34; t += 7) { g.beginPath(); g.moveTo(x + t, y - 8); g.lineTo(x + t, y); g.stroke(); } }
    if (k === 'block') { g.fillStyle = 'rgba(29,27,25,.12)'; g.fillRect(x, y - 11, 34, 13); g.strokeRect(x, y - 11, 34, 13); }
    if (k === 'park') { g.fillStyle = ink2; for (let t = 0; t < 7; t++) { g.beginPath(); g.arc(x + 4 + t * 4.5, y - 4 + (t % 2 ? 3 : -3), 1.1, 0, TAU); g.fill(); } }
    if (k === 'water') { g.fillStyle = 'rgba(29,27,25,.1)'; g.fillRect(x, y - 11, 34, 13); g.strokeRect(x, y - 11, 34, 13); }
    text(g, s, x + 50, y, { f: TYPE, size: 13, ls: 2, color: ink });
  });
  // scale bar
  const sy = ly + lh - 14;
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#e8e1d4' : ink; g.fillRect(lx + 18 + i * 26, sy - 8, 26, 5); }
  g.strokeStyle = ink; g.lineWidth = 0.8; g.strokeRect(lx + 18, sy - 8, 104, 5);
  text(g, '1 : 12 000', lx + 134, sy - 2, { f: TYPE, size: 12, ls: 1, color: ink });
  // compass rose (top-right)
  const cx = 1270, cy = 136;
  g.strokeStyle = ink; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, 30, 0, TAU); g.stroke();
  g.fillStyle = ink; g.beginPath(); g.moveTo(cx, cy - 44); g.lineTo(cx + 7, cy); g.lineTo(cx - 7, cy); g.closePath(); g.fill();
  g.strokeStyle = ink; g.beginPath(); g.moveTo(cx, cy + 40); g.lineTo(cx + 7, cy); g.lineTo(cx - 7, cy); g.closePath(); g.stroke();
  text(g, 'N', cx, cy - 50, { f: TYPE, w: 700, size: 15, color: ink, align: 'center' });
  // age: tea stains, fold lines, worn edge
  const r = rng(31);
  for (let i = 0; i < 7; i++) {
    const x = r() * MW, y = r() * MH, rr = 60 + r() * 160, gr = g.createRadialGradient(x, y, rr * 0.2, x, y, rr);
    gr.addColorStop(0, 'rgba(120,86,40,0)'); gr.addColorStop(0.85, `rgba(120,86,40,${0.05 + r() * 0.05})`); gr.addColorStop(1, 'rgba(120,86,40,0)');
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  g.fillStyle = 'rgba(60,45,30,.10)'; g.fillRect(MW / 2 - 1, 0, 2, MH); g.fillRect(0, MH / 2 - 1, MW, 2);
  g.fillStyle = 'rgba(255,250,240,.12)'; g.fillRect(MW / 2 + 1, 0, 2, MH); g.fillRect(0, MH / 2 + 1, MW, 2);
  const eg = g.createLinearGradient(0, 0, 0, 30); eg.addColorStop(0, 'rgba(90,64,34,.22)'); eg.addColorStop(1, 'rgba(90,64,34,0)'); g.fillStyle = eg; g.fillRect(0, 0, MW, 30);
}

const PAPER_PAL = { bg: null, bg2: 'rgba(200,190,170,.25)', block: 'rgba(29,27,25,.075)', blockD: 'rgba(29,27,25,.16)', edge: 'rgba(29,27,25,.42)', hatch: 'rgba(29,27,25,.28)', water: 'rgba(110,104,92,.16)', ink: T.INK, ink2: T.INK2, road: '#ebe4d8', grid: 'rgba(29,27,25,.35)', label: T.INK, labelHalo: 'rgba(230,223,210,.95)' };
const XR_PAL = { bg: '#12110f', bg2: 'rgba(230,223,210,.04)', block: 'rgba(230,223,210,.035)', blockD: 'rgba(230,223,210,.07)', edge: 'rgba(230,223,210,.17)', hatch: 'rgba(230,223,210,.1)', water: 'rgba(0,0,0,.45)', ink: 'rgba(230,223,210,.38)', ink2: 'rgba(230,223,210,.22)', road: '#17150f', grid: 'rgba(230,223,210,.16)', label: 'rgba(230,223,210,.42)', labelHalo: 'rgba(0,0,0,0)' };

export const CFG16 = { target: [0.35, 0.55], off: [1.0, -4.6, 9.2], fov: 33, L: [0.95, 0.95, 1.05], R: 1.2, ca: -0.62, d1: [90, -70], len: 300, fs: 18, vs: 56, af: 12,
  caption: 'LOOK CLOSER. IT WAS ALWAYS THERE', active: 1 };
export default (ctx) => build(ctx, CFG16);
export async function build({ out, gl, Wd }, P) {
  const dbg = [];
  // ── the map card ──
  const cv = T.card(MW, MH, null, { seed: 12 });
  const card = Wd.card(cv, { x: 0, y: 0, rot: -0.035, curl: 0.09, seed: 4, shadow: 0.85 });
  // a few dark sheets peeking out under it (board density)
  const under = [];
  under.push(Wd.card(T.card(520, 700, (g, w, h) => T.ghostLines(g, 40, 90, w - 80, 16, 8), { seed: 41 }), { x: -4.6, y: 2.6, rot: 0.12, seed: 41, shadow: 0.7 }));
  under.push(Wd.card(T.card(600, 420, (g, w) => T.ghostLines(g, 40, 70, w - 80, 9, 9), { seed: 42 }), { x: 4.9, y: 2.9, rot: -0.08, seed: 42, shadow: 0.7 }));
  // card sits on top of the others
  card.grp.position.z = 0.2;

  // ── camera: gentle oblique, from below-right ──
  const target = V(P.target[0], P.target[1], 0);
  Wd.lookFrom(target, P.off, P.fov, 0.0);
  Wd.camera.updateMatrixWorld();
  const toScreen = (v) => { const q = v.clone().project(Wd.camera); return [(q.x + 1) * W / 2, (1 - q.y) * H / 2]; };

  // ── lens (hovers parallel to the sheet) ──
  const L = V(...P.L), R = P.R, RIN = R - 0.085;
  const lens = new THREE.Group(); lens.position.copy(L); Wd.A.add(lens);
  const metal = new THREE.MeshPhysicalMaterial({ color: '#4a4b50', metalness: 1, roughness: 0.3, envMap: Wd.env, envMapIntensity: 0.9, clearcoat: 0.4, clearcoatRoughness: 0.2 });
  const outer = new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 40, 200), metal);
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.1, 200, 1, true), metal); bezel.rotation.x = Math.PI / 2;
  const orange = new THREE.MeshStandardMaterial({ color: '#ff4d00', roughness: 0.42, metalness: 0.1, emissive: '#ff4d00', emissiveIntensity: 0.18 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RIN + 0.01, 0.026, 24, 200), orange); rim.position.z = 0.03;
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R + 0.075, 0.012, 16, 200), orange); rim2.position.z = 0.02;
  // knurled grip ticks on the outer ring
  const tickG = new THREE.BoxGeometry(0.012, 0.03, 0.09);
  for (let i = 0; i < 120; i++) { const a = (i / 120) * TAU, m = new THREE.Mesh(tickG, metal); m.position.set(Math.cos(a) * (R + 0.075), Math.sin(a) * (R + 0.075), -0.01); m.rotation.z = a; lens.add(m); }
  // short handle stub, out to the lower right
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.9, 32), metal);
  const ha = -0.72; handle.position.set(Math.cos(ha) * (R + 0.5), Math.sin(ha) * (R + 0.5), 0); handle.rotation.z = ha + Math.PI / 2;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 32), orange); collar.position.set(Math.cos(ha) * (R + 0.14), Math.sin(ha) * (R + 0.14), 0); collar.rotation.z = ha + Math.PI / 2;
  lens.add(outer, bezel, rim, rim2, handle, collar);
  lens.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });

  // ── what the glass reveals: camera rays through the inner rim, landing on the sheet ──
  const camP = Wd.camera.position.clone();
  const surfZ = card.grp.position.z + 0.03;
  const hit = (p) => { const t = (camP.z - surfZ) / (camP.z - p.z); return camP.clone().add(p.clone().sub(camP).multiplyScalar(t)); };
  const toMap = (w) => { const q = card.grp.worldToLocal(w.clone()); return [(q.x + card.w / 2) * T.PPU, (card.h / 2 - q.y) * T.PPU]; };
  const clipPoly = [], scrRing = [], scrOuter = [];
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * TAU;
    const p = L.clone().add(V(Math.cos(a) * RIN, Math.sin(a) * RIN, 0.03));
    clipPoly.push(toMap(hit(p)));
    scrRing.push(toScreen(p));
    scrOuter.push(toScreen(L.clone().add(V(Math.cos(a) * (R + 0.09), Math.sin(a) * (R + 0.09), 0))));
  }
  const mc = clipPoly.reduce((a, p) => [a[0] + p[0] / clipPoly.length, a[1] + p[1] / clipPoly.length], [0, 0]);
  const mr = Math.min(...clipPoly.map(([x, y]) => Math.hypot(x - mc[0], y - mc[1])));
  dbg.push(`lens map c ${mc.map(Math.round)} r ${Math.round(mr)}`, `lens scr ${toScreen(L).map(Math.round)}`, 'ring top ' + Math.round(Math.min(...scrOuter.map((p) => p[1]))) + ' bottom ' + Math.round(Math.max(...scrOuter.map((p) => p[1]))));
  dbg.push('card corners ' + [toScreen(card.at(0, 0)), toScreen(card.at(MW, 0)), toScreen(card.at(0, MH)), toScreen(card.at(MW, MH))].map((p) => p.map(Math.round)).join(' '));

  // ── hidden network (map px) ──
  const r = rng(77), nodes = [];
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * mr * 1.15; nodes.push([mc[0] + Math.cos(a) * d * 1.05, mc[1] + Math.sin(a) * d]); }
  // anomalies: fixed, well inside the glass
  const ANOM = [[mc[0] - mr * 0.42, mc[1] - mr * 0.3, 'C3 · 41.0271N'], [mc[0] + mr * 0.38, mc[1] - mr * 0.12, 'D3 · 13.2027E'], [mc[0] + mr * 0.02, mc[1] + mr * 0.46, 'D4 · 00.0001S']];
  ANOM.forEach(([x, y]) => nodes.push([x, y]));
  const edges = [];
  nodes.forEach((n, i) => {
    const near = nodes.map((m, j) => [Math.hypot(m[0] - n[0], m[1] - n[1]), j]).filter(([d, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 2);
    near.forEach(([, j]) => { if (!edges.some(([a, b]) => (a === j && b === i))) edges.push([i, j]); });
  });
  const vira = [mc[0] + mr * 0.5, mc[1] + mr * 0.36];   // tiny Vira in a block, lower right of the glass
  const drawNet = (g, emit) => {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    // coordinate grid of the hidden layer
    g.strokeStyle = emit ? 'rgba(255,77,0,.18)' : 'rgba(194,59,0,.25)'; g.lineWidth = 0.8;
    for (let x = Math.floor((mc[0] - mr * 1.3) / 40) * 40; x < mc[0] + mr * 1.3; x += 40) { g.beginPath(); g.moveTo(x, mc[1] - mr * 1.3); g.lineTo(x, mc[1] + mr * 1.3); g.stroke(); }
    for (let y = Math.floor((mc[1] - mr * 1.3) / 40) * 40; y < mc[1] + mr * 1.3; y += 40) { g.beginPath(); g.moveTo(mc[0] - mr * 1.3, y); g.lineTo(mc[0] + mr * 1.3, y); g.stroke(); }
    // paths: L-shaped, like routes along streets
    for (const [i, j] of edges) {
      const [x1, y1] = nodes[i], [x2, y2] = nodes[j], k = (i + j) % 2;
      const mx = k ? x2 : x1, my = k ? y1 : y2;
      if (emit) { g.strokeStyle = 'rgba(255,77,0,.28)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x1, y1); g.lineTo(mx, my); g.lineTo(x2, y2); g.stroke(); }
      g.strokeStyle = emit ? '#ff4d00' : '#c23b00'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(mx, my); g.lineTo(x2, y2); g.stroke();
    }
    nodes.forEach(([x, y], i) => {
      if (emit) { const gr = g.createRadialGradient(x, y, 0, x, y, 16); gr.addColorStop(0, 'rgba(255,77,0,.55)'); gr.addColorStop(1, 'rgba(255,77,0,0)'); g.fillStyle = gr; g.fillRect(x - 16, y - 16, 32, 32); }
      g.fillStyle = emit ? '#ff6a26' : '#c23b00'; g.beginPath(); g.arc(x, y, i % 4 ? 3.6 : 5.2, 0, TAU); g.fill();
      if (i % 4 === 0) { g.strokeStyle = emit ? '#ff4d00' : '#c23b00'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.stroke(); }
    });
    // anomalies: bracketed square, pulse rings, coordinates
    ANOM.forEach(([x, y, lab], i) => {
      const s = 17, b = 7;
      g.strokeStyle = emit ? '#ff4d00' : '#c23b00'; g.lineWidth = 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(x + sx * s, y + sy * (s - b)); g.lineTo(x + sx * s, y + sy * s); g.lineTo(x + sx * (s - b), y + sy * s); g.stroke(); }
      g.lineWidth = 1; g.globalAlpha = 0.6; g.beginPath(); g.arc(x, y, 28, 0, TAU); g.stroke(); g.globalAlpha = 0.3; g.beginPath(); g.arc(x, y, 40, 0, TAU); g.stroke(); g.globalAlpha = 1;
      text(g, lab, x > mc[0] ? x - 24 : x + 24, y - 22, { align: x > mc[0] ? 'right' : 'left', f: MONO, w: 500, size: P.af, ls: 1.5, color: emit ? '#d9cfc2' : 'rgba(230,223,210,.85)' });
    });
    // Vira, tiny, in the shadow of a block
    const vs = P.vs; g.globalAlpha = emit ? 0.75 : 1; g.drawImage(IMG.vira, vira[0] - vs / 2, vira[1] - vs / 2, vs, vs); g.globalAlpha = 1;
    g.restore();
  };
  // compose the sheet: paper map everywhere, x-ray layer inside the glass only
  const g = cv.getContext('2d');
  g.setTransform(T.S, 0, 0, T.S, 0, 0);
  drawMap(g, PAPER_PAL);
  drawPaperExtras(g);
  const clip = (gg) => { gg.beginPath(); clipPoly.forEach(([x, y], i) => (i ? gg.lineTo(x, y) : gg.moveTo(x, y))); gg.closePath(); gg.clip(); };
  g.save(); clip(g); drawMap(g, XR_PAL); drawNet(g, false);
  // glass edge falloff inside the rim
  const eg = g.createRadialGradient(mc[0], mc[1], mr * 0.7, mc[0], mc[1], mr * 1.25); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = eg; g.fillRect(0, 0, MW, MH);
  g.restore();
  card.map.needsUpdate = true;
  const em = T.canvas(MW * T.S, MH * T.S), eg2 = em.getContext('2d');
  eg2.fillStyle = '#000'; eg2.fillRect(0, 0, em.width, em.height); eg2.setTransform(T.S, 0, 0, T.S, 0, 0);
  eg2.save(); clip(eg2); drawNet(eg2, true); eg2.restore();
  const mat = card.mesh.material; mat.emissiveMap = Wd.canvasTex(em); mat.emissive.set('#ffffff'); mat.emissiveIntensity = 0.72; mat.needsUpdate = true;

  // ── board + light ──
  const board = Wd.A.children.find((m) => m.isMesh && m.geometry.parameters && m.geometry.parameters.width === 72);
  board.material.color.set('#bcc8e4');
  Wd.hemi.intensity = 0.09; Wd.hemi.color.set('#9ea6b3'); Wd.hemi.groundColor.set('#050506');
  const HC = V(L.x - 0.1, L.y - 0.1, 0);
  const KP = V(HC.x - 2.6, HC.y + 4.4, 10);
  Wd.key.color.set('#ffeedd'); Wd.key.position.copy(KP); Wd.key.target.position.copy(HC); Wd.key.target.updateMatrixWorld();
  Wd.key.angle = P.ka ?? 0.36; Wd.key.penumbra = 0.6; Wd.key.intensity = 3.0; Wd.key.shadow.radius = 6;
  const spill = new THREE.SpotLight('#b4bccb', P.sp ?? 0.3, 0, 0.75, 1.0, 0);
  spill.position.set(0, 1, 15); spill.target.position.set(0, 0, 0); Wd.A.add(spill, spill.target);
  // warm rim light grazing the lens metal from behind-right
  const rimL = new THREE.PointLight('#ffb07a', 6, 6, 2); rimL.position.copy(L).add(V(1.6, 1.4, 1.2)); Wd.A.add(rimL);
  Wd.updateShadows([card, ...under]);
  // soft orange spill of the hidden layer onto the glass interior / metal
  Wd.halo(V(L.x, L.y, 0.4), 2.6, '#ff4d00', { a: 0.12, parent: Wd.A });

  Wd.render({ focus: Wd.depthOf(V(L.x, L.y, 0.4)), aperture: 520, maxBlur: 14, tint: 0, vig: 0.62, ca: 0.8, exposure: 1.0, bloom: [0.5, 0.5, 0.92] });

  // ── 2D: glass highlights + callout (exact colours, crisp type) ──
  const hud = T.canvas(W, H), h = hud.getContext('2d');
  h.save(); h.beginPath(); scrRing.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); h.closePath(); h.clip();
  const sc = scrRing.reduce((a, p) => [a[0] + p[0] / scrRing.length, a[1] + p[1] / scrRing.length], [0, 0]);
  const srx = (Math.max(...scrRing.map((p) => p[0])) - Math.min(...scrRing.map((p) => p[0]))) / 2;
  const sry = (Math.max(...scrRing.map((p) => p[1])) - Math.min(...scrRing.map((p) => p[1]))) / 2;
  const sh = h.createLinearGradient(sc[0] - srx, sc[1] - sry, sc[0] + srx * 0.4, sc[1] + sry * 0.4);
  sh.addColorStop(0, 'rgba(255,248,240,.13)'); sh.addColorStop(0.45, 'rgba(255,248,240,.03)'); sh.addColorStop(0.46, 'rgba(255,248,240,0)'); sh.addColorStop(1, 'rgba(255,248,240,0)');
  h.fillStyle = sh; h.fillRect(0, 0, W, H);
  // specular arcs on the glass
  h.lineCap = 'round';
  h.strokeStyle = 'rgba(255,250,244,.5)'; h.lineWidth = 3.2; h.shadowColor = 'rgba(255,250,244,.8)'; h.shadowBlur = 10;
  h.beginPath(); h.ellipse(sc[0], sc[1], srx * 0.88, sry * 0.88, 0, Math.PI * 1.08, Math.PI * 1.42); h.stroke();
  h.strokeStyle = 'rgba(255,250,244,.22)'; h.lineWidth = 2;
  h.beginPath(); h.ellipse(sc[0], sc[1], srx * 0.8, sry * 0.8, 0, Math.PI * 1.12, Math.PI * 1.3); h.stroke();
  h.strokeStyle = 'rgba(255,250,244,.14)'; h.lineWidth = 2.4;
  h.beginPath(); h.ellipse(sc[0], sc[1], srx * 0.9, sry * 0.9, 0, Math.PI * 0.12, Math.PI * 0.36); h.stroke();
  h.shadowBlur = 0;
  // measurement ticks just inside the rim
  h.strokeStyle = 'rgba(242,242,244,.35)'; h.lineWidth = 1.2;
  for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, k1 = 0.955, k2 = i % 6 ? 0.935 : 0.9; h.beginPath(); h.moveTo(sc[0] + Math.cos(a) * srx * k1, sc[1] + Math.sin(a) * sry * k1); h.lineTo(sc[0] + Math.cos(a) * srx * k2, sc[1] + Math.sin(a) * sry * k2); h.stroke(); }
  h.restore();
  // callout: leader line from the outer rim (upper right) to the labels
  const ca = P.ca, rx2 = (Math.max(...scrOuter.map((p) => p[0])) - Math.min(...scrOuter.map((p) => p[0]))) / 2, ry2 = (Math.max(...scrOuter.map((p) => p[1])) - Math.min(...scrOuter.map((p) => p[1]))) / 2;
  const so = scrOuter.reduce((a, p) => [a[0] + p[0] / scrOuter.length, a[1] + p[1] / scrOuter.length], [0, 0]);
  const p0 = [so[0] + Math.cos(ca) * (rx2 + 14), so[1] + Math.sin(ca) * (ry2 + 14)];
  const p1 = [p0[0] + P.d1[0], p0[1] + P.d1[1]], p2 = [p1[0] + P.len, p1[1]], fk = P.fs / 18;
  h.strokeStyle = 'rgba(242,242,244,.7)'; h.lineWidth = 1.5;
  h.beginPath(); h.moveTo(p0[0], p0[1]); h.lineTo(p1[0], p1[1]); h.lineTo(p2[0], p2[1]); h.stroke();
  h.fillStyle = C.sig; h.beginPath(); h.arc(p0[0], p0[1], 4, 0, TAU); h.fill();
  h.fillStyle = C.t1; h.beginPath(); h.arc(p2[0], p2[1], 3, 0, TAU); h.fill();
  text(h, 'X-RAY · LAYER 02', p1[0] + 6, p1[1] - 16 * fk, { f: MONO, w: 500, size: P.fs, ls: 4, color: C.t1, shadow: 'rgba(5,5,6,1)', blur: 14 });
  h.fillStyle = C.sig; h.beginPath(); h.arc(p1[0] + 12 * fk, p1[1] + 29 * fk, 4.5 * fk, 0, TAU); h.fill();
  text(h, '3 ANOMALIES', p1[0] + 26 * fk, p1[1] + 35 * fk, { f: MONO, w: 500, size: P.fs, ls: 4, color: C.sig, shadow: 'rgba(5,5,6,1)', blur: 14 });
  dbg.push(`callout ${p0.map(Math.round)} → ${p2.map(Math.round)}`);
  console.warn('[v5_xray] ' + dbg.join(' | '));

  const comp = T.canvas(W, H), cg = comp.getContext('2d');
  cg.drawImage(gl, 0, 0, W, H); cg.drawImage(hud, 0, 0);
  finish(out, comp, { caption: P.caption, active: P.active });
}

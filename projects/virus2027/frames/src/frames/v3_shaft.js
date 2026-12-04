// v3_shaft — THE SHAFT. Looking straight down a deep cylindrical industrial shaft: ribbed graphite walls, catwalk
// ledges with railings, orange strip lights on every ring receding into haze, a faint orange glow far below.
// Signal layer (2D, crisp): floor labels B1–B4 along the left wall + a vertical depth gauge reading −2027 M.
import { THREE } from '../world.js';
import * as T from '../tex.js';
import { C, MONO, HEAD, rng, text, measure, finish, clamp } from '../brand.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const P = (s) => new URLSearchParams(location.search).get(s);
export const TAU = Math.PI * 2;
export { R, LV, NL, DEPTH };

let R = 6;          // shaft radius
let LV = 7;         // level height
let NL = 18;        // levels
let DEPTH = LV * NL;
const NA = 12;        // lights per ring

// ── textures ──
function wallTex() {
  const w = 512, h = 1024, cv = T.canvas(w, h), g = cv.getContext('2d'), r = rng(31);
  g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h);
  // grime / mottling
  for (let i = 0; i < 2600; i++) { const a = r() * 0.08; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(120,120,128,${a * 0.5})`; const s = 2 + r() * 26; g.fillRect(r() * w, r() * h, s, s * (0.4 + r())); }
  // vertical streaks
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`; g.fillRect(r() * w, r() * h * 0.5, 1 + r() * 3, 80 + r() * 500); }
  // plate seams
  g.fillStyle = 'rgba(0,0,0,.55)';
  for (const y of [0, 340, 700]) g.fillRect(0, y, w, 4);
  for (const x of [0, 256]) g.fillRect(x, 0, 4, h);
  g.fillStyle = 'rgba(160,160,170,.12)';
  for (const y of [4, 344, 704]) g.fillRect(0, y, w, 1.5);
  // rivets
  for (const y of [14, 354, 714]) for (let x = 12; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(x + 1, y + 1, 3.2, 0, TAU); g.fill(); g.fillStyle = 'rgba(170,170,180,.35)'; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
  // dark band where the ledge meets the wall (bottom of tile)
  const gr = g.createLinearGradient(0, h - 140, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.7)');
  g.fillStyle = gr; g.fillRect(0, h - 140, w, 140);
  return cv;
}
// emissive: the strip light itself + its warm pool on the wall (orange kept ≤ 1)
function glowTex() {
  const w = 512, h = 1024, cv = T.canvas(w, h), g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = 560;
  g.save(); g.translate(cx, cy); g.scale(1.25, 1.6);
  const rg = g.createRadialGradient(0, 0, 4, 0, 0, 230);
  rg.addColorStop(0, 'rgba(255,77,0,.55)'); rg.addColorStop(0.25, 'rgba(230,60,0,.22)'); rg.addColorStop(0.6, 'rgba(160,40,0,.07)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 230, 0, TAU); g.fill(); g.restore();
  // strip housing + tube
  g.fillStyle = '#3a1000'; g.fillRect(cx - 120, cy - 13, 240, 26);
  g.fillStyle = '#ff4d00'; g.fillRect(cx - 108, cy - 7, 216, 14);
  g.fillStyle = '#ff6a26'; g.fillRect(cx - 100, cy - 3, 200, 6);
  return cv;
}
function gratingTex() {
  const w = 512, h = 512, cv = T.canvas(w, h), g = cv.getContext('2d'), r = rng(9);
  g.fillStyle = '#111114'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#4a4a50'; g.lineWidth = 3;
  for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.strokeStyle = '#3a3a40'; g.lineWidth = 2;
  for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.25})`; const s = 4 + r() * 40; g.fillRect(r() * w, r() * h, s, s); }
  return cv;
}

export function buildShaft(Wd) {
  const A = Wd.A;
  // hide the evidence board
  for (const m of A.children) if (m.isMesh && m.geometry.parameters && m.geometry.parameters.width === 72) m.visible = false;
  const FOG = new THREE.Color(P('fogc') ?? '#1c0903');
  A.fog = new THREE.FogExp2(FOG, +(P('fog') ?? 0.026));
  A.background = new THREE.Color('#050506');
  Wd.key.intensity = 0; Wd.key.castShadow = false;
  Wd.hemi.intensity = +(P('hemi') ?? 0.35); Wd.hemi.color.set('#a7adb8'); Wd.hemi.groundColor.set('#1a0a04');

  // ── wall ──
  const wt = Wd.canvasTex(wallTex()); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(NA, NL);
  const et = Wd.canvasTex(glowTex()); et.wrapS = et.wrapT = THREE.RepeatWrapping; et.repeat.set(NA, NL);
  const wallMat = new THREE.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: 2.0, roughness: 0.62, metalness: 0.55, envMap: Wd.env, envMapIntensity: 0.25,
    emissive: new THREE.Color(1, 1, 1), emissiveMap: et, emissiveIntensity: +(P('em') ?? 1.0), side: THREE.BackSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, DEPTH, 144, 1, true), wallMat);
  wall.position.y = -DEPTH / 2; wall.rotation.y = Math.PI / NA * 0.5; A.add(wall);
  // shaft bottom: a dim ember floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ color: '#7a2400' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -DEPTH; A.add(floor);

  // ── ledges (catwalk rings) with railings ──
  const gt = Wd.canvasTex(gratingTex()); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(24, 1);
  const metal = new THREE.MeshStandardMaterial({ color: '#3c3c42', roughness: 0.45, metalness: 0.8, envMap: Wd.env, envMapIntensity: 0.35 });
  const grate = new THREE.MeshStandardMaterial({ map: gt, bumpMap: gt, bumpScale: 1, roughness: 0.55, metalness: 0.6, envMap: Wd.env, envMapIntensity: 0.3, side: THREE.DoubleSide });
  const ringLedge = (rIn, rOut, y, mat) => {
    const geo = new THREE.RingGeometry(rIn, rOut, 128, 1);
    // polar UVs: u around, v across
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), yy = pos.getY(i); uv.setXY(i, (Math.atan2(yy, x) / TAU + 1) % 1, (Math.hypot(x, yy) - rIn) / (rOut - rIn)); }
    const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; A.add(m); return m;
  };
  const LI = +(P('li') ?? 1.15);  // ledge width
  const postGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 6);
  const nPost = 36;
  const posts = new THREE.InstancedMesh(postGeo, metal, NL * nPost + 64);
  let pi = 0; const M4 = new THREE.Matrix4();
  for (let k = 1; k < NL; k++) {
    const y = -k * LV;
    ringLedge(R - LI, R, y, grate);
    // lip
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(R - LI, R - LI, 0.16, 128, 1, true), metal); lip.position.y = y - 0.06; A.add(lip);
    for (const [hy, tr] of [[0.95, 0.04], [0.5, 0.028]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R - LI + 0.05, tr, 6, 160), metal); t.rotation.x = Math.PI / 2; t.position.y = y + hy; A.add(t); }
    for (let i = 0; i < nPost; i++) { const a = (i / nPost) * TAU; M4.makeScale(1, 0.95, 1).setPosition((R - LI + 0.05) * Math.cos(a), y + 0.475, (R - LI + 0.05) * Math.sin(a)); posts.setMatrixAt(pi++, M4); }
    // heavy rib under the ledge
    const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.2, 8, 160), metal); rib.rotation.x = Math.PI / 2; rib.position.y = y - 0.35; A.add(rib);
  }

  // ── vertical struts + pipes ──
  const strutMat = new THREE.MeshStandardMaterial({ color: '#2c2c31', roughness: 0.5, metalness: 0.75, envMap: Wd.env, envMapIntensity: 0.3 });
  const r = rng(17);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.42, DEPTH + 2, 0.5), strutMat);
    s.position.set((R - 0.28) * Math.cos(a), -DEPTH / 2 + 1, (R - 0.28) * Math.sin(a)); s.rotation.y = -a; A.add(s);
  }
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU, pr = 0.1 + r() * 0.12;
    const pp = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, DEPTH + 2, 12), metal);
    pp.position.set((R - LI - 0.25 - pr) * Math.cos(a), -DEPTH / 2 + 1, (R - LI - 0.25 - pr) * Math.sin(a)); A.add(pp);
    // clamps on each level
    for (let k = 1; k < NL; k++) { const cl = new THREE.Mesh(new THREE.TorusGeometry(pr + 0.03, 0.03, 6, 16), metal); cl.rotation.x = Math.PI / 2; cl.position.set(pp.position.x, -k * LV + 2.5, pp.position.z); A.add(cl); }
  }

  // ── top: foreground catwalk ring + railing at the rim ──
  const gt2 = Wd.canvasTex(gratingTex()); gt2.wrapS = gt2.wrapT = THREE.RepeatWrapping; gt2.repeat.set(48, 3);
  const grate2 = grate.clone(); grate2.map = gt2; grate2.bumpMap = gt2;
  ringLedge(R, R + 8, 0, grate2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.28, 12, 192), metal); rim.rotation.x = Math.PI / 2; A.add(rim);
  for (const [hy, tr] of [[1.1, 0.06], [0.58, 0.045]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + 0.35, tr, 10, 220), metal); t.rotation.x = Math.PI / 2; t.position.y = hy; A.add(t); }
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; M4.makeScale(1.8, 1.1, 1.8).setPosition((R + 0.35) * Math.cos(a), 0.55, (R + 0.35) * Math.sin(a)); posts.setMatrixAt(pi++, M4); }
  posts.count = pi; A.add(posts);

  // ── light ──
  const pl = (y, I, d) => { const L = new THREE.PointLight('#ff5a14', I, d, 1.6); L.position.set(0, y, 0); A.add(L); return L; };
  pl(-4, +(P('l1') ?? 22), 26); pl(-17, 30, 30); pl(-34, 36, 40); pl(-60, 40, 60);
  const top = new THREE.PointLight('#ffb48a', +(P('lt') ?? 10), 18, 1.6); top.position.set(0, 3.5, -2); A.add(top);

  // glows: halo on each strip for the first levels (bloom food), big deep glow at the bottom
  const g0 = rng(4);
  for (let k = 0; k < 9; k++) for (let i = 0; i < NA; i++) {
    const a = ((i + 0.5) / NA) * TAU - Math.PI / NA * 0.5;
    const y = -(k + 1) * LV + LV * (1 - 560 / 1024);
    const p = V((R - 0.25) * Math.cos(-a), y, (R - 0.25) * Math.sin(-a));
    Wd.halo(p, 1.4, '#ff4d00', { a: 0.16 * Math.exp(-k * 0.28) * (0.8 + g0() * 0.4), parent: A });
  }
  Wd.halo(V(0, -DEPTH * 0.72, 0), 26, '#ff4d00', { a: 0.16, parent: A });
  Wd.halo(V(0, -DEPTH * 0.82, 0), 12, '#ff6a26', { a: 0.18, parent: A });
  // haze motes
  for (let i = 0; i < 140; i++) { const a = g0() * TAU, d = Math.sqrt(g0()) * (R - 1.4), y = -2 - g0() * 40; Wd.halo(V(Math.cos(a) * d, y, Math.sin(a) * d), 0.03 + g0() * 0.05, '#ffb080', { a: 0.15 + g0() * 0.3, parent: A }); }

}

export default async function ({ out, gl, Wd }) {
  buildShaft(Wd);
  // ── camera: above the rim on the near side, looking down the axis with a slight tilt ──
  const cam = Wd.camera;
  cam.fov = +(P('fov') ?? 70); cam.far = 220; cam.near = 0.3; cam.updateProjectionMatrix();
  const cp = V(+(P('cx') ?? 0), +(P('cy') ?? 3.2), +(P('cz') ?? 2.6));
  const th = +(P('th') ?? 0.13);
  cam.position.copy(cp); cam.up.set(0, 0, -1);
  cam.lookAt(cp.clone().add(V(0, -Math.cos(th), -Math.sin(th))));
  cam.updateMatrixWorld();
  const proj = (v) => { const q = v.clone().project(cam); return [(q.x + 1) * 960, (1 - q.y) * 540]; };

  // ── signal layer (2D, crisp) ──
  const hud = T.canvas(1920, 1080), h = hud.getContext('2d');
  const VP = proj(V(0, -DEPTH, 0));
  const dbg = ['VP ' + VP.map(Math.round)];
  // floor labels on the left wall, deeper = smaller
  const FL = [['B1', 'SIGNAL', 1], ['B2', 'VIRA', 3], ['B3', 'CORE', 6], ['B4', '2027', 11]];
  FL.forEach(([b, name, k], j) => {
    const y = -k * LV + 1.2;
    const ang = Math.PI + 0.32;  // left wall, slightly toward the far side
    const wp = V((R - 0.1) * Math.cos(ang), y, (R - 0.1) * Math.sin(ang));
    const [sx, sy] = proj(wp);
    const sc = clamp(1.25 - j * 0.2, 0.62, 1.2);
    const last = j === FL.length - 1;
    const dotA = last ? 1 : 0.9;
    h.fillStyle = last ? C.sig : `rgba(242,242,244,${dotA})`; h.beginPath(); h.arc(sx, sy, 3.2 * sc, 0, TAU); h.fill();
    const L = 46 * sc;
    h.strokeStyle = 'rgba(242,242,244,.55)'; h.lineWidth = 1.3; h.beginPath(); h.moveTo(sx + 6 * sc, sy); h.lineTo(sx + L, sy); h.stroke();
    const bs = 40 * sc, ms = 17 * sc;
    const tx = sx + L + 10 * sc;
    text(h, b, tx, sy + bs * 0.36, { size: bs, ls: 2, color: last ? C.sig : C.t1, shadow: 'rgba(5,5,6,.9)', blur: 14 });
    const bw = measure(h, b, { size: bs, ls: 2 });
    text(h, '·  ' + name, tx + bw + 10 * sc, sy + ms * 0.36, { f: MONO, w: 500, size: ms, ls: 3.5 * sc, color: last ? C.sig2 : C.t2, shadow: 'rgba(5,5,6,.9)', blur: 12 });
    dbg.push(`${b} ${Math.round(sx)},${Math.round(sy)}`);
  });

  // depth gauge (right)
  const gx = 1752, gy0 = 118, gy1 = 712, MAXD = 2400;
  const ym = (d) => gy0 + (gy1 - gy0) * (d / MAXD);
  text(h, 'DEPTH', gx + 4, gy0 - 34, { f: MONO, w: 500, size: 14, ls: 4, color: C.t2, align: 'right' });
  h.fillStyle = 'rgba(242,242,244,.5)'; h.fillRect(gx, gy0, 1.5, gy1 - gy0);
  for (let d = 0; d <= MAXD; d += 25) {
    const y = Math.round(ym(d)) + 0.5, major = d % 500 === 0, mid = d % 100 === 0;
    const L = major ? 22 : mid ? 12 : 6;
    h.fillStyle = `rgba(242,242,244,${major ? 0.8 : mid ? 0.5 : 0.28})`; h.fillRect(gx - L, y - 0.5, L, major ? 1.5 : 1);
    if (major) text(h, d === 0 ? '0' : `−${d}`, gx - 32, y + 5, { f: MONO, size: 13, ls: 1.5, color: C.t3, align: 'right' });
  }
  // floors on the gauge
  [['B1', 300], ['B2', 900], ['B3', 1500], ['B4', 2027]].forEach(([b, d]) => {
    const y = ym(d);
    text(h, b, gx + 14, y + 5, { f: MONO, w: 500, size: 13, ls: 2, color: b === 'B4' ? C.sig2 : C.t3 });
  });
  // travelled segment + current marker
  const yc = ym(2027);
  h.fillStyle = 'rgba(255,77,0,.85)'; h.fillRect(gx - 1, gy0, 3.5, yc - gy0);
  h.fillStyle = C.sig; h.beginPath(); h.moveTo(gx - 30, yc); h.lineTo(gx - 44, yc - 8); h.lineTo(gx - 44, yc + 8); h.closePath(); h.fill();
  h.fillRect(gx - 30, yc - 1, 34, 2);
  // readout
  const rs = 64, rx = gx - 56, ry = yc + 22;
  const nW = measure(h, '2027', { size: rs, ls: 2 }), mW = measure(h, 'M', { size: rs * 0.5, ls: 2 });
  const x0 = rx - mW - 12 - nW - 26;
  h.fillStyle = C.t1; h.fillRect(x0, ry - rs * 0.37, 18, 5);
  text(h, '2027', x0 + 26, ry, { size: rs, ls: 2, color: C.t1, shadow: 'rgba(5,5,6,.85)', blur: 16 });
  text(h, 'M', rx - mW, ry, { size: rs * 0.5, ls: 2, color: C.sig2 });
  text(h, 'CURRENT', rx, ry - rs - 8, { f: MONO, w: 500, size: 13, ls: 4, color: C.t3, align: 'right' });

  // ── render ──
  const focus = Wd.depthOf(V(0, -14, 0));
  Wd.render({ focus, aperture: +(P('ap') ?? 70), maxBlur: 16, tint: 0, vig: 0.66, ca: 0.8, exposure: +(P('ex') ?? 1.0), bloom: [+(P('bs') ?? 0.7), 0.55, +(P('bt') ?? 0.55)] });
  console.warn('[v3_shaft] ' + dbg.join(' | '));
  const comp = T.canvas(1920, 1080), cg = comp.getContext('2d');
  cg.drawImage(gl, 0, 0, 1920, 1080); cg.drawImage(hud, 0, 0);
  finish(out, comp, { caption: 'THE SHAFT ONLY GOES ONE WAY', active: 1 });
}

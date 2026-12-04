// p3_shaft — THE SHAFT, 9:16. Straight down the shaft: rings recede to a glowing orange core in the middle of the
// hero zone; big floor tags on the walls, a big depth readout −2027 M with a vertical gauge. Scene from v3_shaft.js.
import { THREE } from '../world.js';
import * as T from '../tex.js';
import { C, MONO, rng, text, measure, finish, clamp } from '../brand.js';
import { buildShaft, R, LV, DEPTH, TAU } from './v3_shaft.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const P = (s) => new URLSearchParams(location.search).get(s);

export default async function ({ out, gl, Wd }) {
  buildShaft(Wd);
  const A = Wd.A;
  // darker, deeper: graphite metal, orange only from the strips and the core
  A.fog.color.set(P('fogc') ?? '#0e0503'); A.fog.density = +(P('fog') ?? 0.015);
  Wd.hemi.intensity = +(P('hemi') ?? 0.14);
  A.traverse((o) => { if (o.isPointLight) o.intensity *= +(P('lk') ?? 0.35); });
  // the core: an unfogged ember disc at the bottom so the rings converge on a glowing point
  const core = new THREE.Mesh(new THREE.CircleGeometry(R - 0.2, 64), new THREE.MeshBasicMaterial({ color: P('cc') ?? '#6e1e00', fog: false }));
  core.rotation.x = -Math.PI / 2; core.position.y = -DEPTH + 0.5; A.add(core);
  // brighter core far below for the phone: the rings should visibly converge on it
  Wd.halo(V(0, -DEPTH * 0.6, 0), 34, '#ff4d00', { a: +(P('core') ?? 0.5), parent: A });
  Wd.halo(V(0, -DEPTH * 0.7, 0), 7, '#ff6a26', { a: 0.35, parent: A });

  // ── camera: straight down, tilted so the vanishing point sits at y≈660 (centre of the hero zone) ──
  const cam = Wd.camera;
  cam.aspect = 1080 / 1920; cam.fov = +(P('fov') ?? 78); cam.far = 220; cam.near = 0.3; cam.updateProjectionMatrix();
  const cp = V(+(P('cx') ?? 0), +(P('cy') ?? 3.0), +(P('cz') ?? -1.6));
  const f = 960 / Math.tan((cam.fov * Math.PI) / 360);
  const th = Math.atan((960 - +(P('vp') ?? 660)) / f);
  cam.position.copy(cp); cam.up.set(0, 0, -1);
  cam.lookAt(cp.clone().add(V(0, -Math.cos(th), Math.sin(th))));
  cam.updateMatrixWorld();
  const proj = (v) => { const q = v.clone().project(cam); return [(q.x + 1) * 540, (1 - q.y) * 960]; };

  // ── signal layer (2D, crisp) ──
  const hud = T.canvas(1080, 1920), h = hud.getContext('2d');
  const VP = proj(V(0, -DEPTH, 0));
  const dbg = ['VP ' + VP.map(Math.round)];
  // floor tags: alternate left/right walls so they stair down toward the core
  const DA = Math.PI + +(P('la') ?? 0.75);  // one wall line running up-left from the core: tags stair down toward it
  const FL = [['B1', 'SIGNAL', 1, DA], ['B2', 'VIRA', 2, DA], ['B3', 'CORE', 4, DA], ['B4', '2027', 8, DA]];
  FL.forEach(([b, name, k, ang], j) => {
    const y = -k * LV + 1.4;
    const wp = V((R - 0.1) * Math.cos(ang), y, (R - 0.1) * Math.sin(ang));
    let [sx, sy] = proj(wp);
    const left = true;
    const sc = clamp(1.15 - j * 0.12, 0.7, 1.2), last = j === 3;
    const bs = 66 * sc, ms = 30 * sc, L = 54 * sc;
    const tw = measure(h, b, { size: bs, ls: 2 }) + 14 + measure(h, '· ' + name, { f: MONO, w: 500, size: ms, ls: 3 });
    // keep inside x 60…930
    if (left) sx = Math.max(sx, 66); else sx = Math.min(sx, 924);
    const dir = left ? 1 : -1;
    h.fillStyle = last ? C.sig : C.t1; h.beginPath(); h.arc(sx, sy, 5 * sc, 0, TAU); h.fill();
    h.strokeStyle = 'rgba(242,242,244,.6)'; h.lineWidth = 2; h.beginPath(); h.moveTo(sx + dir * 10 * sc, sy); h.lineTo(sx + dir * L, sy); h.stroke();
    const tx = left ? sx + L + 12 : sx - L - 12 - tw;
    text(h, b, tx, sy + bs * 0.36, { size: bs, ls: 2, color: last ? C.sig : C.t1, shadow: 'rgba(5,5,6,.95)', blur: 18 });
    const bw = measure(h, b, { size: bs, ls: 2 });
    text(h, '· ' + name, tx + bw + 14, sy + ms * 0.36, { f: MONO, w: 500, size: ms, ls: 3, color: last ? C.sig2 : C.t2, shadow: 'rgba(5,5,6,.95)', blur: 14 });
    dbg.push(`${b} ${Math.round(sx)},${Math.round(sy)}`);
  });

  // depth gauge: vertical, right edge of the safe zone; big readout at the top
  const gx = 905, gy0 = 370, gy1 = 1060, MAXD = 2400;
  const ym = (d) => gy0 + (gy1 - gy0) * (d / MAXD);
  h.fillStyle = 'rgba(242,242,244,.45)'; h.fillRect(gx, gy0, 2, gy1 - gy0);
  for (let d = 0; d <= MAXD; d += 50) {
    const y = Math.round(ym(d)), major = d % 500 === 0, mid = d % 100 === 0;
    const L = major ? 30 : mid ? 16 : 8;
    h.fillStyle = `rgba(242,242,244,${major ? 0.85 : mid ? 0.5 : 0.28})`; h.fillRect(gx - L, y - 1, L, major ? 2 : 1.5);
  }
  const yc = ym(2027);
  h.fillStyle = 'rgba(255,77,0,.9)'; h.fillRect(gx - 1, gy0, 4, yc - gy0);
  h.fillStyle = C.sig; h.beginPath(); h.moveTo(gx - 36, yc); h.lineTo(gx - 56, yc - 12); h.lineTo(gx - 56, yc + 12); h.closePath(); h.fill();
  h.fillRect(gx - 36, yc - 1.5, 44, 3);
  text(h, '0', gx - 40, gy0 + 10, { f: MONO, size: 26, color: C.t3, align: 'right' });
  // big readout (top)
  const rs = 150, ry = 300, rx = 930;
  const mW = measure(h, 'M', { size: 76, ls: 2 }), nW = measure(h, '2027', { size: rs, ls: 4 });
  const nx = rx - mW - 16 - nW;
  h.fillStyle = C.t1; h.fillRect(nx - 52, ry - rs * 0.37, 38, 10);
  text(h, '2027', nx, ry, { size: rs, ls: 4, color: C.t1, shadow: 'rgba(5,5,6,.9)', blur: 24 });
  text(h, 'M', rx - mW, ry, { size: 76, ls: 2, color: C.sig });
  text(h, 'DEPTH · DESCENDING', rx, ry - rs + 6, { f: MONO, w: 500, size: 26, ls: 5, color: C.t2, align: 'right' });

  // ── render ──
  const focus = Wd.depthOf(V(0, -12, 0));
  Wd.render({ focus, aperture: +(P('ap') ?? 70), maxBlur: 18, tint: 0, vig: 0.62, ca: 0.8, exposure: +(P('ex') ?? 1.0), bloom: [+(P('bs') ?? 0.7), 0.55, +(P('bt') ?? 0.55)] });
  console.warn('[p3_shaft] ' + dbg.join(' | '));
  const comp = T.canvas(1080, 1920), cg = comp.getContext('2d');
  cg.drawImage(gl, 0, 0, 1080, 1920); cg.drawImage(hud, 0, 0);
  finish(out, comp, { caption: 'THE SHAFT ONLY GOES ONE WAY', active: 1 });
}

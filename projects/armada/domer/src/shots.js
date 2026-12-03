// Ключевые кадры (для согласования стиля): камера на доске + слой «Сигнала» + низ кадра (субтитры и логотип).
import * as Wd from './world.js';
import { THREE } from './world.js';
import { C, W, H, rng, lerp, font, text, captions, lockup, band, grain, logoIntro, LOGO_Y } from './brand.js';
import * as T from './tex.js';
import { build, cards, pins, threads } from './board.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const layers = {};
function layer(id, scene = Wd.B) { const g = new THREE.Group(); g.visible = false; scene.add(g); layers[id] = g; return g; }
const lbl = (parts, o = {}) => T.label(parts, o);

// ── монета: аверс $1 «случилось», реверс $0 «не случилось» ──
function arcText(x, s, cx, cy, r, size, col) {
  x.save(); x.font = font(600, size, 'Golos Text'); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ls = size * 0.42, ws = [...s].map((ch) => x.measureText(ch).width + ls), tot = ws.reduce((a, b) => a + b, 0);
  let a = -Math.PI / 2 - tot / r / 2;
  for (let i = 0; i < s.length; i++) { a += ws[i] / 2 / r; x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.rotate(a + Math.PI / 2); x.fillText(s[i], 0, 0); x.restore(); a += ws[i] / 2 / r; }
  x.restore();
}
function coinFace(label, arc) {
  const n = 1024, c = T.canvas(n, n), g = c.getContext('2d'), b = T.canvas(n, n), h = b.getContext('2d'), cx = n / 2, cy = n / 2;
  const gr = g.createRadialGradient(cx * 0.78, cy * 0.7, 30, cx, cy, n * 0.56);
  gr.addColorStop(0, '#f6f6fa'); gr.addColorStop(0.6, '#d3d4de'); gr.addColorStop(1, '#a6a7b6');
  g.fillStyle = gr; g.fillRect(0, 0, n, n); h.fillStyle = '#7a7a7a'; h.fillRect(0, 0, n, n);
  const both = (fn) => { fn(g, true); fn(h, false); };
  both((x, a) => { x.strokeStyle = a ? '#eceef4' : '#ffffff'; x.lineWidth = 40; x.beginPath(); x.arc(cx, cy, n * 0.468, 0, 6.283); x.stroke(); });
  both((x, a) => { x.strokeStyle = a ? 'rgba(84,85,100,.5)' : '#3a3a3a'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, n * 0.418, 0, 6.283); x.stroke(); });
  both((x, a) => { x.fillStyle = a ? 'rgba(100,101,116,.55)' : '#ffffff'; for (let i = 0; i < 80; i++) { const t = (i / 80) * 6.283; x.beginPath(); x.arc(cx + Math.cos(t) * n * 0.392, cy + Math.sin(t) * n * 0.392, 5, 0, 6.283); x.fill(); } });
  both((x, a) => text(x, label, cx, cy + 156, { size: 440, w: 500, color: a ? '#9596a4' : '#ffffff', align: 'center' }));
  both((x, a) => arcText(x, arc, cx, cy, n * 0.338, 44, a ? '#707182' : '#ffffff'));
  return [c, b];
}
function ridgesTex() {
  const c = T.canvas(2048, 32), g = c.getContext('2d');
  for (let x = 0; x < 2048; x += 8) { g.fillStyle = (x / 8) % 2 ? '#ffffff' : '#4a4a4a'; g.fillRect(x, 0, 8, 32); }
  return c;
}

// ── слои «Сигнала» для кадров ─────────────────────────────
function buildHook() {
  const g = layer('hook');
  const R = cards.find((c) => c.id === 'receipt');
  const Hd = R.at(18, 236, 0.3), S = V(Hd.x - 2.45, Hd.y - 1.75, 1.55);
  const P = (u) => V(lerp(S.x, Hd.x, Math.pow(u, 0.9)), S.y + (Hd.y - S.y) * Math.pow(u, 2.5), lerp(S.z, Hd.z, Math.pow(u, 1.6)));
  const pts = []; for (let i = 0; i <= 90; i++) pts.push(P(i / 90));
  Wd.area(pts, S.y - 0.04, C.sig, { a: 0.3, parent: g });
  for (let i = 2; i < 70; i++) Wd.disc(P(i / 70), 0.024, C.sig, { k: 3, parent: g });
  const r = rng(8);
  for (let i = 0; i < 60; i++) { const u = 0.04 + r() * 0.9, p = P(u); p.y += (r() - 0.5) * 0.8 * (1 - u); p.x += (r() - 0.5) * 0.3; Wd.disc(p, 0.016, '#aaacb8', { k: 0.35 + 0.35 * r(), parent: g }); }
  Wd.disc(S, 0.065, C.t1, { k: 1.4, parent: g }); Wd.halo(S, 0.6, C.t1, { a: 0.3, parent: g });
  const m1 = Wd.labelMesh(lbl([['$4 000', C.t1]]), { h: 0.3, anchor: [0, 0], parent: g, tint: 1.05 }); m1.position.copy(S).add(V(-0.12, 0.2, 0));
  const m2 = Wd.labelMesh(lbl([['ставка', C.t2]], { f: 'Golos Text', w: 500 }), { h: 0.14, anchor: [0, 1], parent: g }); m2.position.copy(S).add(V(-0.1, -0.16, 0));
  Wd.disc(Hd, 0.07, C.sig, { k: 4, parent: g }); Wd.halo(Hd, 0.7, C.sig, { a: 0.55, parent: g });
  layers.hook.accent = Hd.clone().add(V(-0.35, 0, 0.4));
  layers.hook.keyAt = R.at(340, 360, 0);
  motes(g, V(Hd.x, Hd.y - 0.6), 12, 3);
  layers.hook.focus = R.at(340, 330, 0.05);
}
function buildCoin() {
  const g = layer('coin');
  Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: g });
  const [ft, bt] = coinFace('$1', 'СЛУЧИЛОСЬ'), [fb, bb] = coinFace('$0', 'НЕ СЛУЧИЛОСЬ');
  const tex = (c, s) => Wd.canvasTex(c, s);
  const m = Wd.coin(tex(ft, true), tex(fb, true), tex(bt, false), tex(bb, false), (() => { const t = tex(ridgesTex(), false); t.wrapS = THREE.RepeatWrapping; return t; })(), { parent: g });
  m.geometry.rotateY(Math.PI / 2);
  m.rotation.order = 'YXZ'; m.rotation.set(Math.PI / 2 - 0.42, 0.5, 0.06);
  m.position.set(-10.25, 3.75, 2.2);
  layers.coin.coin = m;
  // 100 точек = 100¢; две — фиолетовые
  const x0 = -7.95, y0 = 4.95, st = 0.205, z = 2.0, slots = [];
  for (let i = 0; i < 100; i++) slots.push(V(x0 + (i % 10) * st, y0 - Math.floor(i / 10) * st, z));
  const r = rng(4), E = V(-9.3, 3.95, 2.3), FILLED = 82;
  slots.forEach((p, i) => {
    if (i < FILLED) {
      const hot = i < 2;
      Wd.disc(p, hot ? 0.062 : 0.05, hot ? C.sig : '#55566a', { k: hot ? 3.2 : 1, parent: g });
      if (hot) Wd.halo(p, 0.6, C.sig, { a: 0.8, parent: g });
    } else {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.05, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#55566a'), transparent: true, opacity: 0.8 }));
      ring.position.copy(p); g.add(ring);
    }
  });
  // в полёте — 9 точек от края монеты к пустым ячейкам
  for (let j = 0; j < 9; j++) {
    const p = slots[FILLED + j * 2], u = 0.3 + 0.62 * (j / 8);
    const c1 = V((E.x + p.x) / 2 - 0.2, Math.min(E.y, p.y) - 0.55, 2.7);
    const q = (t) => V((1 - t) * (1 - t) * E.x + 2 * (1 - t) * t * c1.x + t * t * p.x, (1 - t) * (1 - t) * E.y + 2 * (1 - t) * t * c1.y + t * t * p.y, (1 - t) * (1 - t) * E.z + 2 * (1 - t) * t * c1.z + t * t * p.z);
    for (let k = 0; k < 7; k++) Wd.disc(q(Math.max(0, u - k * 0.028)), 0.05 * (1 - k * 0.12), '#8a8ba0', { k: 1.1 * (1 - k * 0.14), parent: g });
  }
  const pc = T.canvas(420, 160), pg = pc.getContext('2d');
  pg.strokeStyle = C.sig; pg.lineWidth = 5; pg.beginPath(); pg.roundRect(6, 6, 408, 148, 74); pg.stroke();
  const pill = Wd.canvasMesh(pc, st + 0.42, { tint: 1.8, parent: g }); pill.position.set(x0 + st / 2, y0, z);
  const hm = Wd.labelMesh(lbl([['КОНТРАКТ  =  $1  =  100¢', C.t2]], { f: 'Golos Text', w: 500, ls: 6 }), { h: 0.13, anchor: [0.5, 0], parent: g });
  hm.position.set(x0 + 4.5 * st, y0 + 0.33, z);
  const pm = Wd.labelMesh(lbl([['2¢', C.t1], ['  =  ', C.t3], ['2%', C.sig]]), { h: 0.5, anchor: [0.5, 0], parent: g, tint: 1.15 });
  pm.position.set(x0 + 4.5 * st, y0 - 9 * st - 0.82, z);
}
function plate(w, h) {
  const c = T.canvas(w, h), g = c.getContext('2d');
  g.fillStyle = 'rgba(16,17,21,.9)'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 28); g.fill();
  g.strokeStyle = 'rgba(236,237,241,.16)'; g.lineWidth = 3; g.stroke();
  return c;
}
function buildPope() {
  const g = layer('pope');
  const s1 = Wd.smoke({ w: 4.4, h: 7.2, alpha: 1, seed: 1, col: '#ffffff', parent: g }); s1.position.set(-5.15, -2.9, 1.1); s1.material.uniforms.col.value.multiplyScalar(1.35); s1.material.uniforms.time.value = 3.1;
  const s2 = Wd.smoke({ w: 3.0, h: 5.8, alpha: 0.75, seed: 7, parent: g }); s2.position.set(-4.3, -2.7, 1.9); s2.material.uniforms.time.value = 5.7;
  const s3 = Wd.smoke({ w: 2.4, h: 3.6, alpha: 0.55, seed: 3, col: '#cfc8ff', parent: g }); s3.position.set(-5.3, -5.0, 0.8); s3.material.uniforms.time.value = 1.3;
  const X = -4.05, Y = -4.3, Z = 2.7;
  const pl = Wd.canvasMesh(plate(660, 320), 2.3, { parent: g, order: 8 }); pl.position.set(X, Y + 0.22, Z - 0.02);
  const sub = Wd.labelMesh(lbl([['ПАПА РИМСКИЙ', C.t2]], { f: 'Golos Text', w: 500, ls: 7 }), { h: 0.12, anchor: [0.5, 1], parent: g }); sub.position.set(X, Y + 0.68, Z);
  const lm = Wd.labelMesh(lbl([['Лев XIV', C.t1]]), { h: 0.56, anchor: [0.5, 0], parent: g, tint: 1.15 }); lm.position.set(X, Y - 0.12, Z);
  motes(g, V(-6.5, -4), 10, 5);
}
function motes(g, c, n, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const p = V(c.x + (r() - 0.5) * 7, c.y + (r() - 0.5) * 4, 1.5 + r() * 4);
    Wd.halo(p, 0.14 + r() * 0.22, '#e6e3ff', { a: 0.05 + r() * 0.07, parent: g });
  }
}
function buildVance() {
  const g = layer('vance');
  Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: g });
  const z = 2.2, cx = 8.45, yV = -5.25, yP = -3.68, hV = 1.05, hP = 0.5;
  const word = (w, y, h, colOf, tintOf) => {
    const tmp = T.canvas(8, 8).getContext('2d'), size = 160, ls = size * 0.08;
    const ws = [...w].map((ch) => T.label([[ch, '#fff']], { size, ls }).tw);
    const tot = ws.reduce((a, b) => a + b, 0), k = h / size; let x = cx - (tot * k) / 2;
    const out = [];
    [...w].forEach((ch, i) => {
      const m = Wd.labelMesh(lbl([[ch, colOf(i)]], { ls }), { h, anchor: [0, 0], parent: g, tint: tintOf(i) });
      m.position.set(x, y, z); out.push([x + (ws[i] * k) / 2, ws[i] * k]); x += ws[i] * k;
    });
    return out;
  };
  const P = word('PENCE', yP, hP, (i) => (i < 2 ? C.t3 : C.t2), () => 1);
  const Vv = word('VANCE', yV, hV, (i) => (i < 2 ? C.sig : C.t1), (i) => (i < 2 ? 2.4 : 1.1));
  // зачёркнуто P, E; пунктир вниз к V, A
  P.forEach(([x, w], i) => {
    if (i > 1) return;
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, 0.035), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.t2).multiplyScalar(0.9), transparent: true }));
    bar.position.set(x, yP + hP * 0.34, z + 0.01); g.add(bar);
    for (let k = 0; k < 9; k++) Wd.disc(V(x, yP - 0.16 - k * 0.09, z), 0.014, C.sig, { k: 2, parent: g });
    Wd.halo(V(Vv[i][0], yV + hV * 0.35, z - 0.05), 1.2, C.sig, { a: 0.22, parent: g });
  });
  const t2 = Wd.labelMesh(lbl([['ВСЕГО ДВЕ БУКВЫ', C.t1]], { f: 'Golos Text', w: 500, ls: 7 }), { h: 0.14, anchor: [0.5, 0.5], parent: g }); t2.position.set(cx, yV - 0.4, z);
}
function buildLosses() {
  const g = layer('losses');
  const R1 = cards.find((c) => c.id === 'loss1'), R2 = cards.find((c) => c.id === 'loss2');
  layers.losses.keyAt = R1.at(620, 260, 0).lerp(R2.at(20, 260, 0), 0.5);
  layers.losses.focus = R1.at(640, 300, 0.05);
  motes(g, layers.losses.keyAt, 10, 9);
}
function buildFinale() {
  const g = layer('finale', Wd.A);
  // импульсы по нитям: «работу делят на всех»
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.sig).multiplyScalar(3.5) });
  const geo = new THREE.SphereGeometry(0.06, 16, 12);
  const r = rng(12);
  threads.forEach((t) => {
    const curve = t.geometry.parameters.path;
    for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(geo, mat); m.position.copy(curve.getPointAt(r())); g.add(m); }
  });
}

export async function init() {
  build(); buildHook(); buildCoin(); buildPope(); buildVance(); buildLosses(); buildFinale();
}

// ── кадры ──────────────────────────────────────────────────
// cam: цель на доске, смещение камеры, fov; focus: точка резкости; key: прожектор относительно цели
export const SHOTS = {
  hook: {
    cam: [V(7.75, 0.2), [-3.1, -2.4, 10.2], 30], focusLayer: 'hook', aperture: 950, maxBlur: 18, tint: 0.1,
    key: { off: [-4.5, 6.5, 12], angle: 0.34, intensity: 5.2 }, accent: 1.3, layers: ['hook'], bloom: [0.65, 0.5, 1.2],
    cap: ['Но самое интересное — это была не удача.', 7],
  },
  domer: {
    cam: [V(0.5, -0.5), [1.0, -2.4, 11.2], 30], focus: V(-0.3, 0.5, 0.05), aperture: 300, maxBlur: 12, tint: 0,
    key: { off: [-4.5, 6.5, 12], angle: 0.45, intensity: 4.8 }, layers: [], bloom: [0.6, 0.5, 1.25],
    cap: ['Бывший профессиональный покерист —', 2],
  },
  coin: {
    cam: [V(-8.55, 3.6), [0.55, -1.45, 10.3], 30], focus: V(-9.0, 3.9, 2.1), aperture: 420, maxBlur: 16, tint: 0.8,
    key: { off: [-4, 6, 12], angle: 0.5, intensity: 3.2 }, layers: ['coin'], bloom: [0.45, 0.4, 1.15],
    cap: ['Значит, рынок думает, что шанс — 2%.', 5],
  },
  pope: {
    cam: [V(-7.05, -4.75), [1.5, -2.2, 11.2], 30], focus: V(-8.3, -4.3, 0.05), aperture: 300, maxBlur: 12, tint: 0.14,
    key: { off: [-5, 6, 12], angle: 0.42, intensity: 4.9 }, layers: ['pope'], bloom: [0.6, 0.5, 1.2],
    cap: ['Прево становится папой Львом XIV.', 4],
  },
  vance: {
    cam: [V(8.5, -4.7), [0.35, -1.2, 10.6], 30], focus: V(8.5, -4.6, 2.2), aperture: 420, maxBlur: 16, tint: 0.8,
    key: { off: [-4.5, 6, 12], angle: 0.45, intensity: 3.6 }, layers: ['vance'],
    cap: ['Пенса, всего двумя буквами.', 3],
  },
  losses: {
    cam: [V(16.0, -2.45), [-1.2, -2.1, 10.4], 30], focusLayer: 'losses', aperture: 360, maxBlur: 14, tint: 0.06,
    key: { off: [-4.5, 6.5, 12], angle: 0.36, intensity: 4.6 }, layers: ['losses'], bloom: [0.6, 0.5, 1.25],
    cap: ['…не одобрят биржевые фонды на эфириум. Одобрили.', 7],
  },
  finale: {
    cam: [V(0, -0.9), [0, -3.2, 31], 30], focus: V(0, -1, 9), aperture: 640, maxBlur: 13, tint: 0.62,
    key: { off: [-6, 9, 26], angle: 0.75, intensity: 3.2 }, layers: ['finale'], threadGlow: 1.3, bloom: [0.5, 0.45, 1.0],
    cap: ['Ссылка — в описании. Заходи — посчитаем вместе.', 6], logo: true,
  },
};

export function shoot(id, out, glCanvas, frame = 0) {
  const s = SHOTS[id];
  Object.entries(layers).forEach(([k, g]) => (g.visible = s.layers.includes(k)));
  const [tg, off, fov] = s.cam;
  Wd.lookFrom(tg, off, fov);
  Wd.key.position.set(tg.x + s.key.off[0], tg.y + s.key.off[1], s.key.off[2]);
  const ka = s.layers.map((k) => layers[k].keyAt).find(Boolean) || V(tg.x, tg.y, 0);
  Wd.key.position.set(ka.x + s.key.off[0], ka.y + s.key.off[1], s.key.off[2]);
  Wd.key.target.position.copy(ka); Wd.key.target.updateMatrixWorld();
  Wd.key.angle = s.key.angle; Wd.key.intensity = s.key.intensity;
  const acc = s.layers.map((k) => layers[k].accent).find(Boolean);
  Wd.accent.intensity = acc ? s.accent || 2 : 0; if (acc) Wd.accent.position.copy(acc);
  window.THREAD_MAT.emissiveIntensity = s.threadGlow ? s.threadGlow : 0.55;
  Wd.updateShadows(cards);
  const fp = s.focus || layers[s.focusLayer].focus;
  Wd.render({ focus: Wd.depthOf(fp), aperture: s.aperture, maxBlur: s.maxBlur, tint: s.tint, vig: 0.55, ca: 0.8, bloom: s.bloom || [0.65, 0.5, 1.0] });
  out.drawImage(glCanvas, 0, 0, W, H);
  band(out, 1);
  if (s.logo) {
    const rg = out.createRadialGradient(W / 2, 420, 60, W / 2, 420, 640);
    rg.addColorStop(0, 'rgba(6,7,9,.78)'); rg.addColorStop(0.6, 'rgba(6,7,9,.45)'); rg.addColorStop(1, 'rgba(6,7,9,0)');
    out.fillStyle = rg; out.fillRect(0, 0, W, H);
    logoIntro(out, 2.2, W / 2, 318, 2.0);
    text(out, 'armadacommunity.com', W / 2, 652, { f: 'Golos Text', size: 34, w: 500, color: C.t2, align: 'center' });
  }
  captions(out, s.cap[0], s.cap[1]);
  if (!s.logo) lockup(out, W / 2, LOGO_Y, 1.3, 0.95);
  grain(out, frame, 0.06);
}

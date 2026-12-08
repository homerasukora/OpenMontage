// Общие помощники ролика: время по словам озвучки, огибающие, прозрачность слоёв, стеклянные плашки, снег.
import { THREE, C, F, W, H, cv, tex, txt, rr, rng, clamp } from '../styles/src/common.js';
export * from '../styles/src/common.js';
// метка раздела «+ 01 / …» в правом верхнем углу убрана по просьбе владельца (лишняя каша в кадре)
export function section() {}

export let TM = null;
export const SC = {};
export async function loadTiming() {
  TM = await (await fetch('timing.json')).json();
  for (const s of TM.scenes) SC[s.id] = s;
  return TM;
}
export const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
// время слова: wt('shares', 'двадцать') — начало; end=true — конец; n — номер вхождения
export function wt(id, word, n = 1, end = false) {
  let k = 0;
  for (const [w, t0, t1] of SC[id].words) if (norm(w).startsWith(norm(word)) && ++k === n) return end ? t1 : t0;
  throw new Error(`нет слова ${id}:${word}#${n}`);
}
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  out: (u) => 1 - Math.pow(1 - clamp(u), 3),
  inOut: (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; },
  back: (u) => { u = clamp(u); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); },
  lin: (u) => clamp(u),
};
export const ramp = (t, t0, d, f = E.inOut) => f(seg(t, t0, t0 + d));
// окно: проявление с t0, исчезновение к t1
export const win = (t, t0, t1, fi = 0.4, fo = 0.4) => Math.min(ramp(t, t0, fi, E.out), 1 - ramp(t, t1 - fo, fo, E.inOut));

// ── прозрачность целой группы (материалы запоминают исходную непрозрачность) ──
export function alpha(obj, a) {
  obj.visible = a > 0.004;
  if (!obj.visible) return;
  obj.traverse((o) => {
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    ms.forEach((m) => {
      if (m.userData.a0 === undefined) { m.userData.a0 = m.opacity ?? 1; m.userData.dw0 = m.depthWrite; m.userData.tr0 = m.transparent; }
      m.opacity = m.userData.a0 * a;
      m.transparent = m.userData.tr0 || a < 0.999;
      m.depthWrite = m.userData.dw0 && a > 0.98;
    });
  });
}

// ── стеклянная плашка (как в стиле «стол»): точка, ярлык моно, крупное значение ──
export function glassCv(w, h, { hot = false, r = 40 } = {}) {
  const c = cv(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(34,35,41,.88)'); gr.addColorStop(1, 'rgba(18,19,23,.88)');
  g.fillStyle = gr; rr(g, 4, 4, w - 8, h - 8, r); g.fill();
  g.strokeStyle = hot ? 'rgba(255,110,40,.55)' : 'rgba(255,255,255,.14)'; g.lineWidth = 3; rr(g, 5.5, 5.5, w - 11, h - 11, r - 2); g.stroke();
  const hl = g.createLinearGradient(0, 0, w, 0); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.5, hot ? 'rgba(255,120,50,.95)' : 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(r * 2, 5, w - r * 4, 3);
  return [c, g];
}
// плашка «● ЯРЛЫК    значение»
export function chipCv(label, value, { hot = false, w = 900, h = 190, sub = null } = {}) {
  const [c, g] = glassCv(w, h, { hot });
  g.fillStyle = hot ? C.or : C.t3; g.beginPath(); g.arc(64, h / 2, 13, 0, Math.PI * 2); g.fill();
  txt(g, label, 96, h / 2 + 17, { w: 500, size: 48, fam: F.mono, col: hot ? C.or : C.t2 });
  if (value) txt(g, value, w - 52, h / 2 + 26, { w: 800, size: 76, col: hot ? C.t1 : C.t2, align: 'right', track: -0.02 });
  return c;
}
// крупная надпись на стекле по центру
export function plaqueCv(text, { w = 1000, h = 230, size = 92, hot = false, col = C.t1, fam = F.disp, weight = 700, sub = null } = {}) {
  const [c, g] = glassCv(w, h, { hot, r: 46 });
  if (sub) {
    txt(g, sub, w / 2, h * 0.36, { w: 500, size: 34, fam: F.mono, col: hot ? C.or : C.t3, align: 'center', track: 0.04 });
    txt(g, text, w / 2, h * 0.36 + size * 1.05, { w: weight, size, fam, col, align: 'center', track: -0.02 });
  } else txt(g, text, w / 2, h / 2 + size * 0.36, { w: weight, size, fam, col, align: 'center', track: -0.02 });
  return c;
}
// плоскость с холстом (px холста на единицу мира), без тонмаппинга, пишет глубину (для DOF)
export function card(c, renderer, px = 200, { bright = 1, test = 0.01 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / px, c.height / px),
    new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, alphaTest: test, toneMapped: false }));
  m.material.color = new THREE.Color(bright, bright, bright);
  m.userData.cv = c;
  return m;
}
export function refresh(m) { m.material.map.needsUpdate = true; }

// ── снег: точки-хлопья с мягким краем, падают и чуть качаются; t — время сцены ──
let FLAKE = null;
export function snow(scene, renderer, { n = 700, box = [30, 16, 18], center = [0, 0, 0], size = 0.12, seed = 9 } = {}) {
  if (!FLAKE) {
    const c = cv(64, 64), g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.45, 'rgba(255,255,255,.8)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64); FLAKE = tex(c, renderer);
  }
  const R = rng(seed), base = [], pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) base.push([R() - 0.5, R(), R() - 0.5, 0.4 + R() * 0.6, R() * 6.28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: FLAKE, size, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.35), opacity: 1 });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  pts.userData.update = (t) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z, sp, ph] = base[i];
      const yy = ((y - t * 0.06 * sp) % 1 + 1) % 1;
      pos[i * 3] = center[0] + x * box[0] + Math.sin(t * 0.7 + ph) * 0.25;
      pos[i * 3 + 1] = center[1] + (yy - 0.5) * box[1];
      pos[i * 3 + 2] = center[2] + z * box[2];
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// метка «Иллюстрация» (по правилам ТЗ) — под меткой раздела справа
export function illus(ctx, a = 1, dark = false) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a;
  txt(ctx, 'ИЛЛЮСТРАЦИЯ', W - 72, 92, { w: 500, size: 22, fam: F.mono, col: dark ? 'rgba(11,11,12,.7)' : C.t3, align: 'right', track: 0.12 });
  ctx.restore();
}

// отражение в глянцевом полу, которое следует за анимированными объектами: sync() каждый кадр
export function mirror(scene, objs, { y = -3.3, refl = 0.16 } = {}) {
  const r = new THREE.Group(); r.scale.y = -1; r.position.y = 2 * y; scene.add(r);
  const pairs = [];
  for (const o of objs) {
    const q = o.clone(true); r.add(q);
    const src = [], dst = [];
    o.traverse((m) => src.push(m)); q.traverse((m) => dst.push(m));
    dst.forEach((m) => { if (m.material) { m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { x.transparent = true; x.depthWrite = false; }); } });
    pairs.push([src, dst]);
  }
  return () => {
    for (const [src, dst] of pairs) src.forEach((s, i) => {
      const d = dst[i]; d.position.copy(s.position); d.quaternion.copy(s.quaternion); d.scale.copy(s.scale); d.visible = s.visible;
      if (s.material && d.material) {
        const sm = Array.isArray(s.material) ? s.material : [s.material], dm = Array.isArray(d.material) ? d.material : [d.material];
        sm.forEach((m, k) => { dm[k].opacity = (m.opacity ?? 1) * refl; if (m.map && dm[k].map !== m.map) dm[k].map = m.map; });
      }
    });
  };
}

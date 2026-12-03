// «Как он живёт» (после «работа»), «Проигрыши», «4 правила», начало финала — визуализации на экране «Сигнала».
import { THREE } from './world.js';
import { C, lerp, clamp, seg, E, rng } from './brand.js';
import * as S from './stage.js';

const TAU = Math.PI * 2;

// ═════ 6 · КАК ОН ЖИВЁТ (новости → 100 ч в неделю → 128 000 рынков → сон 4–5 ч) ═════
export function lifeStage(X) {
  const { wt, ramp, win, alpha, remember, UPD, key, cue, SC, stageCam, MUS } = X, id = 'life', s = SC[id];
  const tMo = wt(id, 'утро'), tPo = wt(id, 'по'), tSp = wt(id, 'проводил'), tWe = wt(id, 'неделю', 1, true), tMk = wt(id, 'следил'), tMk1 = wt(id, 'рынков', 1, true), tSl = wt(id, 'спал'), tEnd = s.end + 0.6;
  // новости
  const G0 = S.sgrp('life-news'), news = S.cvMesh(G0, S.newsCv(4), 6.2, { x: 0, y: 1.2 });
  // неделя 7 × 24: 100 часов
  const G1 = S.sgrp('life-week'), cs = 0.31, gx = -12 * cs + cs / 2, gy = 2.75;
  const cells = [], lit = [];
  const order = (() => { const a = [...Array(168).keys()], r = rng(5); a.sort((p, q) => { const sp = p % 24 < 6 ? 1 : 0, sq = q % 24 < 6 ? 1 : 0; return sp - sq || r() - 0.5; }); return a; })();
  for (let i = 0; i < 168; i++) { const d = Math.floor(i / 24), h = i % 24; cells.push(S.plane(G1, cs * 0.8, cs * 0.8, '#2c2d38', 1, { x: gx + h * cs, y: gy - d * cs })); }
  order.slice(0, 100).forEach((i) => lit.push(S.plane(G1, cs * 0.8, cs * 0.8, C.sig, 2.0, { x: cells[i].position.x, y: cells[i].position.y, z: 0.01 })));
  const y24 = S.sword(G1, [['2024', C.t2]], 0.3, gx - cs / 2, gy + 0.32, { anchor: [0, 0], f: 'Golos Text' });
  const h100 = S.dynWord(G1, 0.95, 0, -0.75, { anchor: [0.5, 0], tint: 1.15, maxChars: 6, approx: true });
  const wk = S.sword(G1, [['в неделю', C.t2]], 0.3, 0, -1.2, { anchor: [0.5, 1], f: 'Golos Text' });
  // 128 000 рынков
  const G2 = S.sgrp('life-markets'), N = 6000, pos = new Float32Array(N * 3), r = rng(9);
  for (let i = 0; i < N; i++) { const a = r() * TAU, rr = Math.pow(r(), 0.55); pos[i * 3] = Math.cos(a) * rr * 3.1; pos[i * 3 + 1] = Math.sin(a) * rr * 2.0; pos[i * 3 + 2] = (r() - 0.5) * 1.6; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: new THREE.Color('#a59ef0'), size: 0.035, transparent: true, depthWrite: false, sizeAttenuation: true }));
  pts.position.set(-2.5, 1.15, 0); G2.add(pts);
  const one = S.dot(G2, -2.5, 1.15, 0.09, C.sig, 3.2, 0.9), oneG = S.glow(G2, -2.5, 1.15, 1.2, C.sig, 0.8);
  const m128 = S.dynWord(G2, 0.85, 4.3, 1.0, { anchor: [0.5, 0], tint: 1.15, maxChars: 8, approx: true });
  const mk = S.sword(G2, [['рынков', C.t2]], 0.3, 4.3, 0.62, { anchor: [0.5, 1], f: 'Golos Text' });
  // сутки: сектор сна
  const G3 = S.sgrp('life-sleep');
  const day = S.cvMesh(G3, S.dayCv(), 4.6, { x: 0, y: 1.25 }), sec = S.cvMesh(G3, S.sectorCv(4.5), 4.6, { x: 0, y: 1.25, z: 0.01, tint: 2.0 });
  const l45 = S.sword(G3, [['4–5 ч', C.t1]], 0.85, 0, 1.0, { anchor: [0.5, 0], tint: 1.1 });
  const lsl = S.sword(G3, [['сон', C.t2]], 0.3, 0, 0.62, { anchor: [0.5, 1], f: 'Golos Text' });
  [G0, G1, G2, G3].forEach(remember);
  UPD.push((t) => {
    const k0 = win(t, tMo - 0.3, tPo - 0.05, 0.5, 0.45); alpha(G0, k0);
    if (G0.visible) news.position.y = 1.35 - 0.4 * (1 - ramp(t, tMo - 0.3, 0.9, E.out)) + (t - tMo) * 0.08;
    const k1 = win(t, tPo - 0.15, tMk - 0.15, 0.5, 0.45); alpha(G1, k1);
    if (G1.visible) {
      const nl = 100 * ramp(t, tSp - 0.1, tWe - tSp + 0.1, (x) => x);
      cells.forEach((c) => alpha(c, k1 * 0.8)); lit.forEach((m, i) => alpha(m, k1 * clamp(nl - i)));
      h100.set(`${Math.round(nl)} ч`); alpha(h100, k1 * ramp(t, tSp - 0.1, 0.4)); alpha(wk, k1 * ramp(t, tWe - 0.5, 0.4));
    }
    const k2 = win(t, tMk - 0.2, tSl - 0.15, 0.5, 0.45); alpha(G2, k2);
    if (G2.visible) {
      const sp = 0.12 + 0.88 * ramp(t, tMk, tMk1 - tMk + 0.2, E.out); pts.scale.setScalar(sp); pts.rotation.z = (t - tMk) * 0.04; pts.rotation.y = 0.15 * Math.sin(t * 0.3);
      alpha(pts, k2 * ramp(t, tMk, 0.6)); alpha(one, k2 * (1 - ramp(t, tMk + 0.4, 0.6))); alpha(oneG, k2 * (1 - ramp(t, tMk + 0.4, 0.6)));
      const kc = ramp(t, tMk + 0.2, wt(id, 'тысячами') - tMk - 0.2, E.out); m128.set(String(Math.round((128000 * kc) / 1000) * 1000).replace(/\B(?=(\d{3})+(?!\d))/g, ' '));
      alpha(m128, k2 * ramp(t, tMk + 0.2, 0.3));
    }
    const k3 = win(t, tSl - 0.2, tEnd, 0.5, 0.6); alpha(G3, k3);
    if (G3.visible) { day.rotation.z = 0; alpha(sec, k3 * ramp(t, tSl + 0.2, 0.6)); sec.rotation.z = 0; }
  });
  key(tMo - 0.4, 2.2, stageCam(0.5, -5.9, { tint: 0.9, d: 10.5 }), { arc: 4, drift: [0.03, 0, -0.06] });
  cue(tMo - 0.4, 'whoosh', 0.8); cue(tPo, 'tick', 0.5); cue(tMk, 'scatter', 0.7); cue(tSl, 'pop', 0.5);
  MUS.push({ name: 'clock', t0: tSp - 0.3, t1: tSl + 1.5 });
}

// ═════ 7 · ПРОИГРЫШИ ═════
export function sceneLosses(X) {
  const { wt, ramp, win, alpha, remember, UPD, key, cue, SC, stageCam, MUS } = X, id = 'losses', s = SC[id];
  const t0 = s.start, t120 = wt(id, 'сто'), tLo = wt(id, 'потерял'), tOd = wt(id, 'одобрили'), tEsh = wt(id, 'еще'), t260 = wt(id, 'двести'), tSt = wt(id, 'стал'), tRm = wt(id, 'помни'), tWn = wt(id, 'выиграл'), tLs = wt(id, 'проиграл', 1, true);
  const G = S.sgrp('losses'), base = 2.0, H = 3.55, xa = -3.4, xb = 3.4;
  const grid = S.stageGrid(G);
  const line = S.plane(G, 12.4, 0.025, C.t3, 0.9, { x: 0, y: base });
  const bar = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 0.45), new THREE.MeshStandardMaterial({ color: '#e5484d', emissive: '#7a1c20', emissiveIntensity: 1, roughness: 0.4 })); m.position.set(x, base, 0); m.renderOrder = 9; G.add(m); return m; };
  const ba = bar(xa), bb = bar(xb), ha = (H * 120) / 260, hb = H;
  const la = S.sword(G, [['−$120 000', C.loss]], 0.62, xa, base + 0.35, { tint: 1.15 });
  const lb = S.dynWord(G, 0.62, xb, base + 0.35, { anchor: [0.5, 0], tint: 1.15, maxChars: 9, col: C.loss, approx: true }); lb.set('−$260 000');
  const sa = S.cvMesh(G, S.stampCv('ОДОБРИЛИ', { col: '#b8bac6', size: 52, h: 96, padX: 30 }), 3.3, { x: xa, y: 0.85, z: 0.4 }); sa.rotation.z = -0.1;
  const sb = S.cvMesh(G, S.stampCv('СТАЛ', { col: '#b8bac6', size: 52, h: 96, padX: 30 }), 2.0, { x: xb, y: 0.3, z: 0.4 }); sb.rotation.z = 0.08;
  // «чей-то выигрыш — чей-то проигрыш»: точки перетекают
  const F = S.sgrp('losses-flow'), A = new THREE.Vector3(-3.0, 1.0, 0), B = new THREE.Vector3(3.0, 1.0, 0), r = rng(41), P = [];
  for (let i = 0; i < 70; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 1.4; P.push({ off: new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr * 0.75, 0), m: S.dot(F, 0, 0, 0.09, '#8a8ba0', 1), mv: S.dot(F, 0, 0, 0.095, C.sig, 3), d: r() }); }
  const baseA = []; for (let i = 0; i < 24; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 1.0; baseA.push(S.dot(F, A.x + Math.cos(a) * rr, A.y + Math.sin(a) * rr * 0.75, 0.095, C.sig, 3)); }
  const hA = S.glow(F, A.x, A.y, 3.4, C.sig, 0.3);
  [G, F].forEach(remember);
  UPD.push((t) => {
    const kg = win(t, t0 - 0.3, tRm - 0.1, 0.6, 0.55); alpha(G, kg);
    if (G.visible) {
      alpha(la, kg * ramp(t, t120 - 0.1, 0.4, E.out));
      const ua = ramp(t, tLo - 0.1, 0.9, E.out), ub = ramp(t, t260, 0.9, E.out);
      ba.scale.y = Math.max(0.001, ha * ua); ba.position.y = base - (ha * ua) / 2; alpha(ba, kg * (ua > 0.01 ? 1 : 0));
      bb.scale.y = Math.max(0.001, hb * ub); bb.position.y = base - (hb * ub) / 2; alpha(bb, kg * (ub > 0.01 ? 1 : 0));
      alpha(lb, kg * ramp(t, t260 - 0.1, 0.4, E.out));
      const sA = seg(t, tOd - 0.05, tOd + 0.1), sB = seg(t, tSt - 0.05, tSt + 0.1);
      alpha(sa, kg * (t > tOd - 0.05 ? 1 : 0)); sa.scale.setScalar(1 + 0.35 * (1 - E.out(sA)));
      alpha(sb, kg * (t > tSt - 0.05 ? 1 : 0)); sb.scale.setScalar(1 + 0.35 * (1 - E.out(sB)));
    }
    const kf = win(t, tRm - 0.2, s.end + 0.9, 0.6, 0.7); alpha(F, kf);
    if (F.visible) {
      baseA.forEach((m) => alpha(m, kf)); alpha(hA, kf * ramp(t, tLs - 0.4, 0.8));
      P.forEach(({ off, m, mv, d }) => {
        const u = ramp(t, lerp(tWn - 0.1, tLs - 0.7, d), 0.9, E.inOut);
        const p = B.clone().add(off).lerp(A.clone().add(off.clone().multiplyScalar(0.8)), u); p.y += 1.1 * Math.sin(Math.PI * u);
        m.position.copy(B.clone().add(off)); mv.position.copy(p);
        alpha(m, kf * (u < 0.02 ? 1 : 0)); alpha(mv, kf * (u >= 0.02 ? 1 : 0));
      });
    }
  });
  key(t0 - 0.8, 2.4, stageCam(16.0, -2.0, { tint: 0.88, d: 11 }), { arc: 4, drift: [0.03, 0, -0.06] });
  cue(t0 - 0.7, 'whoosh', 0.9); cue(t0 + 0.8, 'low', 1); cue(tLo - 0.1, 'slide', 0.6); cue(tOd, 'stamp', 1); cue(t260, 'slide', 0.6); cue(tSt, 'stamp', 1); cue(tWn - 0.1, 'flow', 0.8);
  MUS.push({ name: 'dark', t0: t0 - 0.5, t1: s.end + 0.5 });
}

// ═════ 8 · ЧЕТЫРЕ ПРАВИЛА ═════
export function sceneRules(X) {
  const { wt, ramp, win, alpha, remember, UPD, key, cue, SC, stageCam } = X, id = 'rules', s = SC[id];
  const t0 = s.start, t4 = wt(id, 'четыре'), ts = [wt(id, 'первое'), wt(id, 'второе'), wt(id, 'третье'), wt(id, 'четвертое')];
  const L = ['Оцени шансы сам', 'Ищи первоисточники', 'Заходи рано', 'Не больше, чем готов потерять'];
  const G = S.sgrp('rules'), y0 = 2.85, dy = 1.3, xN = -5.9, xT = -4.95;
  const grid = S.stageGrid(G);
  const rows = L.map((txt, i) => {
    const y = y0 - i * dy;
    const n = S.cvMesh(G, S.numCv(i + 1), 0.86, { x: xN, y, tint: 1.2 });
    const tx = S.sword(G, [[txt, i === 3 ? C.t1 : C.t1]], 0.5, xT, y - 0.18, { anchor: [0, 0], f: 'Golos Text', w: i === 3 ? 600 : 500 });
    const ic = S.cvMesh(G, S.ruleIcon(i), 1.45, { x: 5.9, y, tint: 1.5 });
    const hl = S.glow(G, xN, y, 1.6, C.sig, 0.6);
    return { n, tx, ic, hl, y };
  });
  remember(G);
  UPD.push((t) => {
    const kg = win(t, t4 - 0.4, s.end + 0.9, 0.6, 0.7); alpha(G, kg); if (!G.visible) return;
    rows.forEach(({ n, tx, ic, hl }, i) => {
      const ka = ramp(t, ts[i] - 0.15, 0.45, E.out), cur = i === 3 ? 1 : 1 - ramp(t, ts[i + 1] - 0.15, 0.5);
      alpha(n, kg * lerp(0.25, 1, ka) * lerp(0.55, 1, cur)); alpha(tx, kg * ka * lerp(0.42, 1, cur)); alpha(ic, kg * ka * lerp(0.35, 1, cur)); alpha(hl, kg * ka * cur * 0.8);
      tx.position.x = xT + 0.3 * (1 - ka);
    });
  });
  key(t0 - 0.85, 2.4, stageCam(14.6, 2.8, { tint: 0.9, d: 10.5 }), { arc: 4, drift: [0.02, -0.01, -0.05] });
  cue(t0 - 0.7, 'whoosh', 0.8); ts.forEach((x) => { cue(x - 0.15, 'pop', 0.55); cue(x + 0.1, 'tick', 0.4); });
}

// ═════ 9 · ФИНАЛ: один → сообщество → кто что делает ═════
export function finaleStage(X) {
  const { wt, ramp, win, alpha, remember, UPD, key, cue, SC, stageCam } = X, id = 'finale', s = SC[id];
  const t0 = s.start, tAr = wt(id, 'армада'), tOne = wt(id, 'один', 2), tDoc = wt(id, 'находит'), tOth = wt(id, 'другой'), tDt = wt(id, 'дату'), tTr = wt(id, 'третий'), tCl = wt(id, 'закрытое');
  const tOut = tCl - 0.35;
  // в одиночку
  const SIL = S.sgrp('finale-alone'), sg = S.glow(SIL, 0.2, 1.6, 6, C.sig, 0.2, -0.3);
  const prof = S.cvMesh(SIL, S.profileCv(), 4.2, { x: -0.1, y: 0.9 });
  // сеть людей
  const NET = S.sgrp('finale-net'), r = rng(23), ppl = [];
  const spots = [[-5.6, 2.3], [-3.2, 3.0], [-0.7, 2.6], [1.9, 3.1], [4.4, 2.5], [6.3, 1.2], [-6.4, 0.2], [-3.8, 0.6], [-1.2, 0.0], [1.4, 0.5], [3.9, 0.0]];
  spots.forEach(([x, y], i) => { const m = S.cvMesh(NET, S.personCv(), 1.0, { x, y, z: (r() - 0.5) * 0.6 }); ppl.push({ m, x, y, i }); });
  const links = [];
  const lk = (a, b) => { const p = ppl[a], q = ppl[b], dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy); const m = S.plane(NET, L, 0.025, C.sig, 1.4, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 + 0.15, z: -0.1 }); m.rotation.z = Math.atan2(dy, dx); links.push({ m, a, b }); };
  [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 7], [7, 8], [8, 9], [9, 10], [0, 7], [1, 8], [2, 9], [3, 10], [7, 2], [9, 4], [5, 10], [6, 0]].forEach(([a, b]) => lk(a, b));
  const ng = S.glow(NET, 0, 1.5, 9, C.sig, 0.16, -0.4);
  // трое: документ, дата, другой взгляд
  const TRI = S.sgrp('finale-roles'), xs = [-4.6, 0, 4.6], tt = [tDoc - 0.3, tDt - 0.6, tTr - 0.15], roles = [];
  xs.forEach((x, i) => { const p = S.cvMesh(TRI, S.personCv(), 1.55, { x, y: -0.35 }); const ic = S.cvMesh(TRI, S.commIcon(i), 2.2, { x, y: 1.95, tint: 1.25 }); const gl = S.glow(TRI, x, 1.95, 3.2, C.sig, 0.35); roles.push({ p, ic, gl }); });
  const tl = [S.plane(TRI, 4.0, 0.025, C.sig, 1.4, { x: -2.3, y: -0.2, z: -0.1 }), S.plane(TRI, 4.0, 0.025, C.sig, 1.4, { x: 2.3, y: -0.2, z: -0.1 })];
  [SIL, NET, TRI].forEach(remember);
  UPD.push((t) => {
    const ka = win(t, t0 - 0.4, tAr + 0.6, 0.6, 0.7); alpha(SIL, ka);
    if (SIL.visible) alpha(sg, ka * (0.6 + 0.4 * Math.sin(t * 1.3) ** 2));
    const kn = win(t, tAr - 0.1, tOne - 0.1, 0.6, 0.5); alpha(NET, kn);
    if (NET.visible) {
      ppl.forEach(({ m, i }) => { const k = ramp(t, tAr + i * 0.08, 0.45, E.out); alpha(m, kn * k); m.scale.setScalar(0.7 + 0.3 * k); });
      links.forEach(({ m, a, b }, j) => { const k = ramp(t, tAr + 0.5 + j * 0.06, 0.5); m.scale.x = Math.max(0.001, k); alpha(m, kn * k * (0.6 + 0.4 * Math.sin(t * 2 + j) ** 2)); });
    }
    const kt = win(t, tOne - 0.25, tOut, 0.5, 0.6); alpha(TRI, kt);
    if (TRI.visible) {
      roles.forEach(({ p, ic, gl }, i) => { const k = ramp(t, tt[i], 0.5, E.out), cur = i === 2 ? 1 : 1 - 0.45 * ramp(t, tt[i + 1], 0.5); alpha(p, kt * lerp(0.35, 1, k) * cur); alpha(ic, kt * k * cur); alpha(gl, kt * k * cur * 0.8); ic.position.y = 1.95 - 0.25 * (1 - k); });
      tl.forEach((m, i) => alpha(m, kt * ramp(t, tt[i + 1] + 0.2, 0.5)));
    }
  });
  key(t0 - 0.85, 2.4, stageCam(-0.4, 0.4, { tint: 0.92, d: 10.5, kI: 0.6 }), { arc: 4, drift: [0, 0, -0.06] });
  key(tAr - 0.3, 2.4, stageCam(-14.9, -0.4, { tint: 0.9, d: 11.5 }), { arc: 3, drift: [0.03, 0, -0.06] });
  cue(t0 - 0.7, 'whoosh', 0.9); cue(tAr - 0.2, 'whoosh', 0.7); tt.forEach((x) => cue(x, 'pop', 0.6));
}

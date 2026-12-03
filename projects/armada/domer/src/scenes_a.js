// Хук и «Кто такой Domer» — визуализации на экране «Сигнала» (доска позади затемнена и размыта).
import { THREE } from './world.js';
import { C, lerp, clamp, seg, E, rng } from './brand.js';
import * as S from './stage.js';

const TAU = Math.PI * 2;
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ctx: { wt, ramp, win, alpha, remember, UPD, key, cue, SC, stageCam, setCard, stamps }
export function sceneHook(X) {
  const { wt, ramp, win, alpha, remember, UPD, key, cue, setCard, stamps, stageCam } = X, id = 'hook';
  const tMan = wt(id, 'человек'), tA = wt(id, 'четыре'), tC = wt(id, 'забрал'), tD = wt(id, 'четверть'), tE = wt(id, 'миллиона'), tE1 = wt(id, 'миллиона', 1, true),
    tL = wt(id, 'удача'), tO = wt(id, 'через'), tP = wt(id, 'почему');
  // силуэт со знаком вопроса
  const SIL = S.sgrp('hook-silhouette');
  const sg = S.glow(SIL, -3.2, 1.5, 7, C.sig, 0.22, -0.3);
  const prof = S.cvMesh(SIL, S.profileCv(), 4.4, { x: -3.7, y: 0.85 });
  const q = S.sword(SIL, [['?', C.sig]], 1.5, -3.55, 1.0, { anchor: [0.5, 0], tint: 1.7, z: 0.25 });
  // столбики: $4 000 → $250 000 (высоты в истинной пропорции)
  const HB = S.sgrp('hook-bars'), base = -0.95, Hmax = 4.25, xs = 1.15, xb = 4.6;
  const grid = S.stageGrid(HB);
  const line = S.plane(HB, 7.6, 0.025, C.t3, 0.9, { x: 3.0, y: base });
  const box = (col, em) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1, 0.5), new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 1, roughness: 0.35, metalness: 0.1 })); m.renderOrder = 9; HB.add(m); return m; };
  const bS = box('#c9cad6', '#2a2b33'), bB = box('#a193ff', '#5b4ce6');
  const hS = (Hmax * 4000) / 250000;
  bS.scale.y = hS; bS.position.set(xs, base + hS / 2, 0);
  const l4 = S.sword(HB, [['$4 000', C.t1]], 0.42, xs, base + hS + 0.2, { tint: 1.05 });
  const lS = S.sword(HB, [['ставка', C.t2]], 0.24, xs, base - 0.18, { anchor: [0.5, 1], f: 'Golos Text' });
  const lB = S.sword(HB, [['забрал', C.t2]], 0.24, xb, base - 0.18, { anchor: [0.5, 1], f: 'Golos Text' });
  const cnt = S.dynWord(HB, 0.55, xb, 0, { anchor: [0.5, 0], tint: 1.3, maxChars: 9, col: C.sig });
  const bg = S.glow(HB, xb, base + 2, 5, C.sig, 0.35);
  const st = S.cvMesh(HB, S.stampCv('НЕ УДАЧА', { col: '#b4aaff' }), 3.6, { x: 2.75, y: 0.75, z: 0.4, tint: 1.25 }); st.rotation.z = 0.1;
  remember(SIL); remember(HB);
  const HOOK = { cb: null, cbProg: null };
  const prog = (t) => E.inOut(seg(t, tD - 0.1, tE1 + 0.15));
  UPD.push((t) => {
    // силуэт
    const ks = ramp(t, 0.25, 0.9) * (1 - ramp(t, tO - 0.2, 0.7));
    alpha(SIL, ks); if (SIL.visible) { alpha(q, ks * ramp(t, tMan, 0.4, E.out)); q.scale.setScalar(1 + 0.15 * (1 - ramp(t, tMan, 0.4, E.out))); prof.position.x = -3.7 - 0.25 * (1 - ramp(t, 0.25, 1.4, E.out)); alpha(sg, ks * (0.75 + 0.25 * Math.sin(t * 1.7) ** 2)); }
    // столбики: в хуке и как отсылка в сцене Вэнса
    let la, p;
    if (t < tO + 1.5) { la = ramp(t, tA - 0.3, 0.5) * (1 - ramp(t, tO - 0.1, 0.8)); p = prog(t); }
    else { la = HOOK.cb ? HOOK.cb(t) : 0; p = HOOK.cbProg ? HOOK.cbProg(t) : 0; }
    alpha(HB, la); if (!HB.visible) return;
    alpha(l4, la * (t < tO + 1.5 ? ramp(t, tA, 0.4, E.out) : 1));
    const h = Math.max(0.001, Hmax * p); bB.scale.y = h; bB.position.set(xb, base + h / 2, 0); alpha(bB, la * (p > 0.002 ? 1 : 0));
    cnt.setY(base + h + 0.2); cnt.set('$' + fmt(Math.round((250000 * p) / 1000) * 1000));
    alpha(cnt, la * (p > 0.01 ? 1 : 0)); alpha(lB, la * (p > 0.01 ? 1 : 0)); alpha(bg, la * p * 0.9);
    const kst = t < tO + 1.5 ? ramp(t, tL - 0.05, 0.12) : 0; alpha(st, la * kst); st.scale.setScalar(1 + 0.35 * (1 - E.out(seg(t, tL - 0.05, tL + 0.12))));
  });
  // на доске к общему плану: кольцо и штамп на квитанции уже стоят
  UPD.push((t) => { setCard('receipt', { k: t < tL ? 0 : 1 }); alpha(stamps.luck, t < tL ? 0 : 1); });
  remember(stamps.luck);
  cue(0.25, 'swell', 0.35); cue(tMan, 'pop', 0.5); cue(tA, 'pop', 0.6); cue(tC, 'riser', 0.9); cue(tE, 'hit', 1); cue(tL, 'stamp', 1); cue(tO, 'whoosh', 0.8);
  key(0, 0.01, stageCam(9.0, 0.3, { tint: 0.94 }), { drift: [0.03, 0.01, -0.08] });
  key(tO, 2.4, { tg: [0.5, -1.2], off: [0, -3.0, 31], fz: 0.05, ap: 160, mb: 5, tint: 0.2, key: [1, 0, 0.75, 3.4], amb: 0.42, glow: 1.4, bloom: [0.55, 0.45, 1.05] }, { drift: [0.06, 0, -0.25] });
  key(tP, 2.2, { tg: [14.6, -1.9], off: [-1.2, -2.4, 15], fz: 0.05, ap: 260, mb: 9, tint: 0.12, key: [16.0, -2.0, 0.38, 4.8], amb: 0.12, glow: 0.5 }, { drift: [0.08, 0, -0.1] });
  return HOOK;
}

export function sceneDomer(X) {
  const { wt, ramp, win, alpha, remember, UPD, key, cue, SC, stageCam } = X, id = 'domer', s = SC[id], t0 = s.start;
  const tDm = wt(id, 'домер'), tPk = wt(id, 'бывший'), tZap = wt(id, 'запомни'), t07 = wt(id, 'две'), tTr = wt(id, 'торгует'), tNow = wt(id, 'сейчас'), tN1 = wt(id, 'номер'),
    tCb = wt(id, 'интервью'), t400 = wt(id, 'четырехсот'), t400e = wt(id, 'миллионов', 1, true), tGod = wt(id, 'прошлый'), t3 = wt(id, 'три'), tGv = wt(id, 'говорит');
  const tOut = tGv - 0.2;
  // силуэт: тот же человек — теперь с именем
  const SIL = S.sgrp('domer-silhouette');
  const sg = S.glow(SIL, -4.3, 1.5, 6.5, C.sig, 0.2, -0.3);
  const prof = S.cvMesh(SIL, S.profileCv(), 4.4, { x: -4.6, y: 0.85 });
  const q = S.sword(SIL, [['?', C.sig]], 1.5, -4.45, 1.0, { anchor: [0.5, 0], tint: 1.7, z: 0.25 });
  const nm = S.sword(SIL, [['DOMER', C.t1]], 0.8, -1.7, 1.2, { anchor: [0, 0.5], ls: 18, tint: 1.1 });
  // 1 · покер: карта переворачивается
  const G1 = S.sgrp('domer-card'), card = S.cardMesh(G1, 3.7); card.position.set(3.0, 1.05, 0);
  const cg = S.glow(G1, 3.0, 1.0, 5.2, C.sig, 0.45, -0.4);
  // 2 · с 2007 года: ось времени
  const G2 = S.sgrp('domer-years'), ax0 = -0.6, ax1 = 6.9, ay = 0.55;
  const axis = S.plane(G2, ax1 - ax0, 0.025, C.t3, 0.9, { x: (ax0 + ax1) / 2, y: ay });
  const prog = S.plane(G2, 1, 0.07, C.sig, 2.2, { x: ax0, y: ay, z: 0.01 });
  const ticks = []; for (let i = 0; i <= 19; i++) ticks.push(S.plane(G2, 0.03, i % 5 ? 0.16 : 0.32, i % 5 ? C.t3 : C.t2, 1, { x: lerp(ax0, ax1, i / 19.5), y: ay + 0.1 }));
  const y07 = S.sword(G2, [['2007', C.t1]], 1.0, ax0, ay + 0.5, { anchor: [0, 0], tint: 1.1 });
  const yNow = S.sword(G2, [['сейчас', C.t2]], 0.3, ax1, ay + 0.5, { anchor: [1, 0], f: 'Golos Text' });
  const head = S.dot(G2, ax0, ay, 0.11, C.sig, 3.2, 0.02), hh = S.glow(G2, ax0, ay, 1.0, C.sig, 0.7);
  // 3 · номер один: таблица объёмов
  const G3 = S.sgrp('domer-top'), lens = [6.2, 4.5, 3.8, 3.1, 2.5, 2.0], rows = [];
  lens.forEach((L, i) => { const y = 3.05 - i * 0.74, m = S.plane(G3, 1, 0.42, i ? '#3b3c49' : C.sig, i ? 1 : 1.5, { x: 0.7, y }); rows.push({ m, L, y }); });
  const n1 = S.sword(G3, [['№1', C.sig]], 0.48, 0.35, 3.05, { anchor: [1, 0.5], f: 'Golos Text', w: 600, tint: 1.5 });
  const g1 = S.glow(G3, 3.8, 3.05, 4.5, C.sig, 0.35);
  // 4 · через площадку: поток через кольцо
  const G4 = S.sgrp('domer-flow'), rx = 2.9, ry = 0.75;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 16, 120), new THREE.MeshStandardMaterial({ color: '#a193ff', emissive: '#7a6cf0', emissiveIntensity: 1.6, roughness: 0.3 }));
  ring.position.set(rx, ry, 0); ring.rotation.y = 0.9; ring.renderOrder = 9; G4.add(ring);
  const rgw = S.glow(G4, rx, ry, 3.6, C.sig, 0.5);
  const r = rng(17), parts = [];
  for (let i = 0; i < 220; i++) parts.push({ m: S.dot(G4, 0, 0, 0.035 + r() * 0.03, i % 9 ? '#cfd0da' : C.sig, i % 9 ? 0.9 : 2.6, 0.05), ph: r(), off: (r() - 0.5) * 2.2, sp: 0.16 + r() * 0.08, z: (r() - 0.5) * 0.8 });
  const c400 = S.dynWord(G4, 0.66, rx, 2.75, { anchor: [0.5, 0], tint: 1.15, maxChars: 10 });
  // 5 · почти $3 млн за прошлый год
  const G5 = S.sgrp('domer-earn');
  const orb = S.dot(G5, 6.3, ry, 0.34, C.sig, 2.2, 0.1), orbG = S.glow(G5, 6.3, ry, 2.8, C.sig, 0.8);
  const e3 = S.sword(G5, [['почти ', C.t2], ['$3 млн', C.sig]], 0.6, rx, -0.95, { anchor: [0.5, 0], tint: 1.25 });
  [SIL, G1, G2, G3, G4, G5].forEach(remember);
  UPD.push((t) => {
    const all = win(t, t0 - 0.4, tOut, 0.6, 0.7);
    // силуэт: крупно на «знакомься», дальше — тихо слева
    const ks = all;
    alpha(SIL, ks); if (SIL.visible) {
      alpha(q, ks * (1 - ramp(t, tDm - 0.2, 0.35)));
      alpha(nm, ks * ramp(t, tDm - 0.05, 0.45, E.out) * (1 - ramp(t, tPk - 0.2, 0.5)));
      nm.position.x = -1.7 + 0.25 * (1 - ramp(t, tDm - 0.05, 0.6, E.out));
      alpha(prof, ks * (1 - 0.55 * ramp(t, tPk - 0.2, 0.6))); alpha(sg, ks * (1 - 0.6 * ramp(t, tPk - 0.2, 0.6)));
    }
    // карта
    const k1 = win(t, tPk - 0.25, t07 - 0.25, 0.4, 0.5) * all; alpha(G1, k1);
    if (G1.visible) { const f = ramp(t, tPk - 0.25, 1.0, E.out); card.rotation.set(0.08 * Math.sin(t * 0.8), Math.PI * (1 - f) + 0.18 * Math.sin(t * 0.6), -0.05); card.position.y = 1.05 + 0.06 * Math.sin(t * 1.1); alpha(cg, k1 * (0.5 + 0.5 * ramp(t, tZap, 0.4) * (1 - ramp(t, tZap + 0.8, 0.6)))); }
    // ось времени
    const k2 = win(t, t07 - 0.35, tNow - 0.15, 0.45, 0.45) * all; alpha(G2, k2);
    if (G2.visible) {
      const u = ramp(t, tTr - 0.35, 1.3, E.inOut), x = lerp(ax0, ax1, u);
      prog.scale.x = Math.max(0.001, x - ax0); prog.position.x = ax0 + (x - ax0) / 2; head.position.x = x; hh.position.x = x;
      ticks.forEach((m, i) => alpha(m, k2 * (i / 19.5 <= u + 0.01 ? 1 : 0.35)));
      alpha(yNow, k2 * ramp(t, tTr + 0.8, 0.4));
    }
    // таблица
    const k3 = win(t, tNow - 0.1, tCb - 0.15, 0.45, 0.45) * all; alpha(G3, k3);
    if (G3.visible) {
      rows.forEach(({ m, L }, i) => { const g = ramp(t, tNow + 0.05 + i * 0.07, 0.7, E.out) * L; m.scale.x = Math.max(0.001, g); m.position.x = 0.7 + g / 2; });
      alpha(n1, k3 * ramp(t, tN1, 0.35, E.out)); alpha(g1, k3 * ramp(t, tN1, 0.5));
    }
    // поток
    const k4 = win(t, tCb - 0.1, tOut, 0.5, 0.5) * all; alpha(G4, k4);
    if (G4.visible) {
      const slow = 1 - 0.75 * ramp(t, tGod - 0.2, 1.0);
      parts.forEach((p) => {
        const u = (p.ph + (t - tCb) * p.sp * (0.35 + 0.65 * slow)) % 1, x = lerp(-0.8, 7.4, u), d = Math.abs(x - rx) / 4.2;
        p.m.position.set(x, ry + p.off * (0.25 + 0.75 * Math.min(1, d)) * 0.9, p.z);
        alpha(p.m, k4 * Math.min(1, u * 6, (1 - u) * 6) * 0.9);
      });
      ring.rotation.z = t * 0.4;
      const kc = ramp(t, t400 - 0.4, t400e - t400 + 0.3, E.out);
      c400.set(kc < 1 ? `$${Math.round(400 * kc)} млн` : '$400 млн+');
      alpha(c400, k4 * ramp(t, t400 - 0.5, 0.3) * (1 - 0.55 * ramp(t, tGod, 0.5)));
    }
    // заработок
    const k5 = win(t, tGod - 0.1, tOut, 0.5, 0.5) * all; alpha(G5, k5);
    if (G5.visible) { const ko = ramp(t, tGod, 1.2, E.out); orb.scale.setScalar(Math.max(0.01, ko)); alpha(orbG, k5 * ko * (0.7 + 0.3 * Math.sin(t * 3) ** 2)); alpha(e3, k5 * ramp(t, t3 - 0.3, 0.45, E.out)); }
  });
  key(t0 - 0.75, 2.0, stageCam(0.6, 0.2, { tint: 0.9, d: 10.5 }), { arc: 3, drift: [0.03, 0, -0.08] });
  key(tGv - 0.3, 1.8, { tg: [1.0, -0.75], off: [0.4, -2.6, 11.2], key: [1.4, -0.3, 0.52, 4.6], amb: 0.2, glow: 0.6, tint: 0.05 }, { drift: [0.03, 0, -0.08] });
  cue(t0 - 0.6, 'whoosh', 0.7); cue(tDm, 'pop', 0.5); cue(tPk - 0.2, 'flip', 0.9); cue(tZap, 'chime', 0.35); cue(t07 - 0.3, 'whoosh', 0.4); cue(tTr - 0.3, 'slide', 0.6);
  cue(tNow, 'tick', 0.5); cue(tN1, 'pop', 0.7); cue(tCb - 0.1, 'flow', 0.7); cue(t400e, 'hit', 0.5); cue(t3, 'coin', 0.6); cue(tGv - 0.3, 'whoosh', 0.7);
}

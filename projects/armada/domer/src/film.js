// Полный ролик: всё — функция времени t (детерминированный кадр).
// Камера ездит по одной доске улик («Досье»); над доской поднимается слой анализа («Сигнал»).
// Правило минимализма: в кадре одна мысль. Свет — только на одном листе, остальная доска уходит в темноту и расфокус.
// Крупный текст в кадре не дублирует субтитры: когда фраза написана на экране, субтитры прячутся.
import * as Wd from './world.js';
import { THREE } from './world.js';
import { C, W, H, rng, lerp, clamp, seg, E, siteEase, text, captions, lockup, band, grain, logoIntro, LOGO_Y } from './brand.js';
import * as T from './tex.js';
import { build, cards, threads, stamps, setCard } from './board.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const ease = E.inOut;
let TM, SC = {}, SCALE = 1;
export const CUES = [];                      // звуковые события для микса
const cue = (t, name, gain = 1) => CUES.push({ t: +t.toFixed(3), name, gain });

// ── время по словам озвучки ─────────────────────────────────
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
function wt(id, word, n = 1, end = false) {
  let k = 0;
  for (const [w, t0, t1] of SC[id].words) if (norm(w).startsWith(norm(word)) && ++k === n) return end ? t1 : t0;
  throw new Error(`нет слова ${id}:${word}#${n}`);
}
const ramp = (t, t0, d, f = ease) => f(seg(t, t0, t0 + d));
const win = (t, t0, t1, fi = 0.45, fo = 0.45) => Math.min(ramp(t, t0, fi, E.out), 1 - ramp(t, t1 - fo, fo, E.inOut));
const cc = (id) => cards.find((c) => c.id === id);
const ctr = (id) => cc(id).grp.position;

// ── альфа для любых объектов слоя (материал, шейдер, массив материалов) ──
function remember(obj) {
  obj.traverse((o) => {
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    o.userData.a0 = ms.map((m) => (m.uniforms && m.uniforms.alpha ? m.uniforms.alpha.value : m.opacity ?? 1));
  });
}
function alpha(obj, a) {
  obj.visible = a > 0.004;
  if (!obj.visible) return;
  obj.traverse((o) => {
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    ms.forEach((m, i) => {
      const a0 = o.userData.a0 ? o.userData.a0[i] : 1;
      if (m.uniforms && m.uniforms.alpha) m.uniforms.alpha.value = a0 * a;
      else { if (m.userData.dw0 === undefined) m.userData.dw0 = m.depthWrite; m.transparent = true; m.opacity = a0 * a; m.depthWrite = m.userData.dw0 && a > 0.99; }
    });
  });
}
const lbl = (parts, o = {}) => T.label(parts, o);
function grp(parent = Wd.B) { const g = new THREE.Group(); parent.add(g); return g; }
const UPD = [];                                // обновления слоёв по времени

// ── камера: ключи с плавными переходами ─────────────────────
// состояние: tg [x,y] цель на доске; off [x,y,z] смещение камеры; fz — глубина фокуса (0 — бумага, 2 — «Сигнал»);
// ap, mb — диафрагма и предел размытия; tint — затемнение доски; key [x,y,angle,I] — прожектор; amb — заливка; glow — нити
const BASE = { tg: [0, 0], off: [0, -2.2, 10], fov: 30, fz: 0.05, ap: 320, mb: 13, tint: 0.05, key: [0, 0, 0.4, 4.6], amb: 0.2, glow: 0.5, bloom: [0.6, 0.5, 1.22], vig: 0.55 };
const KEYS = [];
function key(t, d, s, o = {}) { KEYS.push({ t, d: Math.max(0.01, d), s, arc: o.arc || 0, drift: o.drift || null, f: o.f || ease }); }
function mix(a, b, u) {
  if (typeof a === 'number') return lerp(a, b, u);
  if (Array.isArray(a)) return a.map((x, i) => mix(x, b[i], u));
  const o = {}; for (const k in a) o[k] = b[k] === undefined ? a[k] : mix(a[k], b[k], u); return o;
}
const full = (s) => mix(BASE, { ...BASE, ...s }, 1);
let START = [];
function prep() {
  KEYS.sort((a, b) => a.t - b.t);
  KEYS.forEach((k) => (k.s = full(k.s)));
  START = [];
  KEYS.forEach((k, i) => (START[i] = i ? evalUpTo(i - 1, k.t) : k.s));
}
function dest(k, t) {
  if (!k.drift) return k.s;
  const dt = t - k.t, [dx, dy, dz] = k.drift;
  return { ...k.s, tg: [k.s.tg[0] + dx * dt, k.s.tg[1] + dy * dt], off: [k.s.off[0], k.s.off[1], k.s.off[2] + dz * dt] };
}
function evalUpTo(i, t) {
  const k = KEYS[i], u = k.f(seg(t, k.t, k.t + k.d));
  const s = mix(START[i], dest(k, t), u);
  if (k.arc) s.off = [s.off[0], s.off[1], s.off[2] + k.arc * Math.sin(Math.PI * seg(t, k.t, k.t + k.d))];
  return s;
}
function camAt(t) {
  let i = 0; while (i + 1 < KEYS.length && KEYS[i + 1].t <= t) i++;
  return t < KEYS[0].t ? KEYS[0].s : evalUpTo(i, t);
}
// кадр на лист: лист чуть выше центра (снизу субтитры)
function onCard(id, d = 8, o = {}) {
  const p = ctr(id), up = 0.536 * d * (o.up ?? 0.1);
  return { tg: [p.x + (o.dx || 0), p.y + (o.dy || 0) - up], off: [(o.ox ?? 0.5) * d / 10, (o.oy ?? -2.1) * d / 10, d], key: [p.x + (o.kx || 0), p.y + (o.ky || 0), o.ka ?? 0.3, o.kI ?? 4.6] };
}

// ── субтитры: короткие фразы по таймингу слов ───────────────
const CAP = {
  hook: 'Этот человек поставил $4 000 на то, что казалось почти невозможным. И забрал… четверть миллиона. Но самое интересное — это была не удача. Через пару минут ты поймёшь, как он это посчитал. И почему даже он иногда проигрывает.',
  domer: 'Знакомься: это Domer. Бывший профессиональный покерист — запомни, это ещё пригодится. С 2007 года торгует прогнозами. Сейчас — трейдер номер один по объёму ставок на Polymarket. В интервью CBS он рассказал, что пропустил через площадку больше $400 млн. И за прошлый год заработал почти $3 млн. И говорит, что это затягивает сильнее покера.',
  market: 'Сейчас объясню за 10 секунд. На рынке предсказаний ты покупаешь контракт на событие. Случилось — получаешь доллар. Не случилось — ноль. А цена контракта — это то, как остальные оценивают шансы. Стоит 2 цента? Значит, рынок думает, что шанс — 2%. И вот тут фишка: если ты понимаешь, что на самом деле шанс выше, ты покупаешь дёшево. Как в покере: сначала считаешь шансы сам, потом сравниваешь с ценой.',
  pope: '2025 год, выбирают нового папу римского. На кардинала Роберта Прево дают… 250 к 1. Просто вдумайся: почти никто в него не верит. А Domer садится и смотрит интервью и выступления кардиналов. Отсеивает тех, кто не проходит по взглядам и связям. И ставит на Прево. Как думаешь, чем всё закончилось? Белый дым. Прево становится папой Львом XIV. Выигрыш — $100 000.',
  vance: 'А теперь — та самая ставка из начала. За 5 месяцев до того, как Трамп выбрал себе вице-президента, рынок давал Джей Ди Вэнсу всего 2%. Помнишь? Это 2 цента за контракт. Domer изучил, как кандидаты выбирали напарников раньше. И заметил даже такую мелочь: фамилия короткая и отличается от фамилии прошлого напарника, Пенса, всего двумя буквами. Поставил около $4 000. Забрал около $250 000. И в обоих случаях секрет один: он заходил рано, пока рынок ещё ничего не понял. Он не угадывал. Он считал.',
  life: 'Звучит как лёгкие деньги? Нет. Это работа. Утро начинается с новостей. По данным за 2024 год, он проводил на Polymarket около 100 часов в неделю. Следил примерно за 128 000 рынков. И спал 4–5 часов.',
  losses: 'И считать — не значит всегда выигрывать. $120 000 он потерял на ставке, что регуляторы США не одобрят биржевые фонды на эфириум. Одобрили. Ещё примерно $260 000 — судя по всему, на том, что Трамп не станет кандидатом от республиканцев. Стал. И помни: если кто-то здесь выиграл, значит, кто-то другой проиграл.',
  rules: 'Поэтому — 4 правила из его истории. Сохрани себе. Первое: сначала оцени шансы сам, потом смотри на цену. Второе: ищи первоисточники — интервью, выступления, историю. Третье: заходи рано, пока новость не стала очевидной. И четвёртое, главное: не ставь больше, чем готов потерять.',
  finale: 'Domer делает всё это в одиночку — и спит по 4–5 часов. В Armada Community эту работу делят на всех. Один находит документ. Другой замечает важную дату в условиях контракта. Третий спорит и предлагает другой взгляд. Это закрытое сообщество про рынки предсказаний на русском: новости, инструменты и люди, с которыми можно проверить свою идею. Ссылка — в описании. Заходи — посчитаем вместе.',
};
const SYN = { domer: 'домер', polymarket: 'полимаркете', cbs: 'сибиэс', armada: 'армада', community: 'комьюнити' };
const NB = (s) => s.replace(/(\d) к (\d)/g, '$1\u00a0к\u00a0$2').replace(/\$(\d+) (\d{3})/g, '$$$1 $2').replace(/(\d) (\d{3})/g, '$1 $2').replace(/(\d) (млн|к)/g, '$1 $2').replace(/(\d+) (к) (\d)/g, '$1 $2 $3');
let PHR = [];
function buildCaptions() {
  PHR = [];
  for (const sc of TM.scenes) {
    // токены субтитров: «—» прилипает к предыдущему слову
    const raw = NB(CAP[sc.id]).replace(/(\d) к (\d)/g, '$1 к $2').split(' ');
    const tok = []; raw.forEach((w) => (/^[—–]$/.test(w) && tok.length ? (tok[tok.length - 1] += ' ' + w) : tok.push(w)));
    const sp = sc.words.filter(([w]) => norm(w));
    const a = tok.map((w) => { const n = norm(w.split(' ')[0]); return SYN[n] || n; }), b = sp.map(([w]) => norm(w));
    // выравнивание (наибольшая общая подпоследовательность)
    const L = Array.from({ length: a.length + 1 }, () => new Int16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] && a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const match = []; let i = 0, j = 0;
    while (i < a.length && j < b.length) { if (a[i] && a[i] === b[j]) { match.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    const times = new Array(tok.length);
    match.forEach(([ci, sj]) => (times[ci] = [sp[sj][1], sp[sj][2]]));
    // несовпавшие токены (цифры) — равномерно в промежутке
    let k = 0;
    while (k < tok.length) {
      if (times[k]) { k++; continue; }
      let e = k; while (e < tok.length && !times[e]) e++;
      const t0 = k ? times[k - 1][1] : sc.start, t1 = e < tok.length ? times[e][0] : sc.end;
      for (let q = k; q < e; q++) { const u0 = (q - k) / (e - k), u1 = (q - k + 1) / (e - k); times[q] = [lerp(t0, t1, u0), lerp(t0, t1, u1)]; }
      k = e;
    }
    // фразы: до знака препинания, не длиннее 6 слов / 40 знаков
    let cur = [];
    const flush = () => { if (cur.length) PHR.push({ words: cur.map((q) => tok[q]), t: cur.map((q) => times[q][0]), t0: times[cur[0]][0], t1: times[cur[cur.length - 1]][1], scene: sc.id }); cur = []; };
    tok.forEach((w, q) => {
      const len = cur.reduce((s, x) => s + tok[x].length + 1, 0) + w.length;
      if (cur.length && (cur.length >= 6 || len > 40)) flush();
      cur.push(q);
      const strong = /[.?!…:]$/.test(w), soft = /[,]$|—$/.test(w);
      if (strong || (soft && cur.length >= 3)) flush();
    });
    flush();
  }
  PHR.forEach((p, i) => { const n = PHR[i + 1]; p.show0 = p.t0 - 0.12; p.show1 = n && n.t0 - p.t1 < 1.2 ? n.t0 - 0.12 : p.t1 + 0.45; });
}
const HIDE = [];                                      // интервалы без субтитров (фраза написана крупно в кадре)
function drawCaptions(ctx, t) {
  if (HIDE.some(([a, b]) => t >= a && t < b)) return;
  const p = PHR.find((x) => t >= x.show0 && t < x.show1);
  if (!p) return;
  let act = -1; p.t.forEach((x, i) => { if (t >= x - 0.04) act = i; });
  const a = Math.min(1, (t - p.show0) / 0.1, (p.show1 - t) / 0.1);
  ctx.save(); ctx.globalAlpha = clamp(a); captions(ctx, p.words.join(' '), act); ctx.restore();
}

// ── элементы «Сигнала» ──────────────────────────────────────
function bigWord(parts, h, pos, o = {}) { const m = Wd.labelMesh(lbl(parts, o.l || {}), { h, anchor: o.anchor || [0.5, 0], tint: o.tint || 1, parent: o.parent }); m.position.copy(pos); return m; }
function bar(w, h, col, k = 1, parent) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), transparent: true, depthWrite: false }));
  m.renderOrder = 9; parent.add(m); return m;
}
function motes(g, c, n, seed, spread = [7, 4]) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const p = V(c.x + (r() - 0.5) * spread[0], c.y + (r() - 0.5) * spread[1], 1.5 + r() * 4);
    const m = Wd.halo(p, 0.14 + r() * 0.22, '#e6e3ff', { a: 0.05 + r() * 0.07, parent: g }); m.userData.ph = r() * TAU; m.userData.p0 = p.clone(); out.push(m);
  }
  return out;
}
const drift = (ms, t) => ms.forEach((m) => { const ph = m.userData.ph; m.position.set(m.userData.p0.x + 0.15 * Math.sin(t * 0.21 + ph), m.userData.p0.y + 0.12 * Math.sin(t * 0.17 + ph * 1.7), m.userData.p0.z); });

// ═════ 1 · ХУК ═════════════════════════════════════════════
function sceneHook() {
  const g = grp(), id = 'hook';
  const R = cc('receipt');
  const Hd = R.at(18, 236, 0.3), S = V(Hd.x - 2.45, Hd.y - 1.75, 1.55);
  const P = (u) => V(lerp(S.x, Hd.x, Math.pow(u, 0.9)), S.y + (Hd.y - S.y) * Math.pow(u, 2.5), lerp(S.z, Hd.z, Math.pow(u, 1.6)));
  const pts = []; for (let i = 0; i <= 90; i++) pts.push(P(i / 90));
  const grid = Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: g });
  const ar = Wd.area(pts, S.y - 0.04, C.sig, { a: 0.3, parent: g });
  const dots = []; for (let i = 2; i < 70; i++) dots.push(Wd.disc(P(i / 70), 0.024, C.sig, { k: 3, parent: g }));
  const r = rng(8), crowd = [];
  for (let i = 0; i < 60; i++) { const u = 0.04 + r() * 0.9, p = P(u); p.y += (r() - 0.5) * 0.8 * (1 - u); p.x += (r() - 0.5) * 0.3; crowd.push(Wd.disc(p, 0.016, '#aaacb8', { k: 0.35 + 0.35 * r(), parent: g })); }
  const s0 = Wd.disc(S, 0.055, C.t1, { k: 1.0, parent: g }), s0h = Wd.halo(S, 0.36, C.t1, { a: 0.16, parent: g });
  const m1 = bigWord([['$4 000', C.t1]], 0.3, S.clone().add(V(-0.12, 0.2, 0)), { anchor: [0, 0], parent: g, tint: 1.05 });
  const m2 = bigWord([['ставка', C.t2]], 0.14, S.clone().add(V(-0.1, -0.16, 0)), { anchor: [0, 1], parent: g, l: { f: 'Golos Text', w: 500 } });
  const head = Wd.disc(Hd, 0.07, C.sig, { k: 4, parent: g }), hh = Wd.halo(Hd, 0.7, C.sig, { a: 0.55, parent: g });
  const ms = motes(g, V(Hd.x, Hd.y - 0.6), 12, 3);
  [g].forEach(remember);
  const tA = wt(id, 'четыре'), tB = wt(id, 'казалось'), tC = wt(id, 'забрал'), tD = wt(id, 'четверть'), tE = wt(id, 'миллиона'), tE1 = wt(id, 'миллиона', 1, true);
  const tL = wt(id, 'удача'), tO = wt(id, 'через');
  const HOOK = { g, P, Hd, S, ar, dots, head, hh };
  // прогресс линии: ноль → рывок вверх на «четверть миллиона»
  const prog = (t) => (t < tC ? 0 : t < tD ? 0.22 * E.out(seg(t, tC, tD + 0.2)) : 0.22 + 0.78 * E.inOut(seg(t, tD, tE1 + 0.15)));
  HOOK.prog = prog;
  UPD.push((t, st) => {
    const la = HOOK.force ? HOOK.force(t) : (t < tO + 1.2 ? 1 - ramp(t, tO, 1.1) : 0);
    alpha(g, la); if (!g.visible) return;
    const p = HOOK.forceP ? 1 : prog(t);
    alpha(grid, la * ramp(t, 0.0, 1.0)); alpha(s0, la * ramp(t, 0.15, 0.35, E.out)); alpha(s0h, la * ramp(t, 0.15, 0.6));
    alpha(m1, la * ramp(t, tA - 0.1, 0.45, E.out)); alpha(m2, la * ramp(t, tA + 0.15, 0.45));
    crowd.forEach((d, i) => alpha(d, la * ramp(t, tB + i * 0.012, 0.4)));
    dots.forEach((d, i) => alpha(d, la * (i / dots.length < p ? 1 : 0)));
    ar.geometry.setDrawRange(0, Math.floor(90 * p) * 6);
    alpha(ar, la * (p > 0.01 ? 1 : 0));
    const hp = P(Math.max(0.02, p)); head.position.copy(hp); hh.position.copy(hp);
    alpha(head, la * (p > 0.01 ? 1 : 0)); alpha(hh, la * (p > 0.01 ? 0.6 + 0.4 * Math.sin(t * 5) ** 2 : 0));
    drift(ms, t);
  });
  // квитанция: кольцо маркера, штамп
  UPD.push((t) => {
    setCard('receipt', { k: Math.round(20 * ramp(t, tE + 0.25, 0.8, E.out)) / 20 });
    const k = t < tL ? 0 : 1; alpha(stamps.luck, k);
    stamps.luck.position.z = 0.03 * (1 - E.out(seg(t, tL, tL + 0.12)));
  });
  remember(stamps.luck);
  cue(0.15, 'tick', 0.7); cue(tA, 'pop', 0.5); cue(tC, 'riser', 0.9); cue(tE, 'hit', 1); cue(tE + 0.3, 'marker', 0.6); cue(tL, 'stamp', 1);
  cue(tO, 'whoosh', 0.8);
  // камера
  key(0, 0.01, { tg: [S.x + 0.6, S.y - 0.3], off: [-1.0, -1.3, 6.2], fz: S.z, ap: 700, mb: 16, tint: 0.93, key: [9.1, 0.4, 0.34, 0], amb: 0.1, glow: 0.25, bloom: [0.7, 0.5, 1.15] }, { drift: [0.05, 0.02, 0.12] });
  key(tC - 0.2, tE1 - tC + 0.6, { tg: [7.75, 0.2], off: [-3.1, -2.4, 10.2], fz: 1.0, ap: 950, mb: 18, tint: 0.93, key: [9.1, 0.4, 0.34, 0], amb: 0.1, glow: 0.25 });
  key(tE, 1.0, { tg: [7.75, 0.2], off: [-3.1, -2.4, 10.2], fz: 0.05, ap: 950, mb: 18, tint: 0.1, key: [9.1, 0.4, 0.34, 5.2], amb: 0.16, glow: 0.45, bloom: [0.65, 0.5, 1.2] }, { drift: [0.03, 0.01, -0.06] });
  key(tO, 2.4, { tg: [0.5, -1.2], off: [0, -3.0, 31], fz: 0.05, ap: 160, mb: 5, tint: 0.2, key: [1, 0, 0.75, 3.4], amb: 0.42, glow: 1.4, bloom: [0.55, 0.45, 1.05] }, { drift: [0.06, 0, -0.25] });
  const tP = wt(id, 'почему');
  key(tP, 2.2, { tg: [14.6, -1.9], off: [-1.2, -2.4, 15], fz: 0.05, ap: 260, mb: 9, tint: 0.12, key: [16.0, -2.0, 0.38, 4.8], amb: 0.12, glow: 0.5 }, { drift: [0.08, 0, -0.1] });
  HIDE.push();
  return HOOK;
}

// ═════ 2 · КТО ТАКОЙ DOMER ═════════════════════════════════
function sceneDomer() {
  const id = 'domer', s = SC[id];
  const tPk = wt(id, 'покерист'), t07 = wt(id, 'седьмого'), tN1 = wt(id, 'номер'), tCb = wt(id, 'интервью'), tZr = wt(id, 'заработал'), tGv = wt(id, 'говорит');
  UPD.push((t) => setCard('poker', { k: Math.round(24 * ramp(t, tPk, 0.8, E.out)) / 24 }));
  key(s.start - 0.75, 2.3, { ...onCard('polaroid', 8.2, { dx: 0.7, up: 0.16, ox: 0.8, kx: 0.5, ky: 0.35, ka: 0.27 }), tint: 0.02, amb: 0.1, glow: 0.45 }, { arc: 3, drift: [0.02, 0, -0.06] });
  key(tPk - 0.35, 1.2, { ...onCard('poker', 7.2, { dx: 0.3, dy: 0.75, ox: 0.6, kx: 0.3, ky: 0.7, ka: 0.3 }), amb: 0.1 }, { drift: [0.02, 0, -0.05] });
  key(t07 - 0.7, 1.3, { ...onCard('y2007', 6.6, { ox: -0.6, ka: 0.2 }), amb: 0.08 }, { drift: [0, 0, -0.06] });
  key(tN1 - 0.6, 1.2, { ...onCard('no1', 6.6, { ox: -0.6, ka: 0.2 }), amb: 0.08 }, { drift: [0, 0, -0.06] });
  key(tCb - 0.5, 1.4, { ...onCard('cbs', 7.6, { ox: 0.9, ka: 0.25 }), amb: 0.09 }, { drift: [0, 0, -0.05] });
  key(tZr - 0.3, 1.3, { ...onCard('cbs', 6.6, { dy: -0.45, ox: 0.9, ka: 0.25 }), amb: 0.09 }, { drift: [0, 0, -0.04] });
  key(tGv - 0.3, 1.8, { tg: [1.0, -0.75], off: [0.4, -2.6, 11.2], key: [1.4, -0.3, 0.52, 4.6], amb: 0.2, glow: 0.6 }, { drift: [0.03, 0, -0.08] });
  cue(s.start - 0.6, 'whoosh', 0.7); cue(s.start + 0.6, 'pin', 0.6); cue(tPk, 'marker', 0.7); cue(t07 - 0.5, 'paper', 0.5); cue(tN1 - 0.4, 'paper', 0.5); cue(tCb - 0.4, 'paper', 0.6);
}

// ═════ 3 · КАК РАБОТАЕТ РЫНОК ═════════════════════════════
function coinFace(label, arc) {
  const n = 1024, c = T.canvas(n, n), g = c.getContext('2d'), b = T.canvas(n, n), h = b.getContext('2d'), cx = n / 2, cy = n / 2;
  const gr = g.createRadialGradient(cx * 0.78, cy * 0.7, 30, cx, cy, n * 0.56);
  gr.addColorStop(0, '#f6f6fa'); gr.addColorStop(0.6, '#d3d4de'); gr.addColorStop(1, '#a6a7b6');
  g.fillStyle = gr; g.fillRect(0, 0, n, n); h.fillStyle = '#7a7a7a'; h.fillRect(0, 0, n, n);
  const both = (fn) => { fn(g, true); fn(h, false); };
  both((x, a) => { x.strokeStyle = a ? '#eceef4' : '#ffffff'; x.lineWidth = 40; x.beginPath(); x.arc(cx, cy, n * 0.468, 0, TAU); x.stroke(); });
  both((x, a) => { x.strokeStyle = a ? 'rgba(84,85,100,.5)' : '#3a3a3a'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, n * 0.418, 0, TAU); x.stroke(); });
  both((x, a) => { x.fillStyle = a ? 'rgba(100,101,116,.55)' : '#ffffff'; for (let i = 0; i < 80; i++) { const q = (i / 80) * TAU; x.beginPath(); x.arc(cx + Math.cos(q) * n * 0.392, cy + Math.sin(q) * n * 0.392, 5, 0, TAU); x.fill(); } });
  both((x, a) => text(x, label, cx, cy + 156, { size: 440, w: 500, color: a ? '#9596a4' : '#ffffff', align: 'center' }));
  both((x, a) => arcText(x, arc, cx, cy, n * 0.338, 44, a ? '#707182' : '#ffffff'));
  return [c, b];
}
function arcText(x, s, cx, cy, r, size, col) {
  x.save(); x.font = `600 ${size}px "Golos Text"`; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ls = size * 0.42, ws = [...s].map((ch) => x.measureText(ch).width + ls), tot = ws.reduce((a, b) => a + b, 0);
  let a = -Math.PI / 2 - tot / r / 2;
  for (let i = 0; i < s.length; i++) { a += ws[i] / 2 / r; x.save(); x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.rotate(a + Math.PI / 2); x.fillText(s[i], 0, 0); x.restore(); a += ws[i] / 2 / r; }
  x.restore();
}
function ridgesTex() { const c = T.canvas(2048, 32), g = c.getContext('2d'); for (let x = 0; x < 2048; x += 8) { g.fillStyle = (x / 8) % 2 ? '#ffffff' : '#4a4a4a'; g.fillRect(x, 0, 8, 32); } return c; }
function pillCv(w, h, col = C.sig, lw = 5) { const c = T.canvas(w, h), g = c.getContext('2d'); g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.roundRect(lw, lw, w - 2 * lw, h - 2 * lw, (h - 2 * lw) / 2); g.stroke(); return c; }
function arrowCv(w = 300, h = 120, col = C.t3) { const c = T.canvas(w, h), g = c.getContext('2d'); T.arrow(g, 20, h / 2, w - 24, h / 2, { col, lw: 9, head: 36 }); return c; }

function sceneMarket() {
  const id = 'market', s = SC[id], g = grp();
  const grid = Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: g });
  const [ft, bt] = coinFace('$1', 'СЛУЧИЛОСЬ'), [fb, bb] = coinFace('$0', 'НЕ СЛУЧИЛОСЬ');
  const tex = (c, srgb) => Wd.canvasTex(c, srgb);
  const rt = tex(ridgesTex(), false); rt.wrapS = THREE.RepeatWrapping;
  const coin = Wd.coin(tex(ft, true), tex(fb, true), tex(bt, false), tex(bb, false), rt, { parent: g });
  coin.geometry.rotateY(Math.PI / 2); coin.rotation.order = 'YXZ';
  const CP = V(-9.0, 3.8, 2.2);
  const x0 = -7.95, y0 = 4.95, st = 0.205, z = 2.0, slots = [];
  for (let i = 0; i < 100; i++) slots.push(V(x0 + (i % 10) * st, y0 - Math.floor(i / 10) * st, z));
  const dots = slots.map((p, i) => Wd.disc(p, 0.05, '#55566a', { k: 1, parent: g }));
  const hot = [0, 1].map((i) => Wd.disc(slots[i], 0.062, C.sig, { k: 3.2, parent: g }));
  const hotH = [0, 1].map((i) => Wd.halo(slots[i], 0.6, C.sig, { a: 0.8, parent: g }));
  const pill = Wd.canvasMesh(pillCv(420, 160), st + 0.42, { tint: 1.8, parent: g }); pill.position.set(x0 + st / 2, y0, z);
  const cx = x0 + 4.5 * st;
  const hm = bigWord([['$1  =  100¢', C.t2]], 0.16, V(cx, y0 + 0.33, z), { parent: g, l: { f: 'Golos Text', w: 500, ls: 6 } });
  const L2c = T.label([['2¢', C.t1]]), L2p = T.label([['  =  ', C.t3], ['2%', C.sig]]);
  const kk = 0.5 / 160, wl = (L2c.tw + L2p.tw) * kk, yb = y0 - 9 * st - 0.82;
  const p2c = Wd.labelMesh(L2c, { h: 0.5, anchor: [0, 0], parent: g, tint: 1.15 }); p2c.position.set(cx - wl / 2, yb, z);
  const p2p = Wd.labelMesh(L2p, { h: 0.5, anchor: [0, 0], parent: g, tint: 1.15 }); p2p.position.set(cx - wl / 2 + L2c.tw * kk, yb, z);
  // шкала «цена рынка ↔ твоя оценка»
  const sx0 = -10.9, sx1 = -5.9, sy = 3.45, sz = 2.1, sw = sx1 - sx0;
  const sc = grp(g);
  const track = bar(sw, 0.03, C.t3, 0.7, sc); track.position.set((sx0 + sx1) / 2, sy, sz);
  const mk = (x, col, k) => { const m = bar(0.05, 0.5, col, k, sc); m.position.set(x, sy, sz); return m; };
  const xm = sx0 + sw * 0.02, xu = sx0 + sw * 0.34;
  const mM = mk(xm, C.t2, 1), mU = mk(xm, C.sig, 2.6);
  const gap = bar(1, 0.14, C.sig, 1.4, sc); gap.material.userData.noDepth = true;
  const lM = bigWord([['рынок', C.t2]], 0.24, V(xm, sy - 0.5, sz), { parent: sc, anchor: [0.5, 1], l: { f: 'Golos Text', w: 500 } });
  const lU = bigWord([['твоя оценка', C.sig]], 0.24, V(xu, sy + 0.4, sz), { parent: sc, anchor: [0.5, 0], tint: 1.3, l: { f: 'Golos Text', w: 500 } });
  // «шансы → цена»
  const pk = grp(g);
  const ws = bigWord([['ШАНСЫ', C.t1]], 0.42, V(-10.05, 3.3, 2.1), { parent: pk, anchor: [1, 0.5], tint: 1.1 });
  const arw = Wd.canvasMesh(arrowCv(), 0.9, { parent: pk }); arw.position.set(-9.45, 3.3, 2.1);
  const wc = bigWord([['ЦЕНА', C.sig]], 0.42, V(-8.85, 3.3, 2.1), { parent: pk, anchor: [0, 0.5], tint: 1.5 });
  const ms = motes(g, V(-8.6, 3.8), 9, 4);
  remember(g);
  const t0 = s.start, tK = wt(id, 'контракт'), tS = wt(id, 'случилось'), tN = wt(id, 'не'), tPr = wt(id, 'цена'), tOs = wt(id, 'остальные'), tSt = wt(id, 'стоит'), tPc = wt(id, 'процента'),
    tIf = wt(id, 'если'), tHi = wt(id, 'выше'), tCh = wt(id, 'дешево'), tKp = wt(id, 'как', 2), tSc = wt(id, 'считаешь'), tCm = wt(id, 'сравниваешь');
  const tEnd = s.end + 0.6;
  UPD.push((t) => {
    const la = win(t, t0 - 0.6, tEnd, 0.8, 0.7); alpha(g, la); if (!g.visible) return;
    alpha(grid, la);
    // монета: появление, переворот $1 → $0 → $1, уход
    const ka = ramp(t, tK - 0.1, 0.7, E.back), kOut = ramp(t, tPr, 0.8);
    const flip = Math.PI * (ramp(t, tN - 0.05, 0.55) - ramp(t, tPr - 0.3, 0.55));
    coin.rotation.set(Math.PI / 2 - 0.42 + flip, 0.5 + 0.18 * Math.sin(t * 0.7), 0.06);
    const scl = Math.max(0.001, 0.92 * ka * (1 - 0.45 * kOut));
    coin.scale.setScalar(scl);
    coin.position.set(lerp(CP.x, -10.1, kOut), CP.y + 0.04 * Math.sin(t * 1.3), CP.z);
    alpha(coin, la * (1 - ramp(t, tIf - 0.3, 0.6)));
    // 100 точек вылетают из монеты к ячейкам
    const fromC = coin.position;
    dots.forEach((d, i) => {
      const u = ramp(t, tPr + 0.15 + i * 0.016, 0.55, E.out);
      d.position.lerpVectors(fromC, slots[i], u); d.position.z = z + 0.4 * Math.sin(Math.PI * u);
      alpha(d, la * (u > 0.01 ? 1 : 0) * (1 - ramp(t, tIf - 0.2, 0.6)) * (i < 2 ? 1 - ramp(t, tSt, 0.3) : 1));
    });
    const kh = ramp(t, tSt, 0.4, E.out) * (1 - ramp(t, tIf - 0.2, 0.6));
    hot.forEach((d) => alpha(d, la * kh)); hotH.forEach((d) => alpha(d, la * kh * (0.7 + 0.3 * Math.sin(t * 4) ** 2))); alpha(pill, la * kh);
    alpha(hm, la * ramp(t, tOs, 0.5) * (1 - ramp(t, tIf - 0.2, 0.6)));
    alpha(p2c, la * ramp(t, tSt + 0.25, 0.4, E.out) * (1 - ramp(t, tIf - 0.2, 0.6)));
    alpha(p2p, la * ramp(t, tPc - 0.35, 0.45, E.out) * (1 - ramp(t, tIf - 0.2, 0.6)));
    // шкала
    const ks = ramp(t, tIf, 0.5) * (1 - ramp(t, tKp - 0.2, 0.5));
    alpha(sc, la * ks);
    if (sc.visible) {
      const u = ramp(t, tHi - 0.35, 0.8, E.out), xNow = lerp(xm, xu, u);
      mU.position.x = xNow; lU.position.x = xNow;
      alpha(lU, la * ks * ramp(t, tHi - 0.3, 0.4));
      const gw = Math.max(0.001, xNow - xm - 0.04); gap.scale.x = gw; gap.position.set(xm + 0.02 + gw / 2, sy, sz - 0.001);
      alpha(gap, la * ks * ramp(t, tCh - 0.2, 0.4) * (0.6 + 0.4 * Math.sin(t * 5) ** 2));
    }
    // шансы → цена
    const kp = ramp(t, tSc - 0.2, 0.45, E.out);
    alpha(pk, la * Math.max(kp, 0.0001)); alpha(ws, la * kp); alpha(arw, la * ramp(t, tCm - 0.35, 0.4)); alpha(wc, la * ramp(t, tCm - 0.1, 0.45, E.out));
    drift(ms, t);
  });
  key(t0 - 0.85, 2.4, { tg: [-8.35, 3.72], off: [0.55, -1.45, 10.8], fz: 2.1, ap: 420, mb: 16, tint: 0.88, key: [-8.7, 3.25, 0.5, 2.6], amb: 0.1, glow: 0.3, bloom: [0.45, 0.4, 1.15] }, { arc: 3.5, drift: [0, 0, -0.04] });
  key(tKp - 0.2, 1.4, { tg: [-9.45, 3.4], off: [0.3, -1.2, 9.2], fz: 2.1, ap: 420, mb: 16, tint: 0.9, key: [-8.7, 3.25, 0.5, 2.4], amb: 0.1, glow: 0.3, bloom: [0.45, 0.4, 1.15] }, { drift: [0, 0, -0.05] });
  cue(t0 - 0.7, 'whoosh', 0.8); cue(tK, 'coin', 0.9); cue(tN, 'flip', 0.8); cue(tPr + 0.15, 'scatter', 0.8); cue(tSt, 'pop', 0.8); cue(tPc - 0.3, 'pop', 0.6);
  cue(tHi - 0.35, 'slide', 0.6); cue(tSc - 0.2, 'card', 0.6);
  HIDE.push();
}

// ═════ 4 · ПАПА РИМСКИЙ ════════════════════════════════════
function plate(w, h) {
  const c = T.canvas(w, h), g = c.getContext('2d');
  g.fillStyle = 'rgba(16,17,21,.9)'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 28); g.fill();
  g.strokeStyle = 'rgba(236,237,241,.16)'; g.lineWidth = 3; g.stroke();
  return c;
}
function scenePope() {
  const id = 'pope', s = SC[id], g = grp();
  const CD = cc('cardinals'), HOT = CD.at(602, 344, 0.06);
  const F = grp(g); const fc = V(-8.3, -5.05, 2.0);
  const grid = Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: F });
  const N = 251, hotI = 168, field = [];
  for (let i = 0; i < N; i++) { const r = 0.085 * Math.sqrt(i + 0.6), a = i * 2.39996; const p = V(fc.x + Math.cos(a) * r * 1.25, fc.y + Math.sin(a) * r, fc.z); field.push(p); }
  const fd = field.map((p, i) => (i === hotI ? null : Wd.disc(p, 0.035, '#6c6d80', { k: 1, parent: F })));
  const hot = Wd.disc(field[hotI], 0.05, C.sig, { k: 3.4 }), hotH = Wd.halo(field[hotI], 0.7, C.sig, { a: 0.8 });
  g.add(hot, hotH);
  HIDE.push([wt(id, 'двести') - 0.3, wt(id, 'одному', 1, true) + 0.3]);
  const odds = bigWord([['250', C.t1], [' : ', C.t3], ['1', C.sig]], 0.62, V(fc.x, fc.y + 1.6, fc.z), { parent: F, tint: 1.1 });
  // дым, плашка, «+$100 000»
  const sm = grp(g);
  const s1 = Wd.smoke({ w: 4.4, h: 7.2, alpha: 1, seed: 1, col: '#ffffff', parent: sm }); s1.position.set(-5.15, -2.9, 1.1); s1.material.uniforms.col.value.multiplyScalar(1.35);
  const s2 = Wd.smoke({ w: 3.0, h: 5.8, alpha: 0.75, seed: 7, parent: sm }); s2.position.set(-4.3, -2.7, 1.9);
  const s3 = Wd.smoke({ w: 2.4, h: 3.6, alpha: 0.55, seed: 3, col: '#cfc8ff', parent: sm }); s3.position.set(-5.3, -5.0, 0.8);
  const X = -4.05, Y = -4.3, Z = 2.7, pl = grp(g);
  const pm = Wd.canvasMesh(plate(660, 320), 2.3, { parent: pl, order: 8 }); pm.position.set(X, Y + 0.22, Z - 0.02);
  const sub = bigWord([['ПАПА РИМСКИЙ', C.t2]], 0.12, V(X, Y + 0.68, Z), { parent: pl, anchor: [0.5, 1], l: { f: 'Golos Text', w: 500, ls: 7 } });
  const lm = bigWord([['Лев XIV', C.t1]], 0.56, V(X, Y - 0.12, Z), { parent: pl, tint: 1.15 });
  const ms = motes(g, V(-6.5, -4), 10, 5);
  remember(g); remember(stamps.pope);
  const t0 = s.start, t250 = wt(id, 'двести'), tNo = wt(id, 'почти'), tDm = wt(id, 'домер'), tOt = wt(id, 'отсеивает'), tSv = wt(id, 'связям', 1, true), tSt = wt(id, 'ставит'),
    tQ = wt(id, 'как'), tQ1 = wt(id, 'закончилось', 1, true), tWh = wt(id, 'белый'), tBe = wt(id, 'становится'), tWin = wt(id, 'выигрыш'), tSto = wt(id, 'сто');
  UPD.push((t) => {
    const la = win(t, t0 - 0.7, s.end + 1.0, 0.8, 0.8); alpha(g, la); if (!g.visible) { alpha(stamps.pope, t > tSto ? 1 : 0); return; }
    // поле 251: появляется, гаснет, остаётся одна → летит на лист
    const kf = ramp(t, t0 + 0.2, 0.9) * (1 - ramp(t, tDm, 0.8));
    alpha(F, la * Math.max(kf, 0.0001)); alpha(grid, la * kf);
    fd.forEach((d, i) => { if (!d) return; const appear = ramp(t, t0 + 0.2 + (i / N) * 0.9, 0.3); alpha(d, la * kf * appear * (1 - 0.7 * ramp(t, tNo, 0.9))); });
    alpha(odds, la * kf * ramp(t, t250 - 0.15, 0.5, E.out));
    const u = ramp(t, tDm + 0.1, 1.3);
    const hp = field[hotI].clone().lerp(HOT, u); hot.position.copy(hp); hotH.position.copy(hp);
    hot.scale.setScalar(1 + 0.6 * Math.sin(Math.PI * u));
    alpha(hot, la * ramp(t, t0 + 1.0, 0.4) * (1 - ramp(t, tDm + 1.3, 0.5))); alpha(hotH, la * ramp(t, t0 + 1.0, 0.4) * (1 - ramp(t, tDm + 1.3, 0.6)));
    // лист кардиналов: кресты, кольцо
    const nx = Math.floor(20 * ramp(t, tOt, tSv - tOt + 0.2, (x) => x));
    setCard('cardinals', { n: nx, k: Math.round(20 * ramp(t, tSt + 0.1, 0.8, E.out)) / 20 });
    // белый дым
    const ks = ramp(t, tWh - 0.2, 1.4);
    alpha(sm, la * ks);
    [s1, s2, s3].forEach((m, i) => (m.material.uniforms.time.value = 1.3 + i * 2.2 + (t - tWh) * 0.55));
    sm.position.y = -0.8 * (1 - E.out(seg(t, tWh - 0.2, tWh + 2.5)));
    alpha(pl, la * ramp(t, tBe, 0.6, E.out)); pl.position.y = -0.12 * (1 - ramp(t, tBe, 0.6, E.out));
    alpha(stamps.pope, t > tSto ? 1 : 0); stamps.pope.position.z = 0.03 * (1 - E.out(seg(t, tSto, tSto + 0.12)));
    drift(ms, t);
  });
  key(t0 - 0.8, 2.4, { tg: [-8.3, -4.85], off: [0.7, -1.8, 11.4], fz: 2.0, ap: 380, mb: 15, tint: 0.94, key: [-8.3, -4.3, 0.45, 3.0], amb: 0.08, glow: 0.25, bloom: [0.5, 0.45, 1.15] }, { arc: 4, drift: [0, 0, -0.05] });
  key(tDm, 1.6, { ...onCard('cardinals', 9.6, { dx: 0.1, ox: 0.9, ka: 0.42, kI: 4.9 }), tint: 0.06, amb: 0.1, glow: 0.4, bloom: [0.6, 0.5, 1.22] }, { drift: [0, 0, -0.06] });
  key(tQ - 0.3, tWh - tQ + 0.3, { tg: [HOT.x + 0.15, HOT.y - 0.55], off: [0.5, -1.5, 6.0], key: [HOT.x, HOT.y, 0.2, 5.2], amb: 0.05, tint: 0.1, glow: 0.3 }, { f: (x) => E.inOut(x) });
  key(tWh - 0.1, 1.8, { tg: [-7.05, -4.75], off: [1.5, -2.2, 11.2], fz: 0.05, ap: 300, mb: 12, tint: 0.14, key: [-8.3, -4.3, 0.42, 4.9], amb: 0.12, glow: 0.45, bloom: [0.6, 0.5, 1.2] }, { drift: [0, 0, -0.05] });
  cue(t0 - 0.7, 'whoosh', 0.8); cue(t0 + 0.2, 'scatter', 0.6); cue(t250 - 0.1, 'hit', 0.7); cue(tDm + 0.1, 'riser', 0.4); cue(tDm + 1.3, 'pin', 0.7);
  for (let i = 0; i < 6; i++) cue(lerp(tOt, tSv, i / 6) + 0.1, 'marker', 0.35);
  cue(tSt + 0.1, 'marker', 0.7); cue(tWh - 0.15, 'swell', 1); cue(tBe, 'chime', 0.7); cue(tSto, 'stamp', 1);
  MUS.push({ name: 'question', t0: tQ - 0.1, t1: tWh - 0.15 });
}

// ═════ 5 · ВЭНС ═══════════════════════════════════════════
function sceneVance(HOOK) {
  const id = 'vance', s = SC[id], g = grp();
  const t0 = s.start, t5 = wt(id, 'пять'), tRem = wt(id, 'помнишь'), tDm = wt(id, 'домер'), tF1 = wt(id, 'фамилия'), tPr = wt(id, 'прошлого'), tTw = wt(id, 'двумя'),
    tBet = wt(id, 'поставил'), tBo = wt(id, 'обоих'), tEarly = wt(id, 'рано'), tPk = wt(id, 'пока'), tUn = wt(id, 'понял', 1, true), tGu = wt(id, 'угадывал'), tGu1 = wt(id, 'угадывал', 1, true), tCt = wt(id, 'считал');
  // «2% = 2¢» у стикера
  const S2 = cc('pct').at(150, 150, 0);
  const c2 = bigWord([['=  2¢', C.sig]], 0.42, V(S2.x + 1.0, S2.y - 0.05, 1.2), { parent: g, anchor: [0, 0.5], tint: 1.4 });
  // PENCE → VANCE
  const vg = grp(g), z = 2.2, cx = 8.45, yV = -5.25, yP = -3.68, hV = 1.05, hP = 0.5;
  const vgrid = Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: vg });
  const word = (w, y, h, colOf, tintOf) => {
    const size = 160, ls = size * 0.08, ws = [...w].map((ch) => T.label([[ch, '#fff']], { size, ls }).tw), tot = ws.reduce((a, b) => a + b, 0), k = h / size;
    let x = cx - (tot * k) / 2; const out = [];
    [...w].forEach((ch, i) => { const m = Wd.labelMesh(lbl([[ch, colOf(i)]], { ls }), { h, anchor: [0, 0], parent: vg, tint: tintOf(i) }); m.position.set(x, y, z); out.push({ m, x: x + (ws[i] * k) / 2, w: ws[i] * k }); x += ws[i] * k; });
    return out;
  };
  const Pw = word('PENCE', yP, hP, (i) => (i < 2 ? C.t3 : C.t2), () => 1);
  const Vw = word('VANCE', yV, hV, (i) => (i < 2 ? C.sig : C.t1), (i) => (i < 2 ? 2.4 : 1.1));
  const strikes = [], conn = [], glows = [];
  Pw.slice(0, 2).forEach(({ x, w }, i) => {
    const b = bar(w * 0.9, 0.035, C.t2, 0.9, vg); b.position.set(x, yP + hP * 0.34, z + 0.01); strikes.push(b);
    const dd = []; for (let k = 0; k < 9; k++) dd.push(Wd.disc(V(x, yP - 0.16 - k * 0.09, z), 0.014, C.sig, { k: 2, parent: vg })); conn.push(dd);
    glows.push(Wd.halo(V(Vw[i].x, yV + hV * 0.35, z - 0.05), 1.2, C.sig, { a: 0.22, parent: vg }));
  });
  // «заходил рано»: ось времени, точка входа слева, толпа справа
  const eg = grp(g), ex0 = 5.9, ex1 = 10.6, ey = 0.35, ez = 2.2;
  const egrid = Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: eg });
  const axis = bar(ex1 - ex0, 0.02, C.t3, 0.7, eg); axis.position.set((ex0 + ex1) / 2, ey, ez);
  const evt = bar(0.025, 0.9, C.t2, 0.8, eg); evt.position.set(ex1, ey + 0.3, ez);
  const entry = Wd.disc(V(ex0 + 0.25, ey, ez), 0.08, C.sig, { k: 3.4, parent: eg }), entryH = Wd.halo(V(ex0 + 0.25, ey, ez), 0.9, C.sig, { a: 0.7, parent: eg });
  const eL = bigWord([['РАНО', C.sig]], 0.22, V(ex0 + 0.25, ey + 0.32, ez), { parent: eg, tint: 1.5 });
  const r = rng(31), crowd = [];
  for (let i = 0; i < 70; i++) { const u = Math.pow(r(), 0.35); crowd.push({ m: Wd.disc(V(lerp(ex0 + 1.2, ex1 - 0.1, u), ey + (r() - 0.5) * 0.9 * u + 0.02, ez), 0.03, '#8a8ba0', { k: 1, parent: eg }), u }); }
  // «НЕ УГАДЫВАЛ» → «СЧИТАЛ»
  const bg = grp(g), bc = V(7.75, 0.2, 2.4);
  const nGu = bigWord([['НЕ УГАДЫВАЛ', C.t3]], 0.62, bc.clone().add(V(0, 0.35, 0)), { parent: bg });
  const Lg = T.label([['НЕ УГАДЫВАЛ', C.t3]]), gw = (Lg.tw * 0.62) / 160;
  const gStrike = bar(1, 0.05, C.t2, 1, bg); gStrike.position.set(bc.x, bc.y + 0.35 + 0.62 * 0.36, bc.z + 0.01);
  const nCt = bigWord([['СЧИТАЛ', C.sig]], 1.05, bc.clone().add(V(0, -0.95, 0)), { parent: bg, tint: 1.6 });
  const nCtH = Wd.halo(bc.clone().add(V(0, -0.6, -0.05)), 3.2, C.sig, { a: 0.18, parent: bg });
  remember(g);
  UPD.push((t) => {
    alpha(g, win(t, t0 - 0.5, s.end + 1.2, 0.5, 0.8)); if (!g.visible) return;
    alpha(c2, ramp(t, tRem + 0.3, 0.5, E.out) * (1 - ramp(t, tDm - 0.4, 0.5)));
    // PENCE / VANCE
    const kv = ramp(t, tF1 - 0.3, 0.6) * (1 - ramp(t, tBet - 0.4, 0.6));
    alpha(vg, Math.max(kv, 0.0001)); alpha(vgrid, kv);
    Vw.forEach(({ m }, i) => { const k = ramp(t, tF1 + i * 0.07, 0.45, E.out); alpha(m, kv * k); m.position.y = yV - 0.25 * (1 - k); });
    Pw.forEach(({ m }, i) => { const k = ramp(t, tPr + i * 0.06, 0.45, E.out); alpha(m, kv * k * (i < 2 ? 1 - 0.45 * ramp(t, tTw, 0.4) : 1)); });
    strikes.forEach((b, i) => { const k = ramp(t, tTw + i * 0.12, 0.3, E.out); b.scale.x = Math.max(0.001, k); alpha(b, kv * (k > 0.01 ? 1 : 0)); });
    conn.forEach((dd, i) => dd.forEach((d, k) => alpha(d, kv * ramp(t, tTw + 0.25 + i * 0.1 + k * 0.035, 0.15))));
    glows.forEach((h) => alpha(h, kv * ramp(t, tTw + 0.5, 0.5)));
    Vw.slice(0, 2).forEach(({ m }) => (m.material.uniforms.tint.value.setScalar(lerp(1.1, 2.4, ramp(t, tTw + 0.4, 0.5)))));
    // рано
    const ke = ramp(t, tBo - 0.1, 0.6) * (1 - ramp(t, tGu - 0.5, 0.4));
    alpha(eg, Math.max(ke, 0.0001)); alpha(egrid, ke); alpha(axis, ke); alpha(evt, ke * ramp(t, tBo + 0.3, 0.4));
    alpha(entry, ke * ramp(t, tEarly - 0.2, 0.3, E.out)); alpha(entryH, ke * ramp(t, tEarly - 0.2, 0.5)); alpha(eL, ke * ramp(t, tEarly, 0.4, E.out));
    crowd.forEach(({ m, u }) => alpha(m, ke * ramp(t, lerp(tPk, tUn, u), 0.25)));
    // считал
    const kb = ramp(t, tGu - 0.35, 0.45) * (1 - ramp(t, s.end + 0.1, 0.4));
    alpha(bg, Math.max(kb, 0.0001)); alpha(nGu, kb * (1 - 0.35 * ramp(t, tGu1, 0.3)));
    const ks = ramp(t, tGu1 - 0.05, 0.3, E.out); gStrike.scale.x = Math.max(0.001, gw * ks); gStrike.position.x = bc.x - gw / 2 + (gw * ks) / 2; alpha(gStrike, kb * (ks > 0.01 ? 1 : 0));
    const kc = ramp(t, tCt - 0.05, 0.4, E.out); alpha(nCt, kb * kc); nCt.scale.setScalar(1 + 0.08 * (1 - kc)); alpha(nCtH, kb * kc);
  });
  // хук-график — отсылка на «поставил около 4 000 → забрал около 250 000»
  HOOK.force = (t) => (t < s.start ? (t < SC.hook.end + 1.5 ? 1 - ramp(t, wt('hook', 'через'), 1.1) : 0) : win(t, tBet - 0.2, tBo, 0.5, 0.5) * 0.9);
  HOOK.forceP = false;
  const pBase = HOOK.prog; HOOK.prog = (t) => (t < s.start ? pBase(t) : ramp(t, tBet, wt(id, 'пятидесяти', 1, true) - tBet, E.inOut));
  // камера
  key(t0 - 0.7, 2.6, { tg: [8.85, 0.0], off: [-1.0, -2.2, 9.2], fz: 0.05, ap: 320, mb: 13, tint: 0.03, key: [9.05, 0.62, 0.36, 4.8], amb: 0.12, glow: 0.45, bloom: [0.6, 0.5, 1.22] }, { arc: 5, drift: [0, 0, -0.05] });
  key(t5 - 0.2, 2.0, { ...onCard('pct', 6.6, { dx: 1.0, ox: 0.4, ka: 0.24 }), tint: 0.03, amb: 0.08 }, { drift: [0.02, 0, -0.05] });
  key(tRem + 0.1, 1.0, { ...onCard('pct', 6.6, { dx: 1.5, ox: 0.4, ka: 0.24 }), tint: 0.3, fz: 1.0, amb: 0.08 }, { drift: [0.02, 0, -0.05] });
  key(tDm - 0.3, 1.8, { tg: [8.55, -5.55], off: [0.3, -2.0, 9.6], fz: 0.05, tint: 0.04, key: [8.5, -5.1, 0.36, 4.6], amb: 0.1 }, { drift: [0, 0, -0.06] });
  key(tF1 - 0.35, 1.0, { tg: [8.5, -4.7], off: [0.35, -1.2, 10.6], fz: 2.2, ap: 420, mb: 16, tint: 0.95, key: [8.5, -5.1, 0.45, 3.0], amb: 0.06, bloom: [0.6, 0.5, 1.15] }, { drift: [0, 0, -0.06] });
  key(tBet - 0.45, 1.6, { tg: [7.75, 0.2], off: [-3.1, -2.4, 10.2], fz: 1.0, ap: 950, mb: 18, tint: 0.45, key: [9.1, 0.4, 0.34, 4.6], amb: 0.12, glow: 0.4, bloom: [0.65, 0.5, 1.2] }, { arc: 2.5, drift: [0, 0, -0.06] });
  key(tBo - 0.15, 1.3, { tg: [8.25, 0.0], off: [0, -1.4, 9.8], fz: 2.2, ap: 400, mb: 16, tint: 0.93, key: [9.1, 0.4, 0.34, 3], amb: 0.06, glow: 0.25, bloom: [0.6, 0.5, 1.15] }, { drift: [0, 0, -0.05] });
  key(tGu - 0.4, 0.9, { tg: [7.75, 0.55], off: [0, -1.0, 9.4], fz: 2.4, tint: 0.92, key: [9.1, 0.4, 0.34, 2], amb: 0.06, glow: 0.2 }, { drift: [0, 0, -0.08] });
  HIDE.push([tGu - 0.4, s.end + 0.4]);
  cue(t0 - 0.6, 'whoosh', 0.9); cue(t5 - 0.1, 'whoosh', 0.5); cue(tRem + 0.3, 'pop', 0.6); cue(tDm - 0.2, 'whoosh', 0.5);
  for (let i = 0; i < 5; i++) cue(tF1 + i * 0.07, 'tick', 0.45);
  for (let i = 0; i < 5; i++) cue(tPr + i * 0.06, 'tick', 0.3);
  cue(tTw, 'strike', 0.8); cue(tTw + 0.45, 'chime', 0.6); cue(tBet - 0.4, 'whoosh', 0.6); cue(tBet, 'riser', 0.6);
  cue(tEarly - 0.2, 'pop', 0.8); cue(tPk, 'scatter', 0.5); cue(tGu1, 'strike', 0.8); cue(tCt, 'hit', 1.1);
}

// ═════ 6 · КАК ОН ЖИВЁТ ═══════════════════════════════════
function sceneLife() {
  const id = 'life', s = SC[id], g = grp();
  const t0 = s.start, tNo = wt(id, 'нет'), tWk = wt(id, 'работа'), tWk1 = wt(id, 'работа', 1, true), tMo = wt(id, 'утро'), tSp = wt(id, 'проводил'), tWe = wt(id, 'неделю', 1, true),
    tMk = wt(id, 'следил'), tMk1 = wt(id, 'рынков', 1, true), tSl = wt(id, 'спал');
  // «лёгкие деньги?» → «работа»
  const bg = grp(g), bc = V(7.75, 0.2, 2.4);
  const eM = bigWord([['ЛЁГКИЕ ДЕНЬГИ?', C.t3]], 0.62, bc.clone().add(V(0, 0.35, 0)), { parent: bg });
  const Le = T.label([['ЛЁГКИЕ ДЕНЬГИ?', C.t3]]), ew = (Le.tw * 0.62) / 160;
  const eS = bar(1, 0.05, C.t2, 1, bg); eS.position.set(bc.x, bc.y + 0.35 + 0.62 * 0.36, bc.z + 0.01);
  const wk = bigWord([['РАБОТА', C.t1]], 1.05, bc.clone().add(V(0, -0.95, 0)), { parent: bg, tint: 1.2 });
  // неделя 7 × 24: 100 часов
  const H0 = cc('hours').at(0, 135, 0), wg = grp(g), cs = 0.085, wx = H0.x - 0.35 - 24 * cs, wy = H0.y + 3.5 * cs, wz = 1.0;
  const cells = [];
  const order = (() => { const a = [...Array(168).keys()], r = rng(5); a.sort((p, q) => { const hp = p % 24, hq = q % 24; const sp = hp < 6 ? 1 : 0, sq = hq < 6 ? 1 : 0; return sp - sq || r() - 0.5; }); return a; })();
  for (let i = 0; i < 168; i++) { const d = Math.floor(i / 24), h = i % 24; const m = bar(cs * 0.78, cs * 0.78, '#3a3b48', 1, wg); m.position.set(wx + h * cs, wy - d * cs, wz); cells.push(m); }
  const lit = order.slice(0, 100).map((i) => { const m = bar(cs * 0.78, cs * 0.78, C.sig, 2.2, wg); m.position.copy(cells[i].position); m.position.z += 0.001; return m; });
  // 128 000 рынков: облако точек
  const M0 = cc('markets').at(440, 125, 0), N = 6000, pos = new Float32Array(N * 3), r = rng(9);
  for (let i = 0; i < N; i++) { const a = r() * TAU, rr = Math.pow(r(), 0.6) * 1.5, zz = (r() - 0.5) * 1.4; pos[i * 3] = Math.cos(a) * rr * 1.25; pos[i * 3 + 1] = Math.sin(a) * rr * 0.85; pos[i * 3 + 2] = zz; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: new THREE.Color('#9b93e8').multiplyScalar(1.1), size: 0.022, transparent: true, depthWrite: false, sizeAttenuation: true }));
  pts.position.set(M0.x + 1.95, M0.y, 1.6); g.add(pts);
  const one = Wd.disc(V(pts.position.x, pts.position.y, 2.4), 0.05, C.sig, { k: 3.4, parent: g });
  // сутки: сектор сна 4–5 ч
  const SL = cc('sleep').at(300, 150, 0), dc = T.canvas(512, 512), dg = dc.getContext('2d');
  dg.strokeStyle = 'rgba(236,237,241,.22)'; dg.lineWidth = 10; dg.beginPath(); dg.arc(256, 256, 200, 0, TAU); dg.stroke();
  for (let h = 0; h < 24; h++) { const a = (h / 24) * TAU - Math.PI / 2; dg.fillStyle = 'rgba(236,237,241,.35)'; dg.beginPath(); dg.arc(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236, h % 6 ? 3 : 6, 0, TAU); dg.fill(); }
  const day = Wd.canvasMesh(dc, 1.5, { parent: g }); day.position.set(SL.x + 1.25, SL.y - 0.1, 1.2);
  const sec = T.canvas(512, 512), sg = sec.getContext('2d');
  sg.strokeStyle = C.sig; sg.lineWidth = 34; sg.lineCap = 'round'; sg.beginPath(); sg.arc(256, 256, 200, -Math.PI / 2, -Math.PI / 2 + (4.5 / 24) * TAU); sg.stroke();
  const sct = Wd.canvasMesh(sec, 1.5, { parent: g, tint: 2.2 }); sct.position.copy(day.position); sct.position.z += 0.001;
  remember(g);
  UPD.push((t) => {
    alpha(g, win(t, t0 - 0.6, s.end + 1.0, 0.4, 0.8)); if (!g.visible) return;
    const kb = ramp(t, t0 + 0.05, 0.4) * (1 - ramp(t, tMo - 0.35, 0.5));
    alpha(bg, Math.max(kb, 0.0001)); alpha(eM, kb * (1 - 0.4 * ramp(t, tNo, 0.3)));
    const ks = ramp(t, tNo, 0.3, E.out); eS.scale.x = Math.max(0.001, ew * ks); eS.position.x = bc.x - ew / 2 + (ew * ks) / 2; alpha(eS, kb * (ks > 0.01 ? 1 : 0));
    const kw = ramp(t, tWk - 0.05, 0.4, E.out); alpha(wk, kb * kw); wk.scale.setScalar(1 + 0.08 * (1 - kw));
    const kg = ramp(t, tSp - 0.4, 0.5) * (1 - ramp(t, tSl - 0.3, 0.5));
    alpha(wg, Math.max(kg, 0.0001)); cells.forEach((c) => alpha(c, kg * 0.8));
    const nl = 100 * ramp(t, tSp, tWe - tSp, (x) => x);
    lit.forEach((m, i) => alpha(m, kg * clamp(nl - i)));
    const km = ramp(t, tMk - 0.2, 0.6) * (1 - ramp(t, tSl, 0.6));
    const sp = 0.15 + 0.85 * ramp(t, tMk, tMk1 - tMk + 0.3, E.out); pts.scale.setScalar(sp);
    alpha(pts, km * ramp(t, tMk + 0.25, 0.8)); alpha(one, km * (1 - ramp(t, tMk + 0.5, 0.6)));
    pts.rotation.z = (t - tMk) * 0.03;
    const kd = ramp(t, tSl - 0.2, 0.5); alpha(day, kd); alpha(sct, kd * ramp(t, tSl + 0.3, 0.5));
  });
  HIDE.push([t0 - 0.4, tWk1 + 0.35]);
  key(t0 - 0.6, 1.2, { tg: [7.75, 0.55], off: [0, -1.0, 9.4], fz: 2.4, ap: 400, mb: 16, tint: 0.92, key: [9.1, 0.4, 0.34, 1.5], amb: 0.06, glow: 0.2 }, { drift: [0, 0, -0.08] });
  key(tMo - 0.4, 2.4, { ...onCard('hours', 9.0, { dx: -0.9, ox: 0.5, ka: 0.34 }), fz: 0.05, ap: 320, mb: 13, tint: 0.04, amb: 0.1, glow: 0.4, bloom: [0.6, 0.5, 1.22] }, { arc: 5, drift: [0, 0, -0.05] });
  key(tMk - 0.35, 1.4, { ...onCard('markets', 8.6, { dx: 1.9, dy: 0.35, ox: 0.5, ka: 0.26 }), fz: 0.6, amb: 0.05 }, { drift: [0, 0, -0.06] });
  key(tSl - 0.35, 1.3, { ...onCard('sleep', 7.8, { dx: 0.8, ox: 0.3, ka: 0.28 }), fz: 0.4, amb: 0.08 }, { drift: [0, 0, -0.05] });
  cue(t0 - 0.3, 'card', 0.6); cue(tNo, 'strike', 0.8); cue(tWk, 'hit', 0.9); cue(tMo - 0.4, 'whoosh', 0.8);
  MUS.push({ name: 'clock', t0: tSp - 0.3, t1: tSl + 1.5 });
  cue(tMk, 'scatter', 0.7); cue(tSl, 'pop', 0.5);
}

// ═════ 7 · ПРОИГРЫШИ ══════════════════════════════════════
function sceneLosses() {
  const id = 'losses', s = SC[id], g = grp();
  const t0 = s.start, tOd = wt(id, 'одобрили'), tEsh = wt(id, 'еще'), tSt = wt(id, 'стал'), tRm = wt(id, 'помни'), tWn = wt(id, 'выиграл'), tLs = wt(id, 'проиграл', 1, true);
  // «чей-то выигрыш = чей-то проигрыш»: точки перетекают
  const A = V(14.1, -0.25, 2.2), Bq = V(17.9, -0.25, 2.2), n = 46, r = rng(41), P = [];
  for (let i = 0; i < n; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 0.55; P.push({ off: V(Math.cos(a) * rr, Math.sin(a) * rr * 0.75, 0), m: Wd.disc(Bq, 0.04, '#8a8ba0', { k: 1, parent: g }), mv: Wd.disc(Bq, 0.045, C.sig, { k: 3, parent: g }), d: r() }); }
  const base = []; for (let i = 0; i < 18; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 0.4; base.push(Wd.disc(A.clone().add(V(Math.cos(a) * rr, Math.sin(a) * rr * 0.75, 0)), 0.045, C.sig, { k: 3, parent: g })); }
  const hA = Wd.halo(A, 1.6, C.sig, { a: 0.25, parent: g });
  const ms = motes(g, V(16, -2), 10, 9);
  remember(g); remember(stamps.l1); remember(stamps.l2);
  UPD.push((t) => {
    alpha(stamps.l1, t > tOd ? 1 : 0); stamps.l1.position.z = 0.03 * (1 - E.out(seg(t, tOd, tOd + 0.12)));
    alpha(stamps.l2, t > tSt ? 1 : 0); stamps.l2.position.z = 0.03 * (1 - E.out(seg(t, tSt, tSt + 0.12)));
    alpha(g, win(t, t0 - 0.5, s.end + 1.0, 0.5, 0.8)); if (!g.visible) return;
    const kf = ramp(t, tRm - 0.2, 0.6);
    base.forEach((m) => alpha(m, kf)); alpha(hA, kf * ramp(t, tLs - 0.4, 0.8));
    P.forEach(({ off, m, mv, d }) => {
      const u = ramp(t, lerp(tWn - 0.1, tLs - 0.7, d), 0.9, E.inOut);
      const p = Bq.clone().add(off).lerp(A.clone().add(off.clone().multiplyScalar(0.8)), u); p.y += 0.6 * Math.sin(Math.PI * u);
      m.position.copy(Bq.clone().add(off)); mv.position.copy(p);
      alpha(m, kf * (u < 0.02 ? 1 : 0)); alpha(mv, kf * (u >= 0.02 ? 1 : 0));
    });
    drift(ms, t);
  });
  key(t0 - 0.8, 2.6, { ...onCard('loss1', 8.6, { ox: -0.6, ka: 0.3 }), fz: 0.05, ap: 320, mb: 13, tint: 0.04, amb: 0.08, glow: 0.4, bloom: [0.6, 0.5, 1.25] }, { arc: 5, drift: [0.02, 0, -0.05] });
  key(tEsh - 0.25, 1.5, { ...onCard('loss2', 8.6, { ox: -0.4, ka: 0.3 }), amb: 0.08 }, { drift: [0.02, 0, -0.05] });
  key(tRm - 0.3, 1.5, { tg: [16.0, -1.6], off: [-0.8, -2.1, 11.5], fz: 2.2, ap: 380, mb: 14, tint: 0.7, key: [16.0, -2.0, 0.5, 4.0], amb: 0.08, glow: 0.3, bloom: [0.6, 0.5, 1.2] }, { drift: [0, 0, -0.06] });
  cue(t0 - 0.7, 'whoosh', 0.9); cue(t0 + 2.9, 'low', 1); cue(tOd, 'stamp', 1); cue(tEsh - 0.2, 'whoosh', 0.5); cue(tSt, 'stamp', 1); cue(tWn - 0.1, 'flow', 0.8);
  MUS.push({ name: 'dark', t0: t0 - 0.5, t1: s.end + 0.5 });
}

// ═════ 8 · ЧЕТЫРЕ ПРАВИЛА ═════════════════════════════════
function sceneRules() {
  const id = 'rules', s = SC[id];
  const t0 = s.start, ts = [wt(id, 'первое'), wt(id, 'второе'), wt(id, 'третье'), wt(id, 'четвертое')];
  UPD.push((t) => { let n = 0; ts.forEach((x) => (n += ramp(t, x - 0.1, 0.9, (u) => u))); setCard('rules', { n: Math.round(n * 24) / 24 }); });
  const R = cc('rules');
  const fr = (py, d) => { const p = R.at(320, py, 0); return { tg: [p.x + 0.15, p.y - 0.536 * d * 0.1], off: [0.35, -1.9 * d / 10, d], key: [p.x, p.y, 0.3, 4.6] }; };
  key(t0 - 0.85, 2.4, { ...fr(300, 9.0), fz: 0.05, ap: 300, mb: 12, tint: 0.03, amb: 0.08, glow: 0.4, bloom: [0.6, 0.5, 1.25] }, { arc: 4, drift: [0, 0, -0.05] });
  key(ts[0] - 0.3, 1.2, { ...fr(250, 7.2), amb: 0.07 }, { drift: [0, -0.04, 0] });
  key(ts[1] - 0.3, 1.0, { ...fr(330, 7.2) }, { drift: [0, -0.04, 0] });
  key(ts[2] - 0.3, 1.0, { ...fr(430, 7.2) }, { drift: [0, -0.04, 0] });
  key(ts[3] - 0.3, 1.2, { ...fr(500, 6.8), tg: [R.at(320, 500).x + 0.75, R.at(320, 500).y - 0.536 * 6.8 * 0.1 - 0.15], key: [R.at(320, 500).x, R.at(320, 500).y, 0.26, 5.0] }, { drift: [0, 0, -0.06] });
  cue(t0 - 0.7, 'whoosh', 0.8); ts.forEach((x) => { cue(x - 0.1, 'pop', 0.55); cue(x + 0.35, 'marker', 0.6); });
}

// ═════ 9 · ФИНАЛ ══════════════════════════════════════════
function sceneFinale() {
  const id = 'finale', s = SC[id], gA = grp(Wd.A);
  const t0 = s.start, tAr = wt(id, 'армада'), tDl = wt(id, 'делят'), tDoc = wt(id, 'находит'), tOth = wt(id, 'другой'), tDt = wt(id, 'дату'), tTr = wt(id, 'третий'), tCl = wt(id, 'закрытое'),
    tLk = wt(id, 'ссылка'), tEnd = s.end;
  // импульсы по нитям
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.sig).multiplyScalar(3.5), transparent: true });
  const geo = new THREE.SphereGeometry(0.06, 16, 12), r = rng(12), pulses = [];
  threads.forEach((th) => { const curve = th.geometry.parameters.path; for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(geo, mat); gA.add(m); pulses.push({ m, curve, ph: r(), sp: 0.12 + r() * 0.12, dir: r() < 0.5 ? 1 : -1 }); } });
  UPD.push((t) => {
    setCard('doc', { k: Math.round(20 * ramp(t, tDoc, 0.9, E.out)) / 20 });
    setCard('cal', { k: Math.round(20 * ramp(t, tDt, 0.8, E.out)) / 20 });
    const hk = SC.hook, kp = Math.max(win(t, wt('hook', 'через') + 0.4, wt('hook', 'почему') + 0.6, 0.8, 0.8), win(t, tCl - 0.2, TM.total + 1, 1.0, 0.5));
    gA.visible = kp > 0.01; mat.opacity = kp;
    if (gA.visible) pulses.forEach((p) => { let u = (p.ph + t * p.sp * p.dir) % 1; if (u < 0) u += 1; p.m.position.copy(p.curve.getPointAt(u)); });
  });
  key(t0 - 0.85, 2.6, { ...onCard('polaroid', 7.4, { ox: 0.4, ka: 0.17, kI: 6.5 }), fz: 0.05, ap: 300, mb: 13, tint: 0.03, amb: 0.03, glow: 0.2, bloom: [0.6, 0.5, 1.25] }, { arc: 5, drift: [0, 0, -0.08] });
  key(tAr - 0.2, 2.6, { tg: [-14.9, -0.7], off: [0.6, -2.2, 11.4], key: [-14.9, -0.3, 0.55, 4.6], amb: 0.18, glow: 0.7, tint: 0.03 }, { arc: 5, drift: [0, 0, -0.06] });
  key(tDoc - 0.35, 1.2, { ...onCard('doc', 8.0, { ox: 0.4, ka: 0.36 }), amb: 0.16, glow: 0.7 }, { drift: [0, 0, -0.06] });
  key(tOth - 0.25, 1.2, { ...onCard('cal', 7.6, { ox: 0.4, ka: 0.36 }), amb: 0.16, glow: 0.7 }, { drift: [0, 0, -0.06] });
  key(tTr - 0.25, 1.2, { ...onCard('whatif', 7.4, { ox: 0.3, ka: 0.34 }), amb: 0.16, glow: 0.7 }, { drift: [0, 0, -0.06] });
  key(tCl - 0.4, 3.2, { tg: [-1.5, -0.9], off: [0, -3.2, 31], fz: 0.05, ap: 160, mb: 5, tint: 0.16, key: [0, 0, 0.8, 3.4], amb: 0.45, glow: 1.5, bloom: [0.55, 0.45, 1.05] }, { drift: [0.05, 0, 0.12] });
  key(tLk - 0.3, 2.5, { tg: [0, -0.9], off: [0, -3.2, 34], fz: 9, ap: 640, mb: 13, tint: 0.62, key: [0, 0, 0.8, 3.0], amb: 0.3, glow: 1.3, bloom: [0.5, 0.45, 1.0] }, { drift: [0, 0, 0.1] });
  END.t = tLk; END.t1 = TM.total;
  cue(t0 - 0.7, 'whoosh', 0.9); cue(tAr - 0.2, 'whoosh', 0.8); cue(tDl, 'swell', 0.6); cue(tDoc, 'marker', 0.6); cue(tDt, 'marker', 0.6); cue(tTr, 'pin', 0.6);
  cue(tCl - 0.4, 'whoosh', 0.7); cue(tLk + 0.05, 'logo', 1);
  MUS.push({ name: 'alone', t0: t0 - 0.6, t1: tDl }, { name: 'lift', t0: tDl, t1: TM.total });
}
const END = { t: 1e9, t1: 1e9 };
export const MUS = [];

// ── сборка ─────────────────────────────────────────────────
export function init(timing, scale = 1) {
  TM = timing; SCALE = scale;
  TM.scenes.forEach((s) => (SC[s.id] = s));
  build();
  const HOOK = sceneHook(); sceneDomer(); sceneMarket(); scenePope(); sceneVance(HOOK); sceneLife(); sceneLosses(); sceneRules(); sceneFinale();
  prep(); buildCaptions();
  CUES.sort((a, b) => a.t - b.t);
  return { total: TM.total, cues: CUES, mus: MUS, scenes: TM.scenes.map((s) => ({ id: s.id, start: s.start, end: s.end })) };
}

// ручная камера: мягкий дрейф, без рывков
const hand = (t, f, a) => a * (Math.sin(t * f) * 0.6 + Math.sin(t * f * 2.31 + 1.3) * 0.3 + Math.sin(t * f * 4.7 + 0.4) * 0.1);
export function renderAt(t, out, glCanvas, frame) {
  UPD.forEach((f) => f(t));
  const s = camAt(t);
  const tg = V(s.tg[0] + hand(t, 0.37, 0.018), s.tg[1] + hand(t + 7, 0.31, 0.014), 0);
  Wd.lookFrom(tg, s.off, s.fov, hand(t + 3, 0.23, 0.0025));
  Wd.key.position.set(s.key[0] - 4.5, s.key[1] + 6.5, 12); Wd.key.target.position.set(s.key[0], s.key[1], 0); Wd.key.target.updateMatrixWorld();
  Wd.key.angle = s.key[2]; Wd.key.intensity = s.key[3];
  Wd.hemi.intensity = s.amb;
  Wd.accent.intensity = 0;
  window.THREAD_MAT.emissiveIntensity = s.glow;
  Wd.updateShadows(cards);
  const fp = V(tg.x, tg.y, s.fz);
  Wd.render({ focus: Wd.depthOf(fp), aperture: s.ap * SCALE, maxBlur: s.mb * SCALE, tint: s.tint, vig: s.vig, ca: 0.8, bloom: s.bloom });
  out.setTransform(1, 0, 0, 1, 0, 0);
  out.drawImage(glCanvas, 0, 0, out.canvas.width, out.canvas.height);
  out.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  // финальная заставка
  const ke = clamp((t - END.t) / 0.9);
  band(out, 1.25 - 0.6 * ke);
  if (ke > 0) {
    const rg = out.createRadialGradient(W / 2, 420, 60, W / 2, 420, 700);
    rg.addColorStop(0, `rgba(6,7,9,${0.82 * ke})`); rg.addColorStop(0.6, `rgba(6,7,9,${0.5 * ke})`); rg.addColorStop(1, `rgba(6,7,9,${0.15 * ke})`);
    out.fillStyle = rg; out.fillRect(0, 0, W, H);
    logoIntro(out, Math.max(0, t - END.t - 0.2), W / 2, 318, 2.0);
    text(out, 'armadacommunity.com', W / 2, 652, { f: 'Golos Text', size: 34, w: 500, color: C.t2, align: 'center', alpha: clamp((t - END.t - 1.6) / 0.6) });
  }
  drawCaptions(out, t);
  lockup(out, W / 2, LOGO_Y, 1.3, 0.95 * (1 - ke));
  // затемнение в самом конце
  const kz = clamp((t - (END.t1 - 0.7)) / 0.7);
  if (kz > 0) { out.fillStyle = `rgba(0,0,0,${kz})`; out.fillRect(0, 0, W, H); }
  grain(out, frame, 0.06);
}

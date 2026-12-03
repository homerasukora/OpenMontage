// Полный ролик: всё — функция времени t (детерминированный кадр).
// Камера ездит по одной доске улик («Досье»); над доской поднимается слой анализа («Сигнал»).
// Правило минимализма: в кадре одна мысль. Свет — только на одном листе, остальная доска уходит в темноту и расфокус.
// Крупный текст в кадре не дублирует субтитры: когда фраза написана на экране, субтитры прячутся.
import * as Wd from './world.js';
import { THREE } from './world.js';
import { C, W, H, rng, lerp, clamp, seg, E, siteEase, text, captions, lockup, band, grain, logoIntro, LOGO_Y } from './brand.js';
import * as T from './tex.js';
import { build, cards, threads, stamps, setCard } from './board.js';
import { threadLog } from './board.js';
import * as SG from './stage.js';
import * as SA from './scenes_a.js';
import * as SB from './scenes_b.js';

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
  const id = 'market', s = SC[id], g = grp(); g.name = 'market';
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
  const kk = 0.5 / 160, wl = (L2c.tw + L2p.tw) * kk, yb = 3.6, cx2 = -10.05;
  const p2c = Wd.labelMesh(L2c, { h: 0.5, anchor: [0, 0], parent: g, tint: 1.15 }); p2c.position.set(cx2 - wl / 2, yb, z);
  const p2p = Wd.labelMesh(L2p, { h: 0.5, anchor: [0, 0], parent: g, tint: 1.15 }); p2p.position.set(cx2 - wl / 2 + L2c.tw * kk, yb, z);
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
    alpha(coin, la * (1 - ramp(t, tSt - 0.25, 0.4)));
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
  const id = 'pope', s = SC[id], g = grp(); g.name = 'pope';
  const CD = cc('cardinals'), HOT = CD.at(602, 344, 0.06);
  const F = grp(g); const fc = V(-8.3, -5.05, 2.0);
  const grid = Wd.glassGrid({ z: 1.0, step: 0.75, a: 0.06, parent: F });
  const N = 251, hotI = 168, field = [];
  for (let i = 0; i < N; i++) { const r = 0.075 * Math.sqrt(i + 0.6), a = i * 2.39996; const p = V(fc.x + Math.cos(a) * r * 1.25, fc.y + Math.sin(a) * r, fc.z); field.push(p); }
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
    const kf = ramp(t, t0 + 0.6, 0.9) * (1 - ramp(t, tDm, 0.8));
    alpha(F, la * Math.max(kf, 0.0001)); alpha(grid, la * kf);
    fd.forEach((d, i) => { if (!d) return; const appear = ramp(t, t0 + 0.6 + (i / N) * 0.9, 0.3); alpha(d, la * kf * appear * (1 - 0.7 * ramp(t, tNo, 0.9))); });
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
  key(t0 - 0.8, 2.4, { tg: [-8.3, -5.1], off: [0.7, -1.8, 11.4], fz: 2.0, ap: 380, mb: 15, tint: 0.94, key: [-8.3, -4.3, 0.45, 3.0], amb: 0.08, glow: 0.25, bloom: [0.5, 0.45, 1.15] }, { arc: 4, drift: [0, 0, -0.05] });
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
  const id = 'vance', s = SC[id], g = grp(); g.name = 'vance';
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
  const eg = grp(g), ex0 = 5.9, ex1 = 10.6, ey = 0.5, ez = 2.2;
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
  HOOK.cb = (t) => win(t, tBet - 0.2, tBo, 0.5, 0.5);
  HOOK.cbProg = (t) => ramp(t, tBet, wt(id, 'пятидесяти', 1, true) - tBet, E.inOut);
  // камера
  key(t0 - 0.7, 2.6, { tg: [8.85, 0.0], off: [-1.0, -2.2, 9.2], fz: 0.05, ap: 320, mb: 13, tint: 0.03, key: [9.05, 0.62, 0.36, 4.8], amb: 0.12, glow: 0.45, bloom: [0.6, 0.5, 1.22] }, { arc: 5, drift: [0, 0, -0.05] });
  key(t5 - 0.2, 2.0, { ...onCard('pct', 6.6, { dx: 1.0, ox: 0.4, ka: 0.24 }), tint: 0.03, amb: 0.08 }, { drift: [0.02, 0, -0.05] });
  key(tRem + 0.1, 1.0, { ...onCard('pct', 6.6, { dx: 1.5, ox: 0.4, ka: 0.24 }), tint: 0.3, fz: 1.0, amb: 0.08 }, { drift: [0.02, 0, -0.05] });
  key(tDm - 0.3, 1.8, { tg: [8.55, -5.55], off: [0.3, -2.0, 9.6], fz: 0.05, tint: 0.04, key: [8.5, -5.1, 0.36, 4.6], amb: 0.1 }, { drift: [0, 0, -0.06] });
  key(tF1 - 0.35, 1.0, { tg: [8.5, -4.9], off: [0.35, -1.2, 10.6], fz: 2.2, ap: 420, mb: 16, tint: 0.95, key: [8.5, -5.1, 0.45, 3.0], amb: 0.06, bloom: [0.6, 0.5, 1.15] }, { drift: [0, 0, -0.06] });
  key(tBet - 0.45, 1.6, { tg: [7.75, 0.2], off: [-3.1, -2.4, 10.2], fz: 2.4, ap: 950, mb: 18, tint: 0.92, key: [9.1, 0.4, 0.34, 4.6], amb: 0.12, glow: 0.4, bloom: [0.65, 0.5, 1.2] }, { arc: 2.5, drift: [0, 0, -0.06] });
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
  const id = 'life', s = SC[id], g = grp(); g.name = 'life';
  const t0 = s.start, tNo = wt(id, 'нет'), tWk = wt(id, 'работа'), tWk1 = wt(id, 'работа', 1, true), tMo = wt(id, 'утро'), tSp = wt(id, 'проводил'), tWe = wt(id, 'неделю', 1, true),
    tMk = wt(id, 'следил');
  // «лёгкие деньги?» → «работа»
  const bg = grp(g), bc = V(7.75, 0.2, 2.4);
  const eM = bigWord([['ЛЁГКИЕ ДЕНЬГИ?', C.t3]], 0.62, bc.clone().add(V(0, 0.35, 0)), { parent: bg });
  const Le = T.label([['ЛЁГКИЕ ДЕНЬГИ?', C.t3]]), ew = (Le.tw * 0.62) / 160;
  const eS = bar(1, 0.05, C.t2, 1, bg); eS.position.set(bc.x, bc.y + 0.35 + 0.62 * 0.36, bc.z + 0.01);
  const wk = bigWord([['РАБОТА', C.t1]], 1.05, bc.clone().add(V(0, -0.95, 0)), { parent: bg, tint: 1.2 });
  remember(g);
  UPD.push((t) => {
    alpha(g, win(t, t0 - 0.6, s.end + 1.0, 0.4, 0.8)); if (!g.visible) return;
    const kb = ramp(t, t0 + 0.05, 0.4) * (1 - ramp(t, tMo - 0.35, 0.5));
    alpha(bg, Math.max(kb, 0.0001)); alpha(eM, kb * (1 - 0.4 * ramp(t, tNo, 0.3)));
    const ks = ramp(t, tNo, 0.3, E.out); eS.scale.x = Math.max(0.001, ew * ks); eS.position.x = bc.x - ew / 2 + (ew * ks) / 2; alpha(eS, kb * (ks > 0.01 ? 1 : 0));
    const kw = ramp(t, tWk - 0.05, 0.4, E.out); alpha(wk, kb * kw); wk.scale.setScalar(1 + 0.08 * (1 - kw));
  });
  HIDE.push([t0 - 0.4, tWk1 + 0.35]);
  key(t0 - 0.6, 1.2, { tg: [7.75, 0.55], off: [0, -1.0, 9.4], fz: 2.4, ap: 400, mb: 16, tint: 0.92, key: [9.1, 0.4, 0.34, 1.5], amb: 0.06, glow: 0.2 }, { drift: [0, 0, -0.08] });
  cue(t0 - 0.3, 'card', 0.6); cue(tNo, 'strike', 0.8); cue(tWk, 'hit', 0.9);
  SB.lifeStage(X);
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
    const hk = SC.hook, kp = Math.max(win(t, wt('hook', 'через') + 0.4, wt('hook', 'почему') + 0.6, 0.8, 0.8), win(t, tCl - 0.2, TM.total + 1, 1.0, 0.5));
    gA.visible = kp > 0.01; mat.opacity = kp;
    if (gA.visible) pulses.forEach((p) => { let u = (p.ph + t * p.sp * p.dir) % 1; if (u < 0) u += 1; p.m.position.copy(p.curve.getPointAt(u)); });
  });
  SB.finaleStage(X);
  key(tCl - 0.4, 3.2, { tg: [-1.5, -0.9], off: [0, -3.2, 31], fz: 0.05, ap: 160, mb: 5, tint: 0.16, key: [0, 0, 0.8, 3.4], amb: 0.45, glow: 1.5, bloom: [0.55, 0.45, 1.05] }, { drift: [0.05, 0, 0.12] });
  key(tLk - 0.3, 2.5, { tg: [0, -0.9], off: [0, -3.2, 34], fz: 9, ap: 640, mb: 13, tint: 0.62, key: [0, 0, 0.8, 3.0], amb: 0.3, glow: 1.3, bloom: [0.5, 0.45, 1.0] }, { drift: [0, 0, 0.1] });
  END.t = tLk; END.t1 = TM.total;
  cue(tDl, 'swell', 0.6); cue(tCl - 0.4, 'whoosh', 0.7); cue(tLk + 0.05, 'logo', 1);
  MUS.push({ name: 'alone', t0: t0 - 0.6, t1: tDl }, { name: 'lift', t0: tDl, t1: TM.total });
}
const END = { t: 1e9, t1: 1e9 };
export const MUS = [];

// ── сборка ─────────────────────────────────────────────────
// камера для экрана «Сигнала»: доска позади — в темноте и расфокусе
const stageCam = (x, y, o = {}) => ({ tg: [x, y], off: [o.ox ?? 0.35, o.oy ?? -1.6, o.d ?? 10], fz: 2.6, ap: 560, mb: 18, tint: o.tint ?? 0.9, key: [x, y, 0.45, o.kI ?? 1.4], amb: 0.06, glow: 0.22, bloom: [0.6, 0.5, 1.15] });
let X;
export function init(timing, scale = 1) {
  TM = timing; SCALE = scale;
  TM.scenes.forEach((s) => (SC[s.id] = s));
  build(); SG.initStage();
  X = { wt, ramp, win, alpha, remember, UPD, key, cue, SC, stageCam, setCard, stamps, MUS };
  const HOOK = SA.sceneHook(X); SA.sceneDomer(X); sceneMarket(); scenePope(); sceneVance(HOOK); sceneLife(); SB.sceneLosses(X); SB.sceneRules(X); sceneFinale();
  prep(); buildCaptions();
  CUES.sort((a, b) => a.t - b.t);
  return { total: TM.total, cues: CUES, mus: MUS, scenes: TM.scenes.map((s) => ({ id: s.id, start: s.start, end: s.end })) };
}

// ручная камера: мягкий дрейф, без рывков
const hand = (t, f, a) => a * (Math.sin(t * f) * 0.6 + Math.sin(t * f * 2.31 + 1.3) * 0.3 + Math.sin(t * f * 4.7 + 0.4) * 0.1);
function pose(t) {
  UPD.forEach((f) => f(t));
  const s = camAt(t);
  const tg = V(s.tg[0] + hand(t, 0.37, 0.018), s.tg[1] + hand(t + 7, 0.31, 0.014), 0);
  Wd.lookFrom(tg, s.off, s.fov, hand(t + 3, 0.23, 0.0025));
  SG.placeStage([hand(t + 11, 0.19, 0.05), hand(t + 5, 0.16, 0.035)]);
  return { s, tg };
}
export function renderAt(t, out, glCanvas, frame) {
  const { s, tg } = pose(t);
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

// ── проверка: нити без трассы и графика «Сигнала» в зоне субтитров ─────────
// Смотрим каждый видимый меш слоя B (кроме ореолов, сеток, дыма) и его нижний край в пикселях кадра.
const SAFE_PX = 790;
function effAlpha(o) {
  const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
  return Math.max(0, ...ms.map((m) => (m.uniforms && m.uniforms.alpha ? m.uniforms.alpha.value : m.opacity ?? 1)));
}
export function audit(step = 0.2) {
  const out = threadLog.map((x) => 'нить: ' + x), hits = {};
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (let t = 0; t < TM.total; t += step) {
    if (t > END.t || HIDE.some(([a, b]) => t >= a && t < b) || !PHR.some((x) => t >= x.show0 && t < x.show1)) continue;
    pose(t); Wd.camera.updateMatrixWorld(); Wd.B.updateMatrixWorld(true);
    Wd.B.traverseVisible((o) => {
      if (!(o.isMesh || o.isPoints) || effAlpha(o) < 0.12) return;
      for (let p = o; p; p = p.parent) if (p.userData.noSafe || (p.material && p.material.blending === THREE.CustomBlending && p.material.blendDst === THREE.OneFactor)) return;
      if (o.material && o.material.uniforms && o.material.uniforms.step) return;          // сетка
      if (o.material && o.material.uniforms && o.material.uniforms.time) return;          // дым
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox; let bot = -1e9, top = 1e9, l = 1e9, r = -1e9, front = true;
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).project(Wd.camera);
        if (v.z > 1) front = false;
        const py = (1 - v.y) / 2 * 1080, px = (v.x + 1) / 2 * 1920; bot = Math.max(bot, py); top = Math.min(top, py); l = Math.min(l, px); r = Math.max(r, px);
      }
      if (!front || top > 1080 || r < 0 || l > 1920 || bot <= SAFE_PX) return;
      let nm = (o.name || o.type) + ':' + o.geometry.type + (o.material && o.material.map ? ':map' : ''); for (let p = o.parent; p && p !== Wd.B; p = p.parent) if (p.name) { nm = p.name + '/' + nm; break; }
      const k = nm; (hits[k] = hits[k] || []).push([+t.toFixed(2), Math.round(bot), Math.round(top)]);
    });
  }
  for (const [k, arr] of Object.entries(hits)) out.push(`зона субтитров: ${k} · t ${arr[0][0]}–${arr[arr.length - 1][0]} · низ до ${Math.max(...arr.map((a) => a[1]))} px (верх ${Math.min(...arr.map((a) => a[2]))})`);
  return out;
}

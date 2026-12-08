// Ролик 2 · «Polymarket vs Kalshi: сравнение площадок и Pulse Market».
// Каждый кадр — чистая функция времени t. Сеты (свой THREE.Scene и камера) склеиваются наплывом в паузах озвучки.
// Оранжевый режим — хук, вопросы и финал; тёмный — станции площадок, стакан, шаги терминала, риски.
import { THREE, C, W, H, clamp, engine, ready, subs, grain, watermark, loadTiming, TM, SC, norm, lerp, seg, wt } from './fx.js';
import * as HOOK from './set_hook.js';
import * as WHO from './set_who.js';
import * as COMMON from './set_common.js';
import * as STEPS from './set_steps.js';
import * as CAVE from './set_caveats.js';
import * as FIT from './set_fit.js';
import * as CHOOSE from './set_choose.js';
import * as RISK from './set_risk.js';

export const CUES = [];
export const cue = (t, name, gain = 1) => CUES.push({ t: +(+t).toFixed(3), name, gain });
export const MUS = [];                          // маркеры аранжировки музыки
export const mus = (t, name) => MUS.push({ t: +(+t).toFixed(3), name });
export const HIDE = [];                         // интервалы без субтитров (тот же текст крупно в кадре)

// ── субтитры: письменная форма; выравниваются по словам озвучки (LCS) ──
const CAP = {
  hook: 'Polymarket или Kalshi? И при чём тут Pulse Market? Сравним три варианта для торговли на рынке предсказаний: чем они отличаются и кому что подходит. А в конце — четыре вопроса, которые помогут выбрать.',
  who: 'Сначала кто есть кто. Kalshi — американская биржа под надзором регулятора CFTC, расчёты в долларах. Polymarket — международная площадка на блокчейне, расчёты в USDC. Pulse Market — не отдельная биржа, а терминал Polymarket: рынки и ликвидность те же, интерфейс другой. Поэтому честнее сравнивать не «кто лучше», а что удобнее для вашей задачи.',
  common: 'Что общего. Везде есть события с исходами «да» и «нет», цена доли — оценка вероятности, а позицию можно продать до завершения события. И везде есть комиссии. У Kalshi и Polymarket они зависят от типа заявки и рынка: заявка, которая добавляет ликвидность, обычно обходится дешевле той, что её забирает. Размеры меняются, поэтому актуальные условия смотрите на сайтах.',
  login: 'Теперь о том, где удобнее терминал. Первое — вход. В Pulse Market достаточно почты или аккаунта Google. Пароля нет, кошелёк создаётся автоматически, а приватный ключ можно экспортировать.',
  deposit: 'Второе — пополнение. Принимаются USDC и USDT из шести сетей, средства приходят на торговый счёт в сети Polygon. Минимум — $15.',
  screener: 'Третье — скринер. Все рынки в одной таблице и пять готовых наборов, например «Без фаворита» или «Скоро закрытие».',
  analytics: 'Четвёртое — аналитика: портфель, результаты по дням, процент удачных сделок, время в сделке, лучшая и худшая сделка.',
  tpsl: 'И пятое — тейк-профит и стоп-лосс: уровень цены, при котором позиция продаётся автоматически. Функция в бета-версии, продажа идёт по рынку, поэтому итоговая цена может отличаться от заданной. А выплаты по завершённым рынкам можно получать автоматически.',
  caveats: 'Что важно помнить. Pulse Market зависит от Polymarket: набор рынков и ликвидность те же, а с каждой сделки удерживается комиссия. Перед сделкой на любой площадке стоит смотреть ликвидность и спред: на рынке с тонким стаканом цена исполнения может заметно отличаться от ожидаемой. В Pulse Market эти данные есть на странице события. А если нужна регулируемая американская биржа с расчётами в долларах, это Kalshi.',
  fit: 'Кому что подходит. Kalshi — тем, кому важны регулируемая биржа и привычные доллары. Polymarket — тем, кому нужен первоисточник рынков и расчёты в USDC. Pulse Market — тем, кто хочет те же рынки через терминал: вход по почте, скринер, аналитика и русский интерфейс.',
  choose: 'Как выбрать — четыре вопроса. Первый: как вы будете пополнять счёт, в долларах или в стейблкоинах. Второй: нужна ли вам регулируемая биржа. Третий: нужны ли скринер и аналитика под рукой. И четвёртый: важны ли вам простой вход по почте и интерфейс на русском. А что для вас важнее при выборе площадки? Напишите в комментариях.',
  risk: 'Сравнение носит информационный характер, условия площадок меняются. Торговля связана с риском потери вложенного и не является инвестиционной рекомендацией.',
};
// латиница в субтитрах ↔ как это произнесено (норма без дефисов); совпадение по началу слова (падежи)
const SYN0 = { polymarket: 'полимаркет', kalshi: 'калши', pulse: 'пульс', market: 'маркет', cftc: 'сиэфтиси', usdc: 'юэсдиси', usdt: 'юэсдити', google: 'гугл', polygon: 'полигон' };
const SYN = new Proxy({}, { get: () => SYN0 });
const EQ = (x, y) => !!x && (x === y || (x.length >= 5 && y.startsWith(x)));
const NB = (s) => s.replace(/(\d) (центов|долей)/g, '$1 $2');
export let PHR = [];
function buildCaptions() {
  PHR = [];
  for (const sc of TM.scenes) {
    const raw = NB(CAP[sc.id]).split(' ');
    const tok = []; raw.forEach((w) => (/^[—–]$/.test(w) && tok.length ? (tok[tok.length - 1] += ' ' + w) : tok.push(w)));
    const sp = sc.words.filter(([w]) => norm(w));
    const syn = SYN[sc.id] || {};
    const a = tok.map((w) => { const n = norm(w.split(/[  ]/)[0]); return syn[n] || n; }), b = sp.map(([w]) => norm(w));
    const L = Array.from({ length: a.length + 1 }, () => new Int16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = EQ(a[i], b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const match = []; let i = 0, j = 0;
    while (i < a.length && j < b.length) { if (EQ(a[i], b[j])) { match.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    const times = new Array(tok.length);
    match.forEach(([ci, sj]) => (times[ci] = [sp[sj][1], sp[sj][2]]));
    let k = 0;
    while (k < tok.length) {
      if (times[k]) { k++; continue; }
      let e = k; while (e < tok.length && !times[e]) e++;
      const t0 = k ? times[k - 1][1] : sc.start, t1 = e < tok.length ? times[e][0] : sc.end;
      for (let q = k; q < e; q++) times[q] = [lerp(t0, t1, (q - k) / (e - k)), lerp(t0, t1, (q - k + 1) / (e - k))];
      k = e;
    }
    let cur = [];
    const flush = () => { if (cur.length) PHR.push({ words: cur.map((q) => tok[q]), t: cur.map((q) => times[q][0]), t0: times[cur[0]][0], t1: times[cur[cur.length - 1]][1], scene: sc.id }); cur = []; };
    tok.forEach((w, q) => {
      const len = cur.reduce((s, x) => s + tok[x].length + 1, 0) + w.length;
      if (cur.length && (cur.length >= 6 || len > 40)) flush();
      cur.push(q);
      const strong = /[.?!…:»]$/.test(w) && !/^«/.test(w) || /[.?!]»$/.test(w), soft = /[,]$|—$/.test(w);
      if (strong || (soft && cur.length >= 3)) flush();
    });
    flush();
  }
  PHR.forEach((p, i) => { const n = PHR[i + 1]; p.show0 = p.t0 - 0.12; p.show1 = n && n.t0 - p.t1 < 1.2 ? n.t0 - 0.12 : p.t1 + 0.45; });
}

// ── сеты и склейки ──
let E, out, SETS = {}, CUTS = [], SCALE = 1;
const DISS = 0.45;
function segAt(t) { let i = 0; while (i + 1 < CUTS.length && t >= CUTS[i + 1].t) i++; return i; }

export async function boot(scale = 1) {
  SCALE = scale;
  await ready(); await loadTiming();
  const gl = document.getElementById('gl'); out = document.getElementById('out');
  E = engine(gl, { scale });
  out.width = E.SW; out.height = E.SH;
  const ctx = { E, cue, mus, HIDE, SC, wt };
  SETS = { hook: await HOOK.build(ctx), who: await WHO.build(ctx), common: await COMMON.build(ctx), steps: await STEPS.build(ctx),
    caveats: await CAVE.build(ctx), fit: await FIT.build(ctx), choose: await CHOOSE.build(ctx), risk: await RISK.build(ctx), final: await RISK.buildFinal(ctx) };
  const mid = (a, b) => (SC[a].end + SC[b].start) / 2;
  CUTS = [
    { t: 0, set: 'hook' },
    { t: mid('hook', 'who'), set: 'who' },
    { t: mid('who', 'common'), set: 'common' },
    { t: mid('common', 'login'), set: 'steps' },
    { t: mid('tpsl', 'caveats'), set: 'caveats' },
    { t: wt('caveats', 'если') - 0.35, set: 'who' },   // «…это Kalshi» — возврат к столу-досье
    { t: mid('caveats', 'fit'), set: 'fit' },
    { t: mid('fit', 'choose'), set: 'choose' },
    { t: mid('choose', 'risk'), set: 'risk' },
    { t: SC.risk.end + 0.4, set: 'final' },
  ];
  CUTS.slice(1).forEach((c) => cue(c.t - 0.2, 'whoosh', 0.7));
  buildCaptions();
  window.renderAt = renderAt;
  window.frameJPEG = (q = 0.92) => out.toDataURL('image/jpeg', q);
  window.INFO = { total: TM.total, cues: CUES.sort((a, b) => a.t - b.t), mus: MUS.sort((a, b) => a.t - b.t),
    phrases: PHR.map((p) => ({ t0: +p.t0.toFixed(3), t1: +(p.t1 + 0.25).toFixed(3), text: p.words.join(' ').replace(/ /g, ' ') })) };
}

// «живая» камера: поверх ключей сета — медленный дрейф и лёгкая ручная дрожь (детерминированные синусы)
function handheld(cam, t, k = 1) {
  const n = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.13 + p * 1.7) * 0.4;
  cam.position.x += k * (0.05 * n(0.31, 1.0) + 0.012 * n(1.7, 4.0));
  cam.position.y += k * (0.04 * n(0.27, 2.0) + 0.010 * n(1.9, 5.0));
  cam.rotateZ(k * 0.0022 * n(0.23, 3.0));
  cam.updateMatrixWorld();
}
function drawSet(name, t, c2d, a = 1) {
  const S = SETS[name];
  const post = S.frame(t);
  if (S.scene.userData.tick) S.scene.userData.tick.forEach((f) => f(t));
  if (name !== 'final' && name !== 'risk') handheld(S.camera, t, name === 'choose' || name === 'hook' ? 0.6 : 1);
  E.render(post, S.scene, S.camera);
  c2d.save(); c2d.globalAlpha = a; c2d.drawImage(E.renderer.domElement, 0, 0, W, H); c2d.restore();
  return S;
}
function drawCaptions(c2d, t, dark, style) {
  if (HIDE.some(([a, b]) => t >= a && t < b)) return;
  const p = PHR.find((x) => t >= x.show0 && t < x.show1);
  if (!p) return;
  let act = -1; p.t.forEach((x, i) => { if (t >= x - 0.04) act = i; });
  const a = Math.min(1, (t - p.show0) / 0.1, (p.show1 - t) / 0.1);
  c2d.save(); c2d.globalAlpha = clamp(a);
  if (style) subs(c2d, p.words, act, style);
  else if (dark) subs(c2d, p.words, act, { col: C.ink, acc: '#FFFFFF', shade: false });
  else subs(c2d, p.words, act);
  c2d.restore();
}

export function renderAt(t) {
  const c2d = out.getContext('2d');
  c2d.setTransform(E.SW / W, 0, 0, E.SH / H, 0, 0);
  const i = segAt(t), cur = CUTS[i], nxt = CUTS[i + 1], prv = CUTS[i - 1];
  // наплыв: последние DISS/2 до склейки и DISS/2 после
  let A = cur.set, B = null, u = 0;
  if (prv && t < cur.t + DISS / 2) { A = prv.set; B = cur.set; u = (t - (cur.t - DISS / 2)) / DISS; }
  else if (nxt && t >= nxt.t - DISS / 2) { B = nxt.set; u = (t - (nxt.t - DISS / 2)) / DISS; }
  u = clamp(u); u = u * u * (3 - 2 * u);
  const SA = drawSet(A, t, c2d, 1);
  let top = SA;
  if (B && u > 0.001) { top = drawSet(B, t, c2d, u); }
  // 2D-слой: оверлеи сетов (каждый со своей прозрачностью), водяной знак, субтитры, зерно
  const oa = B ? 1 - u : 1;
  if (SA.overlay) { c2d.save(); c2d.globalAlpha = oa; SA.overlay(c2d, t); c2d.restore(); }
  if (B && top.overlay) { c2d.save(); c2d.globalAlpha = u; top.overlay(c2d, t); c2d.restore(); }
  const now = B ? (u > 0.5 ? B : A) : A, ink = SETS[now].ink;
  const orangeNow = typeof ink === 'function' ? ink(t) : !!ink;
  if (now !== 'final') watermark(c2d, { dark: SETS[now].wm ?? orangeNow });
  drawCaptions(c2d, t, orangeNow, !orangeNow && SETS[now].subStyle ? SETS[now].subStyle : null);
  grain(c2d, 0.055);
  // затемнение в начале и в конце
  const fin = clamp(t / 0.15), fout = clamp((TM.total - t) / 0.8);
  if (fin < 1 || fout < 1) { c2d.fillStyle = `rgba(0,0,0,${1 - Math.min(fin, fout)})`; c2d.fillRect(0, 0, W, H); }
}

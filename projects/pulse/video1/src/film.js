// Ролик 1 · «Рынок предсказаний: что это и как работает Polymarket».
// Каждый кадр — чистая функция времени t. Сцены-«сеты» (свой THREE.Scene и камера) склеиваются наплывом в паузах озвучки.
// Оранжевый режим — заголовки (хук, финал), тёмный — данные (2.5D-интерфейс, стол с монетами, график).
import { THREE, C, W, H, clamp, engine, ready, subs, grain, watermark, section, loadTiming, TM, SC, norm, lerp, seg, wt } from './fx.js';
import * as ORANGE from './set_orange.js';
import * as HOOK from './set_hook.js';
import * as EVENT from './set_event.js';
import * as SHARES from './set_shares.js';
import * as PRICE from './set_price.js';
import * as DARK from './set_dark.js';

export const CUES = [];
export const cue = (t, name, gain = 1) => CUES.push({ t: +(+t).toFixed(3), name, gain });
export const MUS = [];                          // маркеры аранжировки музыки
export const mus = (t, name) => MUS.push({ t: +(+t).toFixed(3), name });
export const HIDE = [];                         // интервалы без субтитров (тот же текст крупно в кадре)

// ── субтитры: письменная форма; выравниваются по словам озвучки (LCS) ──
const CAP = {
  hook: 'Цена — это вероятность? На рынке предсказаний — почти. Что такое рынок предсказаний, по-английски — prediction market? Это место, где о будущем судят не по словам, а по цене. Через минуту вы сами сможете прочитать такую цену.',
  event: 'В основе лежит событие: вопрос о будущем с несколькими исходами, чаще всего «да» или «нет». Например: «Будет ли в Москве снежный покров 1 января?» Каждый исход — отдельный рынок. И запомните этот снег: он ещё вернётся.',
  shares: 'Исход делится на доли. Цена доли — от нуля до доллара, её называют в центах, и она отражает оценку вероятности. Доля «Да» стоит 25 центов: рынок видит четверть шансов. Вот так и читается цена. На $10 покупается 40 долей. Если событие сбылось, каждая доля стоит доллар, на счёте — $40. Если нет, доли обнуляются.',
  price: 'Пока событие не завершено, цена меняется: появляются новости, участники совершают сделки. Помните снег? Допустим, синоптики обещают оттепель. Как думаете, что станет с ценой «Да»? Скорее всего, она снизится. Долю можно продать заранее и зафиксировать результат, в плюс или в минус.',
  venues: 'Самые известные площадки рынков предсказаний — Polymarket и Kalshi.',
  risk: 'Важно: это торговля с риском. Цена может пойти против вас, и вложенное можно потерять. Это не инвестиционная рекомендация.',
  terminal: 'Торговать такими событиями можно на самой площадке или через терминалы. Например, Pulse Market — это интерфейс для торговли на ликвидности Polymarket. А какое событие разобрать следующим? Напишите в комментариях.',
};
const SYN = { venues: { polymarket: 'полимаркет', kalshi: 'калши' }, terminal: { pulse: 'пульс', market: 'маркет', polymarket: 'полимаркет' } };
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
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] && a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const match = []; let i = 0, j = 0;
    while (i < a.length && j < b.length) { if (a[i] && a[i] === b[j]) { match.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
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
  SETS = { hookA: await HOOK.buildA(ctx), hookB: await HOOK.buildB(ctx), orange: await ORANGE.build(ctx), event: await EVENT.build(ctx), shares: await SHARES.build(ctx), price: await PRICE.build(ctx), dark: await DARK.build(ctx) };
  const mid = (a, b) => (SC[a].end + SC[b].start) / 2;
  CUTS = [
    { t: 0, set: 'hookA' },
    { t: wt('hook', 'Что') - 0.25, set: 'hookB' },
    { t: mid('hook', 'event'), set: 'event' },
    { t: mid('event', 'shares'), set: 'shares' },
    { t: mid('shares', 'price'), set: 'price' },
    { t: mid('price', 'venues'), set: 'dark' },
    { t: wt('terminal', 'А') - 0.3, set: 'orange' },
  ];
  CUTS.slice(1).forEach((c) => cue(c.t - 0.2, 'whoosh', 0.7));
  buildCaptions();
  window.renderAt = renderAt;
  window.frameJPEG = (q = 0.92) => out.toDataURL('image/jpeg', q);
  window.INFO = { total: TM.total, cues: CUES.sort((a, b) => a.t - b.t), mus: MUS.sort((a, b) => a.t - b.t),
    phrases: PHR.map((p) => ({ t0: +p.t0.toFixed(3), t1: +(p.t1 + 0.25).toFixed(3), text: p.words.join(' ').replace(/ /g, ' ') })) };
}

function drawSet(name, t, c2d, a = 1) {
  const S = SETS[name];
  const post = S.frame(t);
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
  if (!(now === 'orange' && t > 40)) watermark(c2d, { dark: SETS[now].wm ?? orangeNow });
  drawCaptions(c2d, t, orangeNow, !orangeNow && SETS[now].subStyle ? SETS[now].subStyle : null);
  grain(c2d, 0.055);
  // затемнение в начале и в конце
  const fin = clamp(t / 0.15), fout = clamp((TM.total - t) / 0.8);
  if (fin < 1 || fout < 1) { c2d.fillStyle = `rgba(0,0,0,${1 - Math.min(fin, fout)})`; c2d.fillRect(0, 0, W, H); }
}

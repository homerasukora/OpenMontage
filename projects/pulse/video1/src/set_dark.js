// Сцены 5–7 (тёмный режим, 2.5D): площадки (только текст), блок рисков (крупно, ≥ 5 с), терминалы и стилизованный
// интерфейс Pulse Market по реальным названиям с сайта (Markets · Trade · Screener · Analytics), подпись «Иллюстрация».
import { THREE, C, F, W, H, cv, txt, rr, ECG, logoImg, section, illus, chipCv, plaqueCv, glassCv, card, refresh, alpha, mirror, seg, ramp, win, lerp, E as EZ } from './fx.js';
import { panelBase, glossFloor, glowPlane, siteLines } from '../styles/src/ui.js';
import { person } from './figures.js';

const PX = 190;
function terminalBase() {
  const w = 1760, h = 940;
  const [c, g] = panelBase(w, h, null);
  // шапка: знак (оригинальный PNG) + «Pulse Market», вкладки как на сайте
  const L = logoImg(), lh = 58, lw = lh * L.width / L.height; g.drawImage(L, 48, 40, lw, lh);
  const w1 = txt(g, 'Pulse', 48 + lw + 18, 86, { w: 700, size: 44, col: C.t1, track: -0.02 }); txt(g, 'Market', 48 + lw + 18 + w1 + 12, 86, { w: 700, size: 44, col: C.or, track: -0.02 });
  const tabs = ['Markets', 'Trade', 'Screener', 'Analytics']; let x = 720;
  tabs.forEach((s, i) => { const ww = txt(g, s, x, 82, { w: 500, size: 34, fam: F.text, col: i ? C.t2 : C.t1 }); if (!i) { g.fillStyle = C.or; g.fillRect(x, 108, ww, 4); } x += ww + 64; });
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 130, w, 2);
  // поиск и категории
  g.fillStyle = '#1F2025'; rr(g, 48, 170, 720, 76, 38); g.fill(); txt(g, 'Поиск событий', 110, 220, { w: 400, size: 32, fam: F.text, col: C.t3 });
  g.strokeStyle = C.t3; g.lineWidth = 3; g.beginPath(); g.arc(80, 206, 12, 0, 7); g.stroke();
  return c;
}
function marketCv() {
  const w = 1000, h = 620, c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = '#1A1B20'; rr(g, 0, 0, w, h, 30); g.fill(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, 29); g.stroke();
  txt(g, 'Будет ли в Москве снежный', 44, 90, { w: 650, size: 48, col: C.t1, track: -0.02 });
  txt(g, 'покров 1 января?', 44, 148, { w: 650, size: 48, col: C.t1, track: -0.02 });
  // мини-график (та же линия, что в сцене 4)
  const x0 = 44, x1 = 956, yT = 200, yB = 420;
  g.setLineDash([3, 8]); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; for (let k = 0; k <= 2; k++) { const y = yT + (yB - yT) * k / 2; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } g.setLineDash([]);
  const P = [25, 25.5, 24.6, 31, 30, 27.6, 29, 28, 26.5, 25.5, 25.8, 14.6, 14, 14.2];
  g.beginPath(); P.forEach((p, i) => { const x = x0 + (x1 - x0) * i / (P.length - 1), y = yB - (yB - yT) * p / 40; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.strokeStyle = '#FF5A12'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke();
  const row = (y, label, v, hot) => { g.fillStyle = hot ? C.or : '#8E9099'; rr(g, 44, y - 40, 8, 52, 4); g.fill(); txt(g, label, 72, y, { w: 500, size: 40, fam: F.text, col: C.t1 }); txt(g, v, 956, y, { w: 700, size: 44, col: hot ? C.or : C.t2, align: 'right' }); };
  row(500, 'Да', '14¢', true); row(574, 'Нет', '86¢', false);
  return c;
}
function ticketCv() {
  const w = 600, h = 620, c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = '#1A1B20'; rr(g, 0, 0, w, h, 30); g.fill(); g.strokeStyle = 'rgba(255,110,40,.45)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, 29); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.05)'; rr(g, 36, 36, 528, 80, 20); g.fill();
  g.fillStyle = '#26272D'; rr(g, 42, 42, 258, 68, 16); g.fill();
  txt(g, 'Купить', 171, 89, { w: 700, size: 34, col: C.t1, align: 'center' }); txt(g, 'Продать', 432, 89, { w: 600, size: 34, col: C.t3, align: 'center' });
  txt(g, 'Исход', 40, 190, { w: 500, size: 30, fam: F.text, col: C.t2 }); txt(g, 'Да · 14¢', 560, 190, { w: 700, size: 36, col: C.or, align: 'right' });
  txt(g, 'Сумма', 40, 270, { w: 500, size: 30, fam: F.text, col: C.t2 });
  g.fillStyle = '#212227'; rr(g, 40, 296, 520, 92, 20); g.fill(); txt(g, '$10', 70, 360, { w: 700, size: 46, col: C.t1 });
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#FF4D00'); gr.addColorStop(1, '#FF6A1F'); g.fillStyle = gr; rr(g, 40, 480, 520, 100, 24); g.fill();
  txt(g, 'Купить', 300, 547, { w: 800, size: 44, col: C.ink, align: 'center' });
  return c;
}

export async function build({ E, cue, mus, HIDE, SC, wt }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08090B'); scene.environment = env;
  const camera = new THREE.PerspectiveCamera(22, W / 1080, 0.3, 200);
  glowPlane(scene, renderer, { x: 0, y: 0.6, z: -9, w: 32, h: 16, opacity: 0.75 });
  siteLines(scene, { z: -10.5 });
  const pts = [], yL = -1.1, zL = -4.2;
  pts.push(new THREE.Vector3(-24, yL, zL), new THREE.Vector3(-6 - 1.1, yL, zL));
  for (const [u, v] of ECG) pts.push(new THREE.Vector3(-6 + u * 1.1, yL - v * 1.2, zL));
  pts.push(new THREE.Vector3(24, yL, zL));
  const pc = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) pc.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const ecg = new THREE.Mesh(new THREE.TubeGeometry(pc, 900, 0.026, 8, false), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(2.4), toneMapped: false })); scene.add(ecg);

  // 5 · площадки — только текст
  const venues = new THREE.Group(); scene.add(venues);
  const vP = card(plaqueCv('Polymarket', { w: 1120, h: 300, size: 132 }), renderer, PX), vK = card(plaqueCv('Kalshi', { w: 1120, h: 300, size: 132 }), renderer, PX);
  venues.add(vP, vK);
  // 7 · «на площадке» / «через терминал» и интерфейс
  const ways = new THREE.Group(); scene.add(ways);
  const wA = card(plaqueCv('На самой площадке', { w: 1080, h: 250, size: 78, sub: 'СПОСОБ 1' }), renderer, PX);
  const wB = card(plaqueCv('Через терминал', { w: 1080, h: 250, size: 78, sub: 'СПОСОБ 2', hot: true }), renderer, PX);
  ways.add(wA, wB);
  const term = new THREE.Group(); scene.add(term);
  const tb = terminalBase(), tBase = card(tb, renderer, PX);
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(tb.width / PX - 0.3, tb.height / PX - 0.3, 0.12), new THREE.MeshPhysicalMaterial({ color: '#101115', roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.5 }));
  tBody.position.z = -0.08;
  const tMk = card(marketCv(), renderer, PX), tTk = card(ticketCv(), renderer, PX);
  const TW = tb.width / PX, TH = tb.height / PX;
  tMk.position.set(-TW / 2 + 0.25 + 1000 / PX / 2, TH / 2 - 1.45 - 620 / PX / 2, 0.35);
  tTk.position.set(TW / 2 - 0.25 - 600 / PX / 2 - 0.2, TH / 2 - 1.45 - 620 / PX / 2, 0.75);
  term.add(tBody, tBase, tMk, tTk);

  // 6 · фигурка с плакатом «!» справа от текста рисков
  const man = person(renderer); man.position.set(4.9, -3.3, -1.6); man.rotation.y = -0.18; scene.add(man);
  const manKey = new THREE.DirectionalLight('#ffffff', 2.0); manKey.position.set(9, 6, 9); manKey.target = man; scene.add(manKey);
  const manRim = new THREE.PointLight(C.or, 30, 9, 2); manRim.position.set(6.2, 1.5, -2.5); scene.add(manRim);
  glossFloor(scene, [], { y: -3.3, center: [0, -1], warm: [0, -3] });
  const sync = mirror(scene, [venues, ways, term, man], { y: -3.3, refl: 0.14 });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.8); top.position.set(-4, 10, 6); scene.add(top);
  const rim = new THREE.DirectionalLight(C.or, 5); rim.position.set(0, 3, -10); scene.add(rim);

  const tV0 = SC.venues.start, tPoly = wt('venues', 'Полимаркет'), tKal = wt('venues', 'Калши');
  const tR0 = SC.risk.start, tR1 = SC.risk.end, tRisk2 = wt('risk', 'Цена'), tRisk3 = wt('risk', 'вложенное'), tRisk4 = wt('risk', 'Это', 2);
  const tT0 = SC.terminal.start, tSelf = wt('terminal', 'самой'), tVia = wt('terminal', 'через'), tEx = wt('terminal', 'Например'), tFin = wt('terminal', 'А') - 0.3;
  const tRiskEnd = tT0 - 0.35;
  cue(tPoly, 'card', 0.8); cue(tKal, 'card', 0.8); cue(tR0 - 0.2, 'low', 0.9); cue(tSelf, 'card', 0.7); cue(tVia, 'card', 0.8); cue(tEx, 'whoosh', 0.7); cue(tEx + 0.4, 'swell', 0.6);
  mus(tR0 - 0.3, 'risk'); cue(wt('risk', 'риском') - 0.1, 'flip', 0.7); mus(tT0, 'beat');
  HIDE.push([tR0 - 0.3, tRiskEnd + 0.05], [tEx - 0.1, tFin]);

  function frame(t) {
    // площадки
    const va = 1 - ramp(t, tR0 - 0.6, 0.5);
    const inP = EZ.out(seg(t, tPoly - 0.25, tPoly + 0.35)), inK = EZ.out(seg(t, tKal - 0.25, tKal + 0.35));
    vP.position.set(-3.25, 0.75, -4 * (1 - inP)); vK.position.set(3.25, 0.75, -4 * (1 - inK));
    alpha(vP, inP * va); alpha(vK, inK * va); venues.visible = t < tR0 + 0.2;
    // способы торговли
    const wo = 1 - ramp(t, tEx - 0.2, 0.45);
    const inA = EZ.out(seg(t, tSelf - 0.25, tSelf + 0.35)), inB = EZ.out(seg(t, tVia - 0.25, tVia + 0.35));
    wA.position.set(-3.3, 0.8, -4 * (1 - inA)); wB.position.set(3.3, 0.8, -4 * (1 - inB));
    ways.position.set(0, (1 - wo) * 1.5, -(1 - wo) * 3);
    alpha(wA, inA * wo * (t > tT0 - 0.5 ? 1 : 0)); alpha(wB, inB * wo * (t > tT0 - 0.5 ? 1 : 0)); ways.visible = t > tT0 - 0.5 && t < tEx + 0.4;
    // интерфейс терминала: слои собираются из глубины
    const ta = EZ.out(seg(t, tEx - 0.05, tEx + 0.8));
    term.visible = t > tEx - 0.1;
    term.position.set(0, -0.45 - (1 - ta) * 0.8, -7 * (1 - ta)); alpha(term, ta);
    tMk.position.z = 0.35 + 0.25 * EZ.out(seg(t, tEx + 0.4, tEx + 1.1)); tTk.position.z = 0.75 + 0.35 * EZ.out(seg(t, tEx + 0.6, tEx + 1.3));
    // фигурка выходит снизу на «Важно», поднимает плакат на «риском», плакат качается на «потерять»
    const mIn = EZ.out(seg(t, tR0 - 0.4, tR0 + 0.5)) * (1 - EZ.inOut(seg(t, tRiskEnd - 0.45, tRiskEnd + 0.1)));
    man.visible = mIn > 0.002; man.scale.setScalar(0.92 * Math.max(0.002, mIn)); manRim.intensity = 30 * mIn;
    const lift = EZ.back(seg(t, wt('risk', 'риском') - 0.2, wt('risk', 'риском') + 0.3));
    const tLose = wt('risk', 'потерять'), wob = Math.sin((t - tLose) * 9) * Math.exp(-Math.max(0, t - tLose) * 1.6) * (t > tLose ? 1 : 0) + Math.sin(t * 1.7) * 0.15;
    man.userData.update(lift, wob);
    // в блоке рисков сцена уходит в темноту и расфокус
    const dim = ramp(t, tR0 - 0.5, 0.5) * (1 - ramp(t, tRiskEnd - 0.2, 0.5));
    ecg.material.color.setRGB(...new THREE.Color(C.or).multiplyScalar(2.4 * (1 - 0.92 * dim)).toArray());
    const k = seg(t, tV0 - 1, tFin);
    camera.position.set(lerp(0.8, -0.6, k), lerp(1.0, 1.2, k), lerp(23.5, 22.5, k) + (t > tEx ? 1.6 : 0) * ta); camera.lookAt(0, 0.3, 0);
    sync();
    return { focus: camera.position.distanceTo(new THREE.Vector3(0, 0.4, 0.4)), aperture: 220, maxBlur: 13, bloom: [0.6, 0.55, 0.92], vig: 0.55 + dim * 0.2, ca: 0.9, exposure: 1 - dim * 0.4, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) {
    if (t < tR0 - 0.3) {
      section(ctx, '05 / Площадки');
      const a = ramp(t, tV0 - 0.1, 0.4);
      ctx.save(); ctx.globalAlpha *= a; txt(ctx, 'КРУПНЕЙШИЕ ПЛОЩАДКИ', W / 2, 300, { w: 500, size: 34, fam: F.mono, col: C.t2, align: 'center', track: 0.14 }); ctx.restore();
    } else if (t < tRiskEnd) {
      section(ctx, '06 / Риски');
      // блок рисков: весь текст сразу, крупно, держится всю сцену (≈ 8 с); активная строка ярче
      const a = ramp(t, tR0 - 0.3, 0.35) * (1 - ramp(t, tRiskEnd - 0.3, 0.3));
      const L = [['Это торговля с риском.', 96, 800, tR0], ['Цена может пойти против вас,', 70, 600, tRisk2], ['вложенное можно потерять.', 70, 600, tRisk3], ['Не инвестиционная рекомендация.', 56, 500, tRisk4]];
      ctx.save(); ctx.globalAlpha *= a;
      const x = 230; let y = 300;
      ctx.fillStyle = C.or; ctx.fillRect(x - 60, y - 84, 10, 420);
      L.forEach(([s, size, w, ts], i) => {
        const on = t >= ts - 0.1;
        txt(ctx, s, x, y, { w, size, col: on ? C.t1 : C.t2, track: -0.02 });
        y += i === 0 ? 118 : 92;
      });
      ctx.restore();
    } else {
      section(ctx, '07 / Терминалы');
      const a = ramp(t, tEx + 0.1, 0.4);
      ctx.save(); ctx.globalAlpha *= a;
      const w1 = txt(ctx, 'Pulse Market', 0, -100, { w: 700, size: 58, col: C.t1 });
      const tail = ' — терминал для рынков предсказаний', tail2 = 'на ликвидности Polymarket';
      const w2 = txt(ctx, tail, 0, -100, { w: 500, size: 58, col: C.t2 });
      const x0 = (W - w1 - w2) / 2;
      txt(ctx, 'Pulse Market', x0, 200, { w: 700, size: 58, col: C.t1, track: -0.01 });
      txt(ctx, tail, x0 + w1, 200, { w: 500, size: 58, col: C.t2, track: -0.01 });
      txt(ctx, tail2, W / 2, 270, { w: 500, size: 58, col: C.or, align: 'center', track: -0.01 });
      ctx.restore();
      illus(ctx, a);
    }
  }
  return { scene, camera, frame, overlay };
}

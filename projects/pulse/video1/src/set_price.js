// Сцена 4 · Цена во времени (2.5D). Линия цены «Да» прорисовывается по ходу речи: новости двигают её,
// на «Помните снег?» — снег, на «оттепель» метка прогноза, пауза на вопросе, падение до 14¢.
// Затем справа выезжает панель позиции с кнопкой «Продать»: результат фиксируется при продаже.
import { THREE, C, F, W, cv, txt, rr, ECG, section, illus, chipCv, plaqueCv, glassCv, card, refresh, snow, alpha, mirror, seg, ramp, lerp, E as EZ } from './fx.js';
import { panelBase, glossFloor, glowPlane, siteLines } from '../styles/src/ui.js';

const PX = 190, CW = 1560, CH = 860;
const X0 = 70, X1 = 1380, YT = 250, YB = 760, PMAX = 50;      // область графика в px холста; шкала 0–50¢
const py = (p) => YB - (YB - YT) * p / PMAX;

function chartBase() {
  const [c, g] = panelBase(CW, CH, 'Цена доли «Да»');
  txt(g, 'Будет ли в Москве снежный покров 1 января?', 60, 146, { w: 600, size: 50, col: C.t1, track: -0.02 });
  g.setLineDash([3, 9]); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2;
  for (let p = 0; p <= PMAX; p += 10) { const y = py(p); g.beginPath(); g.moveTo(X0, y); g.lineTo(X1, y); g.stroke(); txt(g, `${p}¢`, CW - 50, y + 9, { w: 400, size: 26, fam: F.text, col: C.t3, align: 'right' }); }
  g.setLineDash([]);
  txt(g, 'Иллюстрация', 60, CH - 40, { w: 400, size: 24, fam: F.mono, col: C.t3 });
  return c;
}
function hash(x) { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }
function noise(t) { const i = Math.floor(t * 3), f = t * 3 - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) - 0.5; }

function ticketBase() {
  const [c, g] = panelBase(760, 900, 'Позиция');
  // вкладки как в торговой форме
  g.fillStyle = 'rgba(255,255,255,.05)'; rr(g, 44, 110, 672, 92, 22); g.fill();
  txt(g, 'Купить', 210, 170, { w: 600, size: 40, fam: F.disp, col: C.t3, align: 'center' });
  g.fillStyle = '#26272D'; rr(g, 382, 118, 326, 76, 18); g.fill();
  txt(g, 'Продать', 545, 170, { w: 700, size: 40, fam: F.disp, col: C.t1, align: 'center' });
  const row = (y, k, v, hot) => { txt(g, k, 50, y, { w: 500, size: 36, fam: F.text, col: C.t2 }); txt(g, v, 710, y, { w: 700, size: 44, fam: F.disp, col: hot ? C.or : C.t1, align: 'right' }); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(50, y + 30, 660, 2); };
  row(290, 'Исход', 'Да', true); row(390, 'Доли', '40'); row(490, 'Цена сейчас', '14¢');
  return c;
}
function buttonCv(glow) {
  const w = 672, h = 150, c = cv(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#FF4D00'); gr.addColorStop(1, '#FF6A1F');
  g.fillStyle = gr; rr(g, 0, 0, w, h, 32); g.fill();
  if (glow > 0) { g.fillStyle = `rgba(255,255,255,${0.25 * glow})`; rr(g, 0, 0, w, h, 32); g.fill(); }
  txt(g, 'Продать', w / 2, h / 2 + 22, { w: 800, size: 62, col: C.ink, align: 'center', track: -0.02 });
  return c;
}

export async function build({ E, cue, mus, HIDE, SC, wt }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08090B'); scene.environment = env;
  const camera = new THREE.PerspectiveCamera(22, W / 1080, 0.3, 200);
  glowPlane(scene, renderer, { x: -1, y: 0.6, z: -9, w: 32, h: 16, opacity: 0.7 });
  siteLines(scene, { z: -10.5 });

  const CX = -2.0, CY = 0.55;
  const baseC = chartBase(), base = card(baseC, renderer, PX);
  const body = new THREE.Mesh(new THREE.BoxGeometry(CW / PX - 0.3, CH / PX - 0.3, 0.12), new THREE.MeshPhysicalMaterial({ color: '#101115', roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.5 }));
  body.position.z = -0.08;
  const chartG = new THREE.Group(); chartG.add(body, base); chartG.position.set(CX, CY, 0); scene.add(chartG);
  const lineC = cv(CW, CH), lineM = card(lineC, renderer, PX, { test: 0.002 }); lineM.position.set(CX, CY, 0.3); scene.add(lineM);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.or).multiplyScalar(3), toneMapped: false })); scene.add(head);
  const qc = chipCv('ЦЕНА «ДА»', '?', { hot: true, w: 760, h: 170 }), q = card(qc, renderer, PX * 1.05); scene.add(q);
  let lastQ = '';

  const tk = new THREE.Group(); scene.add(tk);
  const tkC = ticketBase(), tkM = card(tkC, renderer, PX);
  const tkBody = new THREE.Mesh(new THREE.BoxGeometry(760 / PX - 0.3, 900 / PX - 0.3, 0.12), body.material); tkBody.position.z = -0.08;
  const btnC = buttonCv(0), btn = card(btnC, renderer, PX); btn.position.set(0, (900 / 2 - 700) / PX, 0.45);
  tk.add(tkBody, tkM, btn);
  let lastBtn = -1;
  const capM = card(plaqueCv('Результат фиксируется при продаже', { w: 1500, h: 170, size: 60, weight: 600 }), renderer, PX * 1.15); scene.add(capM);

  glossFloor(scene, [], { y: -3.3, center: [0, -1], warm: [0, -3] });
  const sync = mirror(scene, [chartG, lineM, tk], { y: -3.3, refl: 0.13 });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.8); top.position.set(-4, 10, 6); scene.add(top);
  const rim = new THREE.DirectionalLight(C.or, 5); rim.position.set(0, 3, -10); scene.add(rim);
  const flakes = snow(scene, renderer, { n: 650, box: [34, 14, 16], center: [0, 1.8, -2], size: 0.1, seed: 13 });

  const s = SC.price;
  const tS = s.start - 0.6, tNews = wt('price', 'новости'), tDeals = wt('price', 'участники'), tSnow = wt('price', 'Помните');
  const tThaw = wt('price', 'обещают'), tAsk = wt('price', 'Как'), tDrop = wt('price', 'Скорее'), tSell = wt('price', 'Долю'), tSellW = wt('price', 'продать');
  const tFix = wt('price', 'зафиксировать'), tEnd = s.end;
  // координата головы линии по времени (в паузе на вопросе — стоит)
  const xs = (t) => {
    const run = (a, b) => Math.max(0, Math.min(t, b) - a);
    const active = run(tS, tAsk + 0.2) + run(tDrop - 0.1, tSell);
    const total = (tAsk + 0.2 - tS) + (tSell - tDrop + 0.1);
    return 0.03 + 0.85 * active / total;
  };
  const price = (t) => {
    let p = 25 + noise(t) * 1.2;
    p += 6 * EZ.out(seg(t, tNews - 0.1, tNews + 0.6)) - 3 * EZ.inOut(seg(t, tDeals, tDeals + 1.5));
    p += noise(t * 2.3 + 7) * 2.2 * seg(t, tDeals - 0.2, tDeals + 0.4);
    p -= 2.5 * EZ.inOut(seg(t, tThaw, tThaw + 0.8));
    p -= 11.5 * EZ.inOut(seg(t, tDrop + 0.2, tDrop + 1.8));
    return Math.max(2, p);
  };
  const news = [[tNews - 0.05, 'НОВОСТЬ'], [tThaw + 0.05, 'ПРОГНОЗ: ОТТЕПЕЛЬ']];
  cue(tNews, 'marker', 0.8); cue(tDeals, 'tick', 0.5); cue(tSnow, 'chime', 0.7); cue(tThaw + 0.05, 'marker', 0.8);
  cue(tAsk, 'riser', 0.5); cue(tDrop + 0.2, 'low', 0.7); cue(tSell - 0.1, 'slide', 0.8); cue(tSellW + 0.15, 'click', 1); cue(tFix, 'pop', 0.6);
  mus(tAsk, 'question'); mus(tDrop, 'beat');

  function drawLine(t) {
    const g = lineC.getContext('2d'); g.clearRect(0, 0, CW, CH);
    const tt = Math.min(t, tEnd + 1);
    const pts = []; for (let u = tS; u <= tt; u += 0.04) pts.push([X0 + (X1 - X0) * xs(u), py(price(u))]);
    pts.push([X0 + (X1 - X0) * xs(tt), py(price(tt))]);
    // метки новостей
    for (const [tn, label] of news) {
      if (t < tn) continue;
      const a = seg(t, tn, tn + 0.3), x = X0 + (X1 - X0) * xs(tn);
      g.globalAlpha = a; g.setLineDash([5, 8]); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, YT + 2); g.lineTo(x, YB); g.stroke(); g.setLineDash([]);
      g.font = `500 26px ${F.mono}`; const w = g.measureText(label).width + 44;
      g.fillStyle = 'rgba(30,31,37,.95)'; rr(g, x - w / 2, YT - 50, w, 48, 14); g.fill(); g.strokeStyle = 'rgba(255,110,40,.6)'; g.lineWidth = 2; rr(g, x - w / 2, YT - 50, w, 48, 14); g.stroke();
      txt(g, label, x, YT - 17, { w: 500, size: 26, fam: F.mono, col: C.t1, align: 'center' });
      g.globalAlpha = 1;
    }
    // заливка и линия
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    const [hx, hy] = pts[pts.length - 1];
    g.lineTo(hx, YB); g.lineTo(pts[0][0], YB); g.closePath();
    const gr = g.createLinearGradient(0, YT, 0, YB); gr.addColorStop(0, 'rgba(255,77,0,.28)'); gr.addColorStop(1, 'rgba(255,77,0,0)'); g.fillStyle = gr; g.fill();
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = '#FF5A12'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
    refresh(lineM);
    return [hx, hy];
  }

  function frame(t) {
    const [hx, hy] = drawLine(t);
    head.position.set(CX + (hx - CW / 2) / PX, CY + (CH / 2 - hy) / PX, 0.34);
    // плашка-вопрос у головы линии
    const qa = ramp(t, tAsk - 0.1, 0.35, EZ.out) * (1 - ramp(t, tSell - 0.4, 0.3));
    // на вопросе — «?», с началом падения число бежит вместе с линией: 25¢ → 24¢ → … → 14¢
    const qv = t > tDrop + 0.15 ? `${Math.round(price(t))}¢` : '?';
    if (qv !== lastQ) { const g = qc.getContext('2d'); g.clearRect(0, 0, qc.width, qc.height); g.drawImage(chipCv('ЦЕНА «ДА»', qv, { hot: true, w: 760, h: 170 }), 0, 0); refresh(q); lastQ = qv; }
    q.position.set(head.position.x - 1.9, CY + 0.45, 1.0); alpha(q, qa);
    q.scale.setScalar(1 + 0.05 * Math.max(0, Math.sin((t - tAsk) * 5)) * seg(t, tAsk, tAsk + 0.3) * (1 - seg(t, tDrop - 0.3, tDrop)));
    // панель позиции и кнопка
    const sa = EZ.out(seg(t, tSell - 0.2, tSell + 0.6));
    tk.position.set(lerp(12, 6.0, sa), CY + 0.1, 0.4); alpha(tk, sa);
    const press = Math.sin(seg(t, tSellW, tSellW + 0.35) * Math.PI), glow = ramp(t, tSellW + 0.1, 0.2) * (1 - ramp(t, tFix + 1.4, 0.8));
    btn.position.z = 0.45 - press * 0.3;
    if (Math.abs(glow - lastBtn) > 0.03) { const g = btnC.getContext('2d'); g.clearRect(0, 0, btnC.width, btnC.height); g.drawImage(buttonCv(glow), 0, 0); refresh(btn); lastBtn = glow; }
    const ca = ramp(t, tFix - 0.15, 0.4, EZ.out);
    capM.position.set(0.9, 3.55, 0.6); alpha(capM, ca);
    // снег (отсылка к закладке)
    const fa = ramp(t, tSnow - 0.2, 0.8) * (1 - ramp(t, tSell - 0.5, 1.0)); flakes.visible = fa > 0.01; flakes.material.opacity = fa * 0.85; flakes.userData.update(t);
    // камера: график по центру → отъезд, когда выезжает панель
    const k = EZ.inOut(seg(t, tSell - 0.4, tSell + 0.8)), dr = seg(t, s.start, s.end);
    camera.position.set(lerp(-1.4, 1.2, k) + dr * 0.4, lerp(1.0, 1.25, k), lerp(21.5, 25.5, k)); camera.lookAt(lerp(-1.7, 1.0, k), 0.45, 0);
    sync();
    return { focus: camera.position.distanceTo(new THREE.Vector3(lerp(-1.7, 1.0, k), 0.5, 0.3)), aperture: 220, maxBlur: 13, bloom: [0.6, 0.55, 0.92], vig: 0.55, ca: 0.9, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) { section(ctx, '04 / Цена во времени'); illus(ctx, 1); }
  return { scene, camera, frame, overlay };
}

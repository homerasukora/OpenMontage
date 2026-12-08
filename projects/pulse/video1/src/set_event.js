// Сцена 2 · Событие → исходы → рынки. Чистый тёмный план: одна карточка рынка в стиле сайта, глянцевый пол, тёплое зарево.
// «событие» — карточка-шаблон; «исходами» — две строки; «да»/«нет» — подписи строк; «Например» — печатается вопрос про снег;
// «Каждый исход — отдельный рынок» — строки выходят из карточки вперёд и становятся отдельными рынками; «запомните» — снег.
// Без мерцания: никаких тонких линий и смены прозрачности/записи глубины у движущихся слоёв.
import { THREE, RoundedBoxGeometry, C, F, W, cv, tex, txt, rr, font, section, illus, snow, mirror, seg, ramp, lerp, E as EZ } from './fx.js';
import { glossFloor, glowPlane } from '../styles/src/ui.js';
import { cathedral } from './figures.js';

const PX = 190;
const TITLE = ['Будет ли в Москве снежный', 'покров 1 января?'];
const CW = 1500, CH = 840;
const ROWY = [372, 532], RH = 132, RW = 1388;

function face(c, renderer, { fade = false } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / PX, c.height / PX),
    new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, depthWrite: !fade, alphaTest: fade ? 0 : 0.5, toneMapped: false }));
  if (fade) m.renderOrder = 5;
  m.userData.cv = c; return m;
}
const slab = (w, h, r) => new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.14, 5, r),
  new THREE.MeshPhysicalMaterial({ color: '#111216', roughness: 0.3, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.45 }));

function snowflake(g, x, y, r) {
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3, cx = Math.cos(a), sy = Math.sin(a);
    g.beginPath(); g.moveTo(x - cx * r, y - sy * r); g.lineTo(x + cx * r, y + sy * r); g.stroke();
    for (const s of [-1, 1]) for (const b of [-1, 1]) {
      const px = x + s * cx * r * 0.6, py = y + s * sy * r * 0.6, ba = a + b * 0.75 + (s < 0 ? Math.PI : 0);
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(ba) * r * 0.32, py + Math.sin(ba) * r * 0.32); g.stroke();
    }
  }
}
// карточка: ph — непрозрачность шаблона «Вопрос о будущем?», chars — сколько букв вопроса напечатано, hi — подсветка «снежный покров»
function drawCard(c, { ph, chars, hi }) {
  const g = c.getContext('2d'); g.clearRect(0, 0, CW, CH);
  g.fillStyle = '#18191D'; rr(g, 0, 0, CW, CH, 40); g.fill();
  g.fillStyle = '#23324A'; rr(g, 56, 52, 118, 118, 26); g.fill(); snowflake(g, 115, 111, 38);
  txt(g, 'ПОГОДА', 206, 86, { w: 500, size: 36, fam: F.mono, col: C.t3, track: 0.1 });
  if (ph > 0.01) {
    g.globalAlpha = ph; txt(g, 'Вопрос о будущем?', 204, 158, { w: 600, size: 62, fam: F.text, col: C.t2 }); g.globalAlpha = 1;
    if (ph < 1 && chars === 0) return;
  }
  let left = chars;
  TITLE.forEach((ln, i) => {
    const s = ln.slice(0, Math.max(0, left)); left -= ln.length;
    if (!s) return;
    let x = 204; const y = 160 + i * 80;
    for (const w of s.split(/(\s+)/)) {
      const hot = hi > 0 && /^(снежн|покров)/.test(w);
      const col = hot ? `rgb(255,${Math.round(243 - 166 * hi)},${Math.round(245 - 245 * hi)})` : C.t1;
      x += txt(g, w, x, y, { w: 600, size: 66, fam: F.text, col, track: -0.01 });
    }
  });
  // гнёзда строк исходов
  for (const y of ROWY) { g.fillStyle = 'rgba(255,255,255,.035)'; rr(g, 56, y, RW, RH, 26); g.fill(); }
  txt(g, '◷ 1 янв. 2027', 60, CH - 54, { w: 500, size: 38, fam: F.text, col: C.t3 });
}
// строка исхода в стиле сайта: цветная метка, подпись, процент
function drawRow(c, { label, la, pct, pa, yes }) {
  const g = c.getContext('2d'); g.clearRect(0, 0, RW, RH);
  g.fillStyle = '#202127'; rr(g, 0, 0, RW, RH, 26); g.fill();
  g.fillStyle = yes ? C.yes : C.no; rr(g, 34, 32, 10, 68, 5); g.fill();
  if (la > 0.01) { g.globalAlpha = la; txt(g, label, 80, 88, { w: 700, size: 64, fam: F.disp, col: C.t1, track: -0.02 }); }
  if (pa > 0.01) {
    g.globalAlpha = pa;
    font(g, 700, 66, F.disp); const col = yes ? '#4ADE80' : '#FF6B6B';
    txt(g, `${pct}%`, RW - 44, 90, { w: 700, size: 66, col, align: 'right', track: -0.02 });
  }
  g.globalAlpha = 1;
}
function tagCv(hot) {
  const c = cv(760, 92), g = c.getContext('2d');
  g.fillStyle = hot ? C.or : C.t2; g.beginPath(); g.arc(30, 46, 11, 0, Math.PI * 2); g.fill();
  txt(g, 'ОТДЕЛЬНЫЙ РЫНОК', 58, 59, { w: 500, size: 38, fam: F.mono, col: hot ? C.or : C.t2, track: 0.08 });
  return c;
}

export async function build({ E, cue, mus, SC, wt }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08090B'); scene.environment = env;
  const camera = new THREE.PerspectiveCamera(22, W / 1080, 0.3, 200);
  glowPlane(scene, renderer, { x: 0.4, y: 0.8, z: -9, w: 32, h: 17, opacity: 0.6 });

  const CY = 0.35;
  // карточка события
  const cardC = cv(CW, CH); drawCard(cardC, { ph: 0, chars: 0, hi: 0 });
  const cardF = face(cardC, renderer), cardB = slab(CW / PX, CH / PX, 0.2); cardF.position.z = 0.072;
  const cardG = new THREE.Group(); cardG.add(cardB, cardF); scene.add(cardG);
  // строки «Да» / «Нет» — отдельные объекты (позже уходят вперёд как отдельные рынки)
  const rowsDef = [{ label: 'Да', pct: 25, yes: true }, { label: 'Нет', pct: 75, yes: false }];
  const rows = rowsDef.map((d) => {
    const c = cv(RW, RH); drawRow(c, { ...d, la: 0, pa: 0 });
    const f = face(c, renderer), b = slab(RW / PX, RH / PX, 0.12); f.position.z = 0.072;
    const tag = face(tagCv(d.yes), renderer, { fade: true }); tag.material.opacity = 0; tag.material.depthWrite = true; tag.material.alphaTest = 0.02;
    tag.position.set(-RW / PX / 2 + 760 / PX / 2, RH / PX / 2 + 0.36, 0.08);
    const g = new THREE.Group(); g.add(b, f, tag); scene.add(g);
    return { ...d, c, f, b, tag, g, st: '' };
  });
  const rowY = (i) => CY + (CH / 2 - (ROWY[i] + RH / 2)) / PX;
  const rowX = -CW / PX / 2 + (56 + RW / 2) / PX;

  // Москва: собор Василия Блаженного, нарисован кодом; «строится» справа от карточки, когда звучит вопрос
  const cat = cathedral(renderer); cat.position.set(4.5, -3.1, -2.8); cat.rotation.y = -0.38; cat.scale.setScalar(1.0); scene.add(cat);
  const catKey = new THREE.DirectionalLight('#ffffff', 1.1); catKey.position.set(8, 6, 8); catKey.target = cat; scene.add(catKey);
  const catRim = new THREE.PointLight(C.or, 26, 9, 2); catRim.position.set(5.8, 0.5, -5.2); scene.add(catRim);
  glossFloor(scene, [], { y: -3.1, center: [0, -1], warm: [0.5, -3] });
  const sync = mirror(scene, [cardG, cat, ...rows.map((r) => r.g)], { y: -3.1, refl: 0.12 });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.8); top.position.set(-4, 10, 6); scene.add(top);
  const flakes = snow(scene, renderer, { n: 380, box: [30, 13, 12], center: [0, 2, -1], size: 0.15 });

  const s = SC.event;
  const tEv = wt('event', 'событие'), tQ = wt('event', 'вопрос'), tOutc = wt('event', 'исходами'), tYes = wt('event', 'да'), tNo = wt('event', 'нет');
  const tEx = wt('event', 'Например'), tQ0 = wt('event', 'Будет'), tQ1 = wt('event', 'января', 1, true);
  const tEach = wt('event', 'Каждый'), tMkt = wt('event', 'рынок'), tRem = wt('event', 'запомните'), tSnow = wt('event', 'снег');
  cue(tEv, 'card', 0.8); cue(tOutc, 'card', 0.7); cue(tYes, 'tick', 0.7); cue(tNo, 'tick', 0.6);
  cue(tEach, 'slide', 0.8); cue(tMkt, 'pop', 0.7); cue(tSnow, 'chime', 0.8);
  for (let k = 0; k < 6; k++) cue(lerp(tQ0, tQ1, k / 6), 'type', 0.25);
  cue(tQ1 + 0.1, 'tick', 0.5); cue(tEx + 0.3, 'riser', 0.45); cue(tEx + 1.2, 'pop', 0.5);
  mus(tRem, 'soft');

  const nChars = TITLE.join('').length;
  let cardSt = '';
  const q = (x) => Math.round(x * 20) / 20;
  function frame(t) {
    // карточка выплывает на «событие», шаблон вопроса — на «вопрос», вопрос про снег печатается после «Например»
    const ca = EZ.out(seg(t, tEv - 0.35, tEv + 0.6));
    // на «Например» карточка сдвигается влево, справа вырастает собор
    const sx = -2.25 * EZ.inOut(seg(t, tEx - 0.15, tEx + 0.75));
    cat.userData.parts.forEach(({ o, d }) => { const u = EZ.back(seg(t, tEx + 0.2 + d, tEx + 0.75 + d)); o.visible = u > 0.002; o.scale.set(1, Math.max(0.002, u), 1); });
    cat.userData.cap.visible = t > tSnow; cat.userData.cap.scale.set(1, Math.max(0.01, ramp(t, tSnow, 1.2)), 1);
    cat.rotation.y = -0.38 + 0.12 * seg(t, tEx, s.end + 1);
    catRim.intensity = 26 * ramp(t, tEx, 0.8);
    cardG.position.set(sx, CY - (1 - ca) * 0.5, -3.5 * (1 - ca));
    const ph = q(ramp(t, tQ - 0.1, 0.35) * (1 - ramp(t, tEx, 0.35)));
    const chars = Math.round(nChars * seg(t, tQ0 - 0.05, tQ1 - 0.1)), hi = q(ramp(t, tSnow - 0.3, 0.45));
    const st = `${ph}|${chars}|${hi}`;
    if (st !== cardSt) { drawCard(cardC, { ph, chars, hi }); cardF.material.map.needsUpdate = true; cardSt = st; }

    // строки: выезжают из глубины в гнёзда на «исходами»; на «Каждый исход» выходят вперёд и расходятся
    const sp = EZ.inOut(seg(t, tEach - 0.1, tEach + 0.95));
    rows.forEach((r, i) => {
      const a = EZ.out(seg(t, tOutc - 0.2 + i * 0.14, tOutc + 0.45 + i * 0.14));
      const la = q(ramp(t, (i ? tNo : tYes) - 0.12, 0.3)), pa = q(ramp(t, tQ1 + 0.05 + i * 0.1, 0.35));
      const rs = `${la}|${pa}`;
      if (rs !== r.st) { drawRow(r.c, { ...r, la, pa }); r.f.material.map.needsUpdate = true; r.st = rs; }
      r.g.visible = a > 0.001;
      r.g.position.set(lerp(sx + rowX, -1.1, sp), lerp(rowY(i), CY - 0.05 - i * 1.75, sp) - (1 - a) * 0.15, cardG.position.z + 0.15 + (1 - a) * -1.2 + sp * 3.0);
      r.g.scale.setScalar(lerp(1, 0.86, sp));
      r.tag.material.opacity = ramp(t, tMkt - 0.25, 0.4);
      // на «да»/«нет» строка чуть выходит вперёд
      const pop = Math.max(0, Math.sin(Math.PI * seg(t, (i ? tNo : tYes) - 0.1, (i ? tNo : tYes) + 0.5)));
      r.g.position.z += pop * 0.25;
    });
    // карточка отступает и темнеет (цветом, без прозрачности)
    cardG.position.z -= sp * 4.5; cardG.position.y += sp * 0.75;
    cardF.material.color.setScalar(lerp(1, 0.22, sp));
    // снег
    const sa = ramp(t, tRem - 0.2, 1.2); flakes.visible = sa > 0.01; flakes.material.opacity = sa * 0.85; flakes.userData.update(t);
    // камера: медленный наезд, без рывков
    const k = seg(t, s.start - 1, s.end + 1);
    camera.position.set(lerp(0.8, 0.2, k), lerp(0.9, 0.7, k), lerp(20.5, 18.8, k)); camera.lookAt(0.1, 0.05, 0);
    sync();
    // фокус на строках, когда они впереди; карточка позади мягко уходит в расфокус
    const fz = lerp(0.1, 0.55, sp);
    const focus = camera.position.distanceTo(new THREE.Vector3(0, CY, fz));
    return { focus, aperture: 70 * sp, maxBlur: 7, bloom: [0.5, 0.5, 0.95], vig: 0.5, ca: 0.6, tm: 0, lock: 1 };
  }
  // цепочка «СОБЫТИЕ → ИСХОДЫ → РЫНКИ» — чёткая подпись сверху (2D), текущий шаг оранжевым
  const steps = [['СОБЫТИЕ', tEv - 0.1], ['ИСХОДЫ', tOutc - 0.1], ['РЫНКИ', tEach - 0.1]];
  function overlay(ctx, t) {
    section(ctx, '02 / Событие'); illus(ctx, ramp(t, tEx, 0.4));
    const size = 30, gap = 64;
    font(ctx, 500, size, F.mono); ctx.letterSpacing = `${0.08 * size}px`;
    const ws = steps.map(([s]) => ctx.measureText(s).width); ctx.letterSpacing = '0px';
    const tw = ws.reduce((a, b) => a + b, 0) + gap * 2 * (steps.length - 1);
    let x = (W - tw) / 2; const y = 100;
    steps.forEach(([s, ts], i) => {
      const on = ramp(t, ts, 0.3), cur = on * (1 - (steps[i + 1] ? ramp(t, steps[i + 1][1], 0.3) : 0));
      ctx.save(); ctx.globalAlpha = 0.28 + 0.72 * on;
      txt(ctx, s, x, y, { w: 500, size, fam: F.mono, col: cur > 0.5 ? C.or : on > 0.5 ? C.t1 : C.t3, track: 0.08 });
      ctx.restore();
      x += ws[i];
      if (i < steps.length - 1) { ctx.save(); ctx.globalAlpha = 0.28 + 0.72 * ramp(t, steps[i + 1][1], 0.3); txt(ctx, '→', x + gap, y, { w: 500, size, fam: F.text, col: C.or, align: 'center' }); ctx.restore(); x += gap * 2; }
    });
  }
  return { scene, camera, frame, overlay };
}

// Стиль 3 «ТЕРМИНАЛ»: интерфейс Pulse Market, разобранный на слои. Тёмные стеклянные панели висят в пространстве,
// камера пролетает между ними, глубина резкости держит в фокусе одну панель. Чёрный глянцевый пол с отражением.
// Фирменная фишка: «разборка терминала» — каждая функция продукта выезжает из общего экрана своим слоем.
import { THREE, RoundedBoxGeometry, C, F, W, H, cv, tex, txt, rr, rng, watermark, section, subs, grain, tag } from './common.js';

export const ENGINE = { bg: '#08090B', fov: 30 };
const FLOOR = -3.1, PX = 200;

function panelBase(w, h, title) {
  const c = cv(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1B1C21'); gr.addColorStop(1, '#131418');
  g.fillStyle = gr; rr(g, 0, 0, w, h, 34); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 3; rr(g, 1.5, 1.5, w - 3, h - 3, 33); g.stroke();
  // светящаяся верхняя кромка
  const eg = g.createLinearGradient(0, 0, w, 0); eg.addColorStop(0, 'rgba(255,77,0,0)'); eg.addColorStop(0.5, 'rgba(255,110,40,.95)'); eg.addColorStop(1, 'rgba(255,77,0,0)');
  g.fillStyle = eg; g.fillRect(60, 0, w - 120, 4);
  if (title) { txt(g, '+', 44, 72, { w: 500, size: 34, fam: F.text, col: C.or }); txt(g, title, 78, 72, { w: 500, size: 30, fam: F.text, col: C.t2, track: 0.02 }); }
  return [c, g];
}
function series(seed, n, end, vol = 0.05) {
  const R = rng(seed); let a = 0.3; const s = [];
  for (let i = 0; i <= n; i++) { a += (R() - 0.5) * vol + (end - a) * 0.02; a = Math.min(0.92, Math.max(0.08, a)); s.push(a); }
  s[n] = end; return s;
}
function plot(g, s, col, x0, x1, yT, yB, lw = 5, fill = false) {
  g.beginPath(); s.forEach((v, i) => { const x = x0 + (x1 - x0) * i / (s.length - 1), y = yB - (yB - yT) * v; i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke();
  if (fill) { g.lineTo(x1, yB); g.lineTo(x0, yB); g.closePath(); const gr = g.createLinearGradient(0, yT, 0, yB); gr.addColorStop(0, col.replace(')', ',.28)').replace('rgb', 'rgba')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fill(); }
}

function pMarket() {
  const [c, g] = panelBase(1240, 820, 'Рынки');
  txt(g, 'Решение ФРС в сентябре?', 60, 170, { w: 600, size: 58, col: C.t1, track: -0.015 });
  [['Повышение на 25 б.п.', 54, C.yes], ['Без изменений', 46, C.no]].forEach(([s, p, col], i) => {
    const y = 262 + i * 76; g.fillStyle = col; rr(g, 60, y - 38, 7, 48, 3); g.fill();
    txt(g, s, 92, y, { w: 400, size: 38, fam: F.text, col: C.t1 });
    const w = txt(g, '%', 1180, y, { w: 400, size: 28, fam: F.text, col: C.t2, align: 'right' });
    txt(g, String(p), 1176 - w, y, { w: 700, size: 50, col: C.t1, align: 'right' });
  });
  const x0 = 60, x1 = 1060, yT = 390, yB = 730;
  g.setLineDash([3, 9]); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { const y = yT + (yB - yT) * k / 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); txt(g, `${100 - k * 25}%`, 1180, y + 9, { w: 400, size: 24, fam: F.text, col: C.t3, align: 'right' }); }
  g.setLineDash([]);
  const a = series(7, 140, 0.54, 0.06); plot(g, a.map((v) => 1 - v), 'rgb(226,54,58)', x0, x1, yT, yB, 4.5); plot(g, a, 'rgb(20,167,108)', x0, x1, yT, yB, 4.5, true);
  txt(g, 'Объём $2.0M  ·  до 15 сен  ·  5 исходов', 60, 790, { w: 400, size: 26, fam: F.text, col: C.t3 });
  return c;
}
function pScreener() {
  const [c, g] = panelBase(720, 900, 'Скринер');
  const rows = [['Цена', '20–80¢', 0.2, 0.8], ['Объём', '> $100K', 0.35, 1], ['Ликвидность', '> $25K', 0.25, 1], ['Спред', '< 2¢', 0, 0.2], ['До разрешения', '< 30 дн.', 0, 0.45]];
  rows.forEach(([s, v, a, b], i) => {
    const y = 170 + i * 142;
    txt(g, s, 44, y, { w: 500, size: 32, fam: F.text, col: C.t1 });
    txt(g, v, 676, y, { w: 600, size: 32, fam: F.disp, col: C.or, align: 'right' });
    g.fillStyle = 'rgba(255,255,255,.09)'; rr(g, 44, y + 30, 632, 10, 5); g.fill();
    g.fillStyle = C.or; rr(g, 44 + 632 * a, y + 30, 632 * (b - a), 10, 5); g.fill();
    [a, b].forEach((k) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(44 + 632 * k, y + 35, 13, 0, 7); g.fill(); });
  });
  g.fillStyle = C.or; rr(g, 44, 830, 632, 0, 0);
  txt(g, 'Найдено: 312 рынков', 44, 862, { w: 500, size: 28, fam: F.text, col: C.t2 });
  return c;
}
function pTicket() {
  const [c, g] = panelBase(560, 700, 'Сделка');
  txt(g, 'Повышение на 25 б.п.', 44, 150, { w: 500, size: 30, fam: F.text, col: C.t2 });
  g.fillStyle = 'rgba(20,167,108,.16)'; rr(g, 44, 190, 230, 104, 18); g.fill(); g.strokeStyle = C.yes; g.lineWidth = 3; rr(g, 44, 190, 230, 104, 18); g.stroke();
  txt(g, 'Да 54¢', 159, 258, { w: 700, size: 40, col: '#3FE0A0', align: 'center' });
  g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, 286, 190, 230, 104, 18); g.fill();
  txt(g, 'Нет 46¢', 401, 258, { w: 600, size: 40, col: C.t2, align: 'center' });
  txt(g, 'Сумма', 44, 372, { w: 500, size: 28, fam: F.text, col: C.t3 });
  g.fillStyle = C.bg2; rr(g, 44, 392, 472, 96, 18); g.fill();
  txt(g, '$10', 72, 458, { w: 700, size: 46, col: C.t1 });
  txt(g, '≈ 18,5 контракта', 494, 456, { w: 400, size: 26, fam: F.text, col: C.t3, align: 'right' });
  const gr = g.createLinearGradient(44, 0, 516, 0); gr.addColorStop(0, '#FF4D00'); gr.addColorStop(1, '#FF6A1F');
  g.fillStyle = gr; rr(g, 44, 548, 472, 100, 20); g.fill();
  txt(g, 'Подтвердить', 280, 612, { w: 700, size: 38, col: C.ink, align: 'center' });
  return c;
}
function pStats() {
  const [c, g] = panelBase(900, 600, 'Аналитика');
  txt(g, 'Ваши сделки по категориям', 44, 150, { w: 600, size: 38, col: C.t1 });
  const cats = [['Политика', 0.72], ['Экономика', 0.55], ['Крипто', 0.38], ['Спорт', 0.24]];
  cats.forEach(([s, v], i) => {
    const y = 230 + i * 90;
    txt(g, s, 44, y + 18, { w: 500, size: 28, fam: F.text, col: C.t2 });
    g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, 250, y - 14, 600, 40, 10); g.fill();
    g.fillStyle = i ? 'rgba(255,255,255,.55)' : C.or; rr(g, 250, y - 14, 600 * v, 40, 10); g.fill();
  });
  return c;
}
function pChip() {
  const c = cv(640, 150), g = c.getContext('2d');
  g.fillStyle = 'rgba(24,25,30,.95)'; rr(g, 0, 0, 640, 150, 75); g.fill();
  g.strokeStyle = 'rgba(255,77,0,.7)'; g.lineWidth = 3; rr(g, 1.5, 1.5, 637, 147, 73); g.stroke();
  txt(g, '10 000+', 56, 98, { w: 700, size: 58, col: C.or, track: -0.02 });
  txt(g, 'рынков', 330, 96, { w: 500, size: 40, fam: F.text, col: C.t1 });
  return c;
}

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  scene.environment = env;
  const or = new THREE.Color(C.or);
  const panels = [];
  const mk = (c, x, y, z, ry, rx = 0, thick = 0.09) => {
    const w = c.width / PX, h = c.height / PX;
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, thick, 5, Math.min(0.17, h / 2 - 0.01)),
      new THREE.MeshPhysicalMaterial({ color: '#101115', roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.6 }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, toneMapped: false }));
    face.material.color = new THREE.Color(0.9, 0.9, 0.92); face.position.z = thick / 2 + 0.002;
    grp.add(body, face); grp.position.set(x, y, z); grp.rotation.set(rx, ry, 0); scene.add(grp); panels.push(grp);
    return grp;
  };
  mk(pStats(), 9.6, 1.5, -8.2, -0.42, 0.02);
  mk(pScreener(), 5.15, 0.55, -2.6, -0.34);
  const main = mk(pMarket(), -0.1, 0.25, 0, 0.12);
  mk(pTicket(), 3.75, -1.1, 2.1, -0.26);
  mk(pChip(), -5.3, -0.55, 1.4, 0.32, 0, 0.12);

  // свет: оранжевая контровая подсветка + холодный верх
  const rim = new THREE.DirectionalLight(or, 6); rim.position.set(0, 3, -10); scene.add(rim);
  const top = new THREE.DirectionalLight('#dfe4ff', 0.8); top.position.set(-4, 10, 6); scene.add(top);
  // оранжевое зарево за кластером
  const gc = cv(512, 512), gg = gc.getContext('2d'), rg = gg.createRadialGradient(256, 256, 0, 256, 256, 256);
  rg.addColorStop(0, 'rgba(255,90,20,.85)'); rg.addColorStop(0.35, 'rgba(255,77,0,.28)'); rg.addColorStop(1, 'rgba(255,77,0,0)');
  gg.fillStyle = rg; gg.fillRect(0, 0, 512, 512);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(26, 15), new THREE.MeshBasicMaterial({ map: tex(gc, renderer), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.75 }));
  glow.position.set(0.5, 0.2, -8.5); scene.add(glow);
  // тонкие световые линии в глубине (как разделители секций сайта)
  for (let i = 0; i < 7; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(0.06 + (i === 3 ? 0.1 : 0)), toneMapped: false }));
    l.position.set(0, -2.6 + i * 1.35, -11); scene.add(l);
  }
  // пол: отражение панелей
  const refl = new THREE.Group();
  panels.forEach((p) => { const q = p.clone(); q.traverse((m) => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.1; } }); refl.add(q); });
  refl.scale.y = -1; refl.position.y = 2 * FLOOR; scene.add(refl);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { or: { value: or } },
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 wp; uniform vec3 or;
      void main(){ float d = length(wp.xz - vec2(0.5, -1.5)); vec3 c = vec3(0.01, 0.011, 0.013) + or * exp(-d * 0.28) * 0.07;
        float a = mix(0.72, 0.97, smoothstep(2.0, 16.0, d)); gl_FragColor = vec4(c, a); }` }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; scene.add(floor);
  // пыль
  const R = rng(3), n = 500, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([(R() - 0.5) * 30, FLOOR + R() * 9, -10 + R() * 14], i * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.03, color: new THREE.Color('#ffb48a').multiplyScalar(0.8), transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })));

  camera.position.set(-4.6, 2.6, 15.2); camera.lookAt(-0.9, -0.15, 0);
  const focus = camera.position.distanceTo(main.position);
  return {
    post: { focus, aperture: 330, maxBlur: 14, bloom: [0.75, 0.55, 0.92], vig: 0.55, ca: 1.0, exposure: 1.0 },
    overlay(ctx, t, board) {
      watermark(ctx);
      section(ctx, '03 / Терминал');
      txt(ctx, 'Меньше рутины.', 72, 226, { w: 700, size: 70, col: C.t1, track: -0.03 });
      txt(ctx, 'Больше контроля', 72, 304, { w: 700, size: 70, col: C.or, track: -0.03 });
      subs(ctx, ['Рынки,', 'скринер', 'и', 'аналитика', '—', 'в', 'одном', 'окне'], 1);
      grain(ctx, 0.06);
      if (board) tag(ctx, 'СТИЛЬ 3 · ТЕРМИНАЛ');
    },
  };
}

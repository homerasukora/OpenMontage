// «Экран» слоя «Сигнал»: группа, привязанная к камере. Доска за ним уходит в темноту и расфокус,
// а здесь показывается визуализация того, о чём говорит голос.
// Единицы экрана: кадр 16 × 9 (x −8…8, y −4.5…4.5). Ниже SAFE_Y — зона субтитров и логотипа, туда графика не заходит.
import * as Wd from './world.js';
import { THREE } from './world.js';
import { C, rng, text, measure } from './brand.js';
import * as T from './tex.js';

export const SAFE_Y = -1.85;            // нижняя граница графики (≈ 762 px из 1080)
export const SD = 8;                    // расстояние экрана от камеры (мир)
export let STG = null;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

export function initStage() { STG = new THREE.Group(); STG.name = 'stage'; Wd.B.add(STG); return STG; }
// каждый кадр: экран перед камерой, лёгкий наклон для параллакса между слоями
export function placeStage(sway = [0, 0]) {
  const cam = Wd.camera, d = new THREE.Vector3(); cam.getWorldDirection(d);
  STG.position.copy(cam.position).addScaledVector(d, SD);
  STG.quaternion.copy(cam.quaternion);
  STG.rotateY(sway[0]); STG.rotateX(sway[1]);
  STG.scale.setScalar((2 * SD * Math.tan((cam.fov * Math.PI) / 360)) / 9);
  STG.updateMatrixWorld(true);
}
export function sgrp(name) { const g = new THREE.Group(); g.name = name; STG.add(g); return g; }

// ── надписи ────────────────────────────────────────────────
export function sword(parent, parts, h, x, y, { anchor = [0.5, 0], tint = 1, f, w = 500, ls = 0, z = 0 } = {}) {
  const m = Wd.labelMesh(T.label(parts, f ? { f, w, ls } : { w, ls }), { h, anchor, tint, parent });
  m.position.set(x, y, z); m.name = parts.map((p) => p[0]).join(''); return m;
}
// надпись, которую можно менять (счётчики): перерисовка холста только при смене строки
export function dynWord(parent, h, x, y, { anchor = [0.5, 0], tint = 1, f = 'Bebas Neue', w = 400, maxChars = 12, col = C.t1, approx = false } = {}) {
  const size = 160, pad = size * 0.35, cw = Math.ceil(size * 0.62 * maxChars + pad * 2 + (approx ? size : 0)), ch = Math.ceil(size * 1.3 + pad * 2);
  const c = T.canvas(cw, ch), g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = true; tex.anisotropy = 8;
  const k = h / size, geo = new THREE.PlaneGeometry(cw * k, ch * k);
  const m = new THREE.Mesh(geo, Wd.flatMat(tex, { tint })); m.renderOrder = 10; parent.add(m);
  const base = pad + size * 0.98; let last = null;
  m.set = (s, color = col) => {
    const key = s + color; if (key === last) return; last = key;
    g.clearRect(0, 0, cw, ch);
    const o = { size, w, f }, tw = measure(g, s, o) + (approx ? size * 0.62 : 0);
    let x0 = anchor[0] === 0 ? pad : anchor[0] === 1 ? cw - pad - tw : (cw - tw) / 2;
    if (approx) { T.approx(g, x0 + size * 0.02, base - size * 0.34, size * 0.9, color); x0 += size * 0.62; }
    text(g, s, x0, base, { ...o, color });
    tex.needsUpdate = true;
  };
  // привязка: x — по anchor[0] (лево/центр/право холста), y — базовая линия + доля высоты прописных
  const offY = (base - ch / 2) * k - 0.7 * h * anchor[1];
  m.setY = (yy) => { m.position.y = yy + offY; };
  m.position.set(x - (anchor[0] - 0.5) * cw * k, y + offY, 0);
  m.name = 'dyn';
  return m;
}
export function plane(parent, w, h, col, k = 1, { x = 0, y = 0, z = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), transparent: true, depthWrite: false }));
  m.position.set(x, y, z); m.renderOrder = 9; parent.add(m); return m;
}
export function dot(parent, x, y, r, col, k = 1, z = 0) { return Wd.disc(V(x, y, z), r, col, { k, parent }); }
export function glow(parent, x, y, s, col, a = 0.6, z = -0.05) { const m = Wd.halo(V(x, y, z), s, col, { a, parent }); m.userData.noSafe = true; return m; }
export function cvMesh(parent, cv, w, { x = 0, y = 0, z = 0, tint = 1, order = 9 } = {}) {
  const m = Wd.canvasMesh(cv, w, { parent, tint, order }); m.position.set(x, y, z); return m;
}
// сетка-подложка экрана (как на сайте): исключена из проверки зоны субтитров
export function stageGrid(parent) {
  const c = T.canvas(1600, 900), g = c.getContext('2d');
  g.fillStyle = 'rgba(236,237,241,.09)';
  for (let x = 0; x <= 1600; x += 100) g.fillRect(x - 1, 0, 2, 900);
  for (let y = 0; y <= 900; y += 100) g.fillRect(0, y - 1, 1600, 2);
  // гаснет к краям
  g.globalCompositeOperation = 'destination-in';
  const rg = g.createRadialGradient(800, 380, 100, 800, 420, 820); rg.addColorStop(0, '#000'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 1600, 900);
  const m = cvMesh(parent, c, 17.6, { y: 0, z: -1.2, order: 2 }); m.userData.noSafe = true; return m;
}

// ── силуэт в профиль (смотрит вправо), контровой фиолетовый свет по лицу ──
export function profileCv() {
  const w = 820, h = 1000, c = T.canvas(w, h), g = c.getContext('2d');
  const P = [[30, 1000], [52, 860], [160, 768], [262, 708], [282, 628], [252, 548], [238, 430], [262, 300], [338, 214], [450, 192], [552, 228], [606, 300], [622, 372],
    [608, 410], [632, 456], [672, 512], [646, 540], [640, 560], [652, 584], [634, 604], [642, 640], [616, 676], [560, 694], [518, 704], [510, 764], [566, 806], [706, 862], [770, 1000]];
  const path = (dx = 0, dy = 0) => {
    g.beginPath(); const n = P.length, p = (i) => P[(i + n) % n];
    g.moveTo(p(0)[0] + dx, p(0)[1] + dy);
    for (let i = 0; i < n; i++) {
      const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
      g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6 + dx, p1[1] + (p2[1] - p0[1]) / 6 + dy, p2[0] - (p3[0] - p1[0]) / 6 + dx, p2[1] - (p3[1] - p1[1]) / 6 + dy, p2[0] + dx, p2[1] + dy);
    }
    g.closePath();
  };
  // свечение контура
  g.save(); g.filter = 'blur(26px)'; g.fillStyle = 'rgba(161,147,255,.55)'; path(14, 0); g.fill(); g.restore();
  // контровая кромка: фиолетовый силуэт, поверх — тёмный со сдвигом назад
  g.fillStyle = '#b9afff'; path(0, 0); g.fill();
  const gr = g.createLinearGradient(200, 0, 700, 0); gr.addColorStop(0, '#0c0d11'); gr.addColorStop(1, '#16171f');
  g.fillStyle = gr; path(-11, 3); g.fill();
  // низ бюста растворяется
  g.globalCompositeOperation = 'destination-out';
  const fg = g.createLinearGradient(0, 760, 0, 1000); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fg; g.fillRect(0, 740, w, 260);
  return c;
}
// мелкий силуэт для «сообщества» (тот же профиль, уменьшенный)
export function personCv(col = '#26272d', rim = '#ff4d00') {
  const w = 300, h = 360, c = T.canvas(w, h), g = c.getContext('2d');
  g.fillStyle = rim; g.beginPath(); g.ellipse(152, 120, 62, 74, 0, 0, 6.283); g.fill();
  g.beginPath(); g.moveTo(44, 360); g.bezierCurveTo(48, 240, 100, 214, 152, 214); g.bezierCurveTo(206, 214, 258, 240, 262, 360); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(147, 122, 60, 72, 0, 0, 6.283); g.fill();
  g.beginPath(); g.moveTo(40, 362); g.bezierCurveTo(44, 244, 96, 218, 147, 218); g.bezierCurveTo(200, 218, 252, 244, 256, 362); g.closePath(); g.fill();
  return c;
}

// ── игральная карта (3D): туз пик ─────────────────────────
export function cardMesh(parent, h = 3.1) {
  const W = 500, H = 700;
  const face = T.canvas(W, H), g = face.getContext('2d');
  g.fillStyle = '#f4f4f7'; g.beginPath(); g.roundRect(0, 0, W, H, 36); g.fill();
  g.strokeStyle = 'rgba(34,35,42,.16)'; g.lineWidth = 4; g.beginPath(); g.roundRect(22, 22, W - 44, H - 44, 24); g.stroke();
  const corner = () => { text(g, 'A', 56, 130, { size: 96, w: 600, color: '#1b1c22' }); T.spade(g, 82, 186, 58, '#1b1c22'); };
  corner(); g.save(); g.translate(W, H); g.rotate(Math.PI); corner(); g.restore();
  T.spade(g, W / 2, H / 2 + 6, 250, '#1b1c22');
  const back = T.canvas(W, H), b = back.getContext('2d');
  b.fillStyle = '#16151f'; b.beginPath(); b.roundRect(0, 0, W, H, 36); b.fill();
  b.strokeStyle = 'rgba(161,147,255,.55)'; b.lineWidth = 5; b.beginPath(); b.roundRect(26, 26, W - 52, H - 52, 22); b.stroke();
  b.strokeStyle = 'rgba(161,147,255,.18)'; b.lineWidth = 3;
  for (let i = -H; i < W + H; i += 34) { b.beginPath(); b.moveTo(i, 40); b.lineTo(i + H, 40 + H); b.stroke(); b.beginPath(); b.moveTo(i + H, 40); b.lineTo(i, 40 + H); b.stroke(); }
  const tx = (cv) => { const t = Wd.canvasTex(cv, true); return t; };
  const w = (h * W) / H;
  const edge = new THREE.MeshStandardMaterial({ color: '#d9d9e2', roughness: 0.6 });
  const mats = [edge, edge, edge, edge, new THREE.MeshStandardMaterial({ map: tx(face), roughness: 0.42, transparent: true }), new THREE.MeshStandardMaterial({ map: tx(back), roughness: 0.42, transparent: true })];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.025), mats); m.renderOrder = 9; m.name = 'ace';
  parent.add(m); return m;
}

// ── иконки правил (линии, фирменный фиолетовый) ──────────────
export function ruleIcon(i) {
  const n = 320, c = T.canvas(n, n), g = c.getContext('2d'), L = 'rgba(167,169,180,.9)', S = C.sig;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const ln = (x1, y1, x2, y2, col, w = 10) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  if (i === 0) { // своя оценка vs цена рынка
    ln(40, 200, 280, 200, L, 8); ln(84, 150, 84, 250, L, 12); ln(210, 140, 210, 260, S, 16);
    g.fillStyle = 'rgba(161,147,255,.28)'; g.fillRect(90, 188, 114, 24);
  } else if (i === 1) { // документ под лупой
    g.strokeStyle = L; g.lineWidth = 9; g.beginPath(); g.roundRect(60, 40, 160, 210, 16); g.stroke();
    [90, 125, 160].forEach((y) => ln(92, y, 188, y, L, 8));
    g.strokeStyle = S; g.lineWidth = 16; g.beginPath(); g.arc(196, 196, 58, 0, 6.283); g.stroke(); ln(238, 238, 284, 284, S, 20);
  } else if (i === 2) { // ранний вход на оси времени
    ln(30, 210, 290, 210, L, 8); ln(286, 150, 286, 270, L, 8);
    g.fillStyle = S; g.beginPath(); g.arc(78, 210, 26, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(167,169,180,.55)'; [[190, 186], [215, 230], [236, 196], [252, 226], [262, 182], [228, 172]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 10, 0, 6.283); g.fill(); });
  } else { // ставка ниже своей границы
    g.setLineDash([18, 16]); ln(40, 92, 280, 92, L, 8); g.setLineDash([]);
    g.fillStyle = S; g.beginPath(); g.roundRect(118, 136, 84, 144, 10); g.fill();
    ln(40, 280, 280, 280, L, 8);
  }
  return c;
}
// цифра правила в кружке
export function numCv(k) {
  const n = 200, c = T.canvas(n, n), g = c.getContext('2d');
  g.strokeStyle = C.sig; g.lineWidth = 8; g.beginPath(); g.arc(100, 100, 88, 0, 6.283); g.stroke();
  text(g, String(k), 100, 136, { size: 104, w: 500, color: C.t1, align: 'center' });
  return c;
}
// «лента новостей»: строки-заголовки без содержания
export function newsCv(seed = 3) {
  const w = 900, h = 740, c = T.canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  for (let y = 30, i = 0; y < h - 60; i++) {
    const hot = i % 5 === 2;
    g.fillStyle = 'rgba(236,237,241,.07)'; g.beginPath(); g.roundRect(0, y, w, 150, 18); g.fill();
    g.fillStyle = hot ? 'rgba(161,147,255,.95)' : 'rgba(236,237,241,.5)'; g.beginPath(); g.arc(46, y + 48, 10, 0, 6.283); g.fill();
    g.fillStyle = hot ? 'rgba(236,237,241,.85)' : 'rgba(236,237,241,.42)';
    g.beginPath(); g.roundRect(80, y + 34, 380 + r() * 380, 26, 13); g.fill();
    g.fillStyle = 'rgba(236,237,241,.18)'; g.beginPath(); g.roundRect(80, y + 86, 220 + r() * 300, 18, 9); g.fill();
    y += 180;
  }
  return c;
}
// циферблат суток с сектором сна
export function dayCv(hours = 4.5) {
  const n = 640, c = T.canvas(n, n), g = c.getContext('2d'), cx = n / 2, r = 250;
  g.strokeStyle = 'rgba(236,237,241,.2)'; g.lineWidth = 12; g.beginPath(); g.arc(cx, cx, r, 0, 6.283); g.stroke();
  for (let h = 0; h < 24; h++) { const a = (h / 24) * 6.283 - Math.PI / 2; g.fillStyle = 'rgba(236,237,241,.4)'; g.beginPath(); g.arc(cx + Math.cos(a) * (r + 34), cx + Math.sin(a) * (r + 34), h % 6 ? 4 : 8, 0, 6.283); g.fill(); }
  return c;
}
export function sectorCv(hours = 4.5) {
  const n = 640, c = T.canvas(n, n), g = c.getContext('2d'), cx = n / 2, r = 250;
  g.strokeStyle = C.sig; g.lineWidth = 40; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cx, r, -Math.PI / 2, -Math.PI / 2 + (hours / 24) * 6.283); g.stroke();
  return c;
}
// иконки сообщества: документ с выделенной строкой, календарь с датой, реплика «а если…?»
export function commIcon(i) {
  const n = 360, c = T.canvas(n, n), g = c.getContext('2d'), L = 'rgba(236,237,241,.55)';
  g.lineCap = 'round';
  if (i === 0) {
    g.fillStyle = 'rgba(236,237,241,.08)'; g.strokeStyle = L; g.lineWidth = 8; g.beginPath(); g.roundRect(80, 30, 200, 270, 18); g.fill(); g.stroke();
    g.fillStyle = 'rgba(236,237,241,.35)'; [70, 108, 184, 222, 260].forEach((y) => { g.beginPath(); g.roundRect(110, y, 140, 12, 6); g.fill(); });
    g.fillStyle = 'rgba(161,147,255,.9)'; g.beginPath(); g.roundRect(100, 138, 160, 30, 8); g.fill();
  } else if (i === 1) {
    g.strokeStyle = L; g.lineWidth = 8; g.beginPath(); g.roundRect(50, 50, 260, 240, 18); g.stroke();
    g.fillStyle = 'rgba(236,237,241,.28)';
    for (let k = 0; k < 20; k++) { const x = 76 + (k % 5) * 44, y = 96 + Math.floor(k / 5) * 46; if (k === 13) continue; g.beginPath(); g.roundRect(x, y, 30, 30, 6); g.fill(); }
    g.fillStyle = C.sig; g.beginPath(); g.roundRect(76 + 3 * 44, 96 + 2 * 46, 30, 30, 6); g.fill();
    g.strokeStyle = C.sig; g.lineWidth = 7; g.beginPath(); g.ellipse(76 + 3 * 44 + 15, 96 + 2 * 46 + 15, 34, 34, 0, 0, 6.283); g.stroke();
  } else {
    g.fillStyle = 'rgba(161,147,255,.16)'; g.strokeStyle = 'rgba(161,147,255,.9)'; g.lineWidth = 8;
    g.beginPath(); g.roundRect(30, 70, 300, 180, 40); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(90, 246); g.lineTo(70, 300); g.lineTo(140, 248); g.fillStyle = 'rgba(161,147,255,.9)'; g.fill();
    text(g, 'а если…?', 180, 182, { size: 56, w: 500, color: '#ecedf1', align: 'center' });
  }
  return c;
}
// штамп для экрана (тот же, что на доске)
export const stampCv = (label, o) => T.stamp(label, o);

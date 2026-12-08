// Оранжевый режим: хук «ЦЕНА = ВЕРОЯТНОСТЬ?» → «≈» → «РЫНОК ПРЕДСКАЗАНИЙ / prediction market» → тизер «25¢ = ?»;
// финал: знак Pulse Market (оригинальный PNG, перекрашен в чёрный) + объёмное «Pulse Market», линия пульса.
import { THREE, C, F, W, cv, tex, txt, rr, logoImg, textGeo, orangeSet, inkMat, pulseLine, section, lerp, seg, ramp, win, E as EZ, rng } from './fx.js';

export async function build({ E, cue, mus, HIDE, SC, wt }) {
  const { renderer } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.or);
  const camera = new THREE.PerspectiveCamera(26, W / 1080, 0.3, 200);
  orangeSet(scene, { shadow: [-18, 18, 12, -12] });
  const ink = inkMat();
  const white = new THREE.MeshLambertMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: 0.78 });

  // слово по буквам: каждая буква — свой меш (анимируется отдельно)
  function word(s, x, y, size, { mat = ink, depth = 0.55, weight = 'black' } = {}) {
    const g = new THREE.Group(), letters = [];
    for (const ch of s) {
      if (ch === ' ') { x += size * 0.26; continue; }
      const geo = textGeo(ch, { size, depth, bevel: 0.03, weight }); const m = new THREE.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true; m.userData.home = new THREE.Vector3(x, y, 0.75); m.position.copy(m.userData.home);
      g.add(m); letters.push(m); x += geo.userData.width + size * 0.03;
    }
    g.userData.letters = letters; g.userData.xEnd = x; scene.add(g); return g;
  }
  const t0 = wt('hook', 'Цена'), tV = wt('hook', 'вероятность'), tAlm = wt('hook', 'почти');
  const tOut = wt('hook', 'Что') - 0.15, tMk = wt('hook', 'рынок', 1), tPM = wt('hook', 'prediction'), tCena = wt('hook', 'цене');
  const tTease = wt('hook', 'Через'), tRead = wt('hook', 'прочитать');

  // A · «ЦЕНА =» / «ВЕРОЯТНОСТЬ?»
  const S1 = 2.45;
  const wCena = word('ЦЕНА', -10.2, 2.35, S1);
  const eq = word('=', wCena.userData.xEnd + S1 * 0.28, 2.35, S1);
  const ap = word('≈', wCena.userData.xEnd + S1 * 0.28, 2.35, S1);
  const wVer = word('ВЕРОЯТНОСТЬ?', -10.2, -0.65, S1);
  // B · «РЫНОК» / «ПРЕДСКАЗАНИЙ» + «prediction market» белым
  const S2 = 2.3;
  const wRyn = word('РЫНОК', -10.2, 2.9, S2);
  const wPred = word('ПРЕДСКАЗАНИЙ', -10.2, 0.05, S2);
  const wEng = word('prediction market', -10.05, -1.6, 0.78, { mat: white, depth: 0.22, weight: 'bold' });
  const line = pulseLine(scene, { x0: -10.2, x1: 11.5, xs: 6.6, y: -2.75, z: 0.4, amp: 0.95, wid: 0.85, r: 0.042, dash: null });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: '#ffffff' })); dash.castShadow = true; scene.add(dash);
  const nIdx = line.geometry.index.count;

  // C · тизер «25¢ = ?» — чёрная плашка справа сверху
  const tc = cv(900, 380), tg = tc.getContext('2d');
  tg.fillStyle = '#0B0B0C'; rr(tg, 0, 0, 900, 380, 70); tg.fill();
  const w25 = txt(tg, '25¢', 70, 262, { w: 800, size: 210, col: '#F2F3F5', track: -0.04 });
  txt(tg, '= ?', 70 + w25 + 40, 262, { w: 800, size: 210, col: C.or, track: -0.02 });
  const tmap = tex(tc, renderer);
  const teaser = new THREE.Mesh(new THREE.PlaneGeometry(9 * 0.62, 3.8 * 0.62), new THREE.MeshLambertMaterial({ map: tmap, transparent: true, alphaTest: 0.5, emissive: '#ffffff', emissiveMap: tmap, emissiveIntensity: 0.9 }));
  teaser.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tmap, alphaTest: 0.5 });
  teaser.castShadow = true; scene.add(teaser);

  // финал: знак + «Pulse» чёрным + «Market» белым, линия пульса
  const fin = new THREE.Group(); scene.add(fin);
  const L = logoImg(), lc = cv(L.width * 4, L.height * 4), lg = lc.getContext('2d');
  lg.drawImage(L, 0, 0, lc.width, lc.height); lg.globalCompositeOperation = 'source-in'; lg.fillStyle = C.ink; lg.fillRect(0, 0, lc.width, lc.height);
  const lt = tex(lc, renderer), hL = 2.6, wL = hL * L.width / L.height;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(wL, hL), new THREE.MeshBasicMaterial({ map: lt, transparent: true, alphaTest: 0.5 }));
  mark.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lt, alphaTest: 0.5 });
  mark.castShadow = true;
  const fs = 2.35, gP = textGeo('Pulse', { size: fs, depth: 0.45, bevel: 0.03, weight: 'bold' }), gM = textGeo('Market', { size: fs, depth: 0.45, bevel: 0.03, weight: 'bold' });
  const P = new THREE.Mesh(gP, ink), M = new THREE.Mesh(gM, white); [P, M].forEach((m) => { m.castShadow = m.receiveShadow = true; });
  const tot = wL + 0.75 + gP.userData.width + 0.55 + gM.userData.width, fx0 = -tot / 2, yT = 0.2;
  mark.position.set(fx0 + wL / 2, yT + fs * 0.36, 0.9); P.position.set(fx0 + wL + 0.75, yT, 0.75); M.position.set(fx0 + wL + 0.75 + gP.userData.width + 0.55, yT, 0.75);
  fin.add(mark, P, M);
  const fline = pulseLine(fin, { x0: -16, x1: 16, xs: 3.4, y: -2.3, amp: 1.0, wid: 0.9, dash: null });
  const fdash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.13), new THREE.MeshBasicMaterial({ color: '#ffffff' })); fdash.castShadow = true; fin.add(fdash);
  const tF = wt('terminal', 'А') - 0.3;

  // буквы: влёт (из-за камеры, с поворотом) и вылет (вверх-вперёд)
  const R = rng(4);
  const rot = new Map();
  function enter(g, tA, { dur = 0.55, stag = 0.035, from = [0, -1.2, 6] } = {}, t) {
    g.userData.letters.forEach((m, i) => {
      if (!rot.has(m)) rot.set(m, [(R() - 0.5) * 1.2, (R() - 0.5) * 0.8, (R() - 0.5) * 0.6]);
      const u = EZ.out(seg(t, tA + i * stag, tA + i * stag + dur)), r = rot.get(m), h = m.userData.home;
      m.position.set(h.x + from[0] * (1 - u), h.y + from[1] * (1 - u), h.z + from[2] * (1 - u));
      m.rotation.set(r[0] * (1 - u), r[1] * (1 - u), r[2] * (1 - u));
      m.visible = u > 0.001;
    });
  }
  function leave(g, tA, t, { dur = 0.45, stag = 0.022 } = {}) {
    g.userData.letters.forEach((m, i) => {
      const u = EZ.inOut(seg(t, tA + i * stag, tA + i * stag + dur));
      if (u <= 0) return;
      m.position.y += u * 9; m.position.z += u * 4; m.rotation.x -= u * 0.9;
      m.visible = u < 0.999;
    });
  }

  // звук и субтитры
  [t0, tV].forEach((x) => cue(x, 'hit', 0.8));
  cue(tAlm, 'flip', 0.8); cue(tOut, 'whoosh', 0.6); cue(tMk - 0.1, 'hit', 0.9); cue(tPM, 'tick', 0.6); cue(tCena - 0.3, 'pulse', 0.8); cue(tTease, 'pop', 0.9);
  cue(tF + 0.1, 'hit', 0.9); cue(tF + 0.6, 'pulse', 0.8); cue(SC.terminal.end + 0.6, 'logo', 1);
  mus(0, 'intro'); mus(tMk, 'beat'); mus(tF, 'outro');
  HIDE.push([0, tOut - 0.05], [tOut, tPM + 0.75]);

  function frame(t) {
    const hook = t < 40;
    [wCena, eq, ap, wVer, wRyn, wPred, wEng, line, dash, teaser].forEach((o) => (o.visible = hook));
    fin.visible = !hook;
    if (hook) {
      enter(wCena, t0 - 0.1, {}, t); enter(eq, t0 + 0.15, {}, t); enter(wVer, tV - 0.15, { stag: 0.03 }, t);
      // «=» переворачивается в «≈» на слове «почти»
      const f = seg(t, tAlm - 0.05, tAlm + 0.4);
      eq.userData.letters.forEach((m) => { m.rotation.x = Math.min(1, f * 2) * Math.PI / 2; if (f > 0.5) m.visible = false; });
      ap.userData.letters.forEach((m) => { m.visible = f > 0.5; m.position.copy(m.userData.home); m.rotation.set((1 - Math.max(0, f * 2 - 1)) * -Math.PI / 2, 0, 0); });
      [wCena, eq, ap, wVer].forEach((g) => leave(g, tOut, t));
      enter(wRyn, tMk - 0.35, { from: [0, -1, 7] }, t); enter(wPred, tMk - 0.15, { stag: 0.028, from: [0, -1, 7] }, t);
      enter(wEng, tPM - 0.2, { stag: 0.012, dur: 0.4, from: [0, -0.4, 3] }, t);
      // линия пульса прорисовывается и по ней бежит белый штрих
      const ld = EZ.inOut(seg(t, tMk + 0.2, tMk + 1.6)); line.geometry.setDrawRange(0, Math.floor(nIdx * ld / 6) * 6); line.visible = ld > 0.01;
      const dx = lerp(-10.2, 11.5, ((t - tMk) * 0.12) % 1); dash.position.set(dx, -2.75, 0.43); dash.visible = ld > 0.99;
      // тизер
      const ta = EZ.back(seg(t, tTease - 0.1, tTease + 0.45));
      teaser.visible = ta > 0.01; teaser.position.set(6.6, 3.75 + (1 - ta) * 1.6, 1.0 + ta * 0.2); teaser.scale.setScalar(Math.max(0.01, ta));
      teaser.rotation.z = (1 - ta) * 0.25 + Math.sin(t * 1.3) * 0.01;
      const pulse = 1 + 0.06 * Math.max(0, Math.sin((t - tRead) * 6)) * seg(t, tRead, tRead + 0.2);
      teaser.scale.multiplyScalar(pulse);
      // камера: медленный наезд
      const k = seg(t, 0, 16);
      camera.position.set(-1.2 + k * 0.35, -0.1, 30.5 - k * 1.2); camera.lookAt(0.3 + k * 0.15, 0.4, 0);
    } else {
      const a = EZ.out(seg(t, tF, tF + 0.8));
      fin.position.set(0, 0, -4 * (1 - a));
      const fl = EZ.inOut(seg(t, tF + 0.3, tF + 1.5)); fline.geometry.setDrawRange(0, Math.floor(fline.geometry.index.count * fl / 6) * 6);
      fdash.position.set(lerp(-16, 16, ((t - tF) * 0.09) % 1), -2.3, 0.38); fdash.visible = fl > 0.99;
      const k = seg(t, tF, tF + 9);
      camera.position.set(-1.0 + k * 0.6, -0.4, 34 - k * 1.6); camera.lookAt(0, 0.1, 0);
    }
    return { focus: 30, aperture: 0, bloom: [0.1, 0.4, 1.6], vig: 0.22, ca: 0.6, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) {
    if (t < 40) section(ctx, '01 / Определение', { dark: true });
  }
  return { scene, camera, frame, overlay };
}

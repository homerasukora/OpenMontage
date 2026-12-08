// Сцена 12 · риски (тёмный режим): весь текст крупно и сразу, держится всю сцену (≈ 10 с), справа фигурка с плакатом «!».
// buildFinal — оранжевый финал: знак Pulse Market (оригинальный PNG, перекрашен в чёрный) + объёмное «Pulse Market», линия пульса.
import { THREE, C, F, W, cv, tex, txt, logoImg, textGeo, orangeSet, inkMat, pulseLine, lerp, seg, ramp, E as EZ } from './fx.js';
import { glossFloor, glowPlane } from '../styles/src/ui.js';
import { person } from './figures.js';

export async function build({ E, cue, mus, wt, SC, HIDE }) {
  const { renderer, env } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08090B'); scene.environment = env;
  const camera = new THREE.PerspectiveCamera(22, W / 1080, 0.3, 200);
  glowPlane(scene, renderer, { x: 3, y: 0.6, z: -9, w: 30, h: 16, opacity: 0.35 });
  const man = person(renderer); man.position.set(4.9, -3.3, -1.6); man.rotation.y = -0.18; scene.add(man);
  const manKey = new THREE.DirectionalLight('#ffffff', 2.0); manKey.position.set(9, 6, 9); manKey.target = man; scene.add(manKey);
  const manRim = new THREE.PointLight(C.or, 30, 9, 2); manRim.position.set(6.2, 1.5, -2.5); scene.add(manRim);
  glossFloor(scene, [man], { y: -3.3, center: [0, -1], warm: [3, -3] });
  const top = new THREE.DirectionalLight('#dfe4ff', 0.8); top.position.set(-4, 10, 6); scene.add(top);
  const s = SC.risk;
  const tR2 = wt('risk', 'Торговля'), tLoss = wt('risk', 'потери'), tNot = wt('risk', 'не');
  cue(s.start - 0.3, 'low', 0.9); cue(wt('risk', 'риском') - 0.1, 'flip', 0.7);
  mus(s.start - 0.4, 'risk');
  HIDE.push([s.start - 0.4, s.end + 0.6]);
  function frame(t) {
    const mIn = EZ.out(seg(t, s.start - 0.4, s.start + 0.5));
    man.scale.setScalar(0.92 * Math.max(0.002, mIn));
    const lift = EZ.back(seg(t, wt('risk', 'риском') - 0.2, wt('risk', 'риском') + 0.3));
    const wob = Math.sin((t - tLoss) * 9) * Math.exp(-Math.max(0, t - tLoss) * 1.6) * (t > tLoss ? 1 : 0) + Math.sin(t * 1.7) * 0.15;
    man.userData.update(lift, wob);
    const k = seg(t, s.start - 1, s.end + 1);
    camera.position.set(lerp(0.6, 0.2, k), 1.0, lerp(23.5, 22.5, k)); camera.lookAt(0, 0.3, 0);
    return { focus: 23, aperture: 0, bloom: [0.6, 0.55, 0.92], vig: 0.62, ca: 0.9, exposure: 0.85, tm: 0, lock: 1 };
  }
  function overlay(ctx, t) {
    const a = ramp(t, s.start - 0.4, 0.35);
    const L = [['Сравнение носит информационный', 64, 600, s.start], ['характер, условия площадок меняются.', 64, 600, s.start],
      ['Торговля связана с риском', 92, 800, tR2], ['потери вложенного.', 92, 800, tR2], ['Не является инвестиционной', 60, 500, tNot], ['рекомендацией.', 60, 500, tNot]];
    ctx.save(); ctx.globalAlpha *= a;
    const x = 200; let y = 270;
    ctx.fillStyle = C.or; ctx.fillRect(x - 60, y - 66, 10, 590);
    L.forEach(([str, size, w, ts], i) => {
      if (i === 2 || i === 4) y += 46;
      txt(ctx, str, x, y, { w, size, col: t >= ts - 0.1 ? C.t1 : C.t2, track: -0.02 });
      y += size * 1.12;
    });
    ctx.restore();
  }
  return { scene, camera, frame, overlay };
}

export async function buildFinal({ E, cue, mus, SC }) {
  const { renderer } = E;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.or);
  const camera = new THREE.PerspectiveCamera(26, W / 1080, 0.3, 200);
  orangeSet(scene, { shadow: [-18, 18, 12, -12] });
  const ink = inkMat();
  const white = new THREE.MeshLambertMaterial({ color: '#F2F3F5', emissive: '#F2F3F5', emissiveIntensity: 0.78 });
  const fin = new THREE.Group(); scene.add(fin);
  const L = logoImg(), lc = cv(L.width * 4, L.height * 4), lg = lc.getContext('2d');
  lg.drawImage(L, 0, 0, lc.width, lc.height); lg.globalCompositeOperation = 'source-in'; lg.fillStyle = C.ink; lg.fillRect(0, 0, lc.width, lc.height);
  const lt = tex(lc, renderer), hL = 2.6, wL = hL * L.width / L.height;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(wL, hL), new THREE.MeshBasicMaterial({ map: lt, transparent: true, alphaTest: 0.5 }));
  mark.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lt, alphaTest: 0.5 }); mark.castShadow = true;
  const fs = 2.35, gP = textGeo('Pulse', { size: fs, depth: 0.45, bevel: 0.03, weight: 'bold' }), gM = textGeo('Market', { size: fs, depth: 0.45, bevel: 0.03, weight: 'bold' });
  const P = new THREE.Mesh(gP, ink), M = new THREE.Mesh(gM, white); [P, M].forEach((m) => { m.castShadow = m.receiveShadow = true; });
  const tot = wL + 0.75 + gP.userData.width + 0.55 + gM.userData.width, fx0 = -tot / 2, yT = 0.2;
  mark.position.set(fx0 + wL / 2, yT + fs * 0.36, 0.9); P.position.set(fx0 + wL + 0.75, yT, 0.75); M.position.set(fx0 + wL + 0.75 + gP.userData.width + 0.55, yT, 0.75);
  fin.add(mark, P, M);
  const fline = pulseLine(fin, { x0: -16, x1: 16, xs: 3.4, y: -2.3, amp: 1.0, wid: 0.9, dash: null });
  const fdash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.13), new THREE.MeshBasicMaterial({ color: '#ffffff' })); fdash.castShadow = true; fin.add(fdash);
  const tF = SC.risk.end + 0.4;
  cue(tF + 0.1, 'hit', 0.9); cue(tF + 0.6, 'pulse', 0.8); cue(tF + 0.9, 'logo', 1);
  mus(tF, 'outro');
  function frame(t) {
    const a = EZ.out(seg(t, tF, tF + 0.8));
    fin.position.set(0, 0, -4 * (1 - a));
    const fl = EZ.inOut(seg(t, tF + 0.3, tF + 1.5)); fline.geometry.setDrawRange(0, Math.floor(fline.geometry.index.count * fl / 6) * 6);
    fdash.position.set(lerp(-16, 16, ((t - tF) * 0.09) % 1), -2.3, 0.38); fdash.visible = fl > 0.99;
    const k = seg(t, tF, tF + 9);
    camera.position.set(-1.0 + k * 0.6, -0.4, 34 - k * 1.6); camera.lookAt(0, 0.1, 0);
    return { focus: 30, aperture: 0, bloom: [0.1, 0.4, 1.6], vig: 0.22, ca: 0.6, tm: 0, lock: 1 };
  }
  return { scene, camera, frame, ink: true };
}

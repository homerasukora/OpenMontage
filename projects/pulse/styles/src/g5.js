// Кадр 5 · КОНТРАКТ — предметная съёмка: две чеканные монеты лежат на тёмном столе.
// «Да» — оранжевый анодированный металл, «Нет» — графит. Рельеф (bump), полированный рельеф / матовое поле (roughnessMap),
// рифлёное ребро. Над монетами — стеклянные UI-плашки (2.5D) с тонкой выноской вниз к монете.
import { THREE, C, F, cv, tex, txt, rr, rng, watermark, section, subs, grain } from './common.js';
import { toScreen } from './ui.js';

export const ENGINE = { bg: '#060607', fov: 28 };
const TAU = Math.PI * 2;

function arcText(g, s, cx, cy, r, size, col, fam) {
  g.save(); g.font = `600 ${size}px ${fam}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ls = size * 0.38, ws = [...s].map((ch) => g.measureText(ch).width + ls), tot = ws.reduce((a, b) => a + b, 0);
  let a = Math.PI / 2 + tot / r / 2;              // по нижней дуге, читается слева направо
  for (let i = 0; i < s.length; i++) { a -= ws[i] / 2 / r; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a - Math.PI / 2); g.fillText(s[i], 0, 0); g.restore(); a -= ws[i] / 2 / r; }
  g.restore();
}
// три карты одной монеты: цвет (лёгкая патина), рельеф (bump), шероховатость (поле матовое, рельеф полированный)
function faceMaps(big, arc) {
  const n = 1024, cx = n / 2, mk = () => { const c = cv(n, n); return [c, c.getContext('2d')]; };
  const [cc, cg] = mk(), [bc, bg] = mk(), [rc, rg] = mk();
  const R = rng(5);
  cg.fillStyle = '#b4b4b4'; cg.fillRect(0, 0, n, n);
  bg.fillStyle = '#5a5a5a'; bg.fillRect(0, 0, n, n);
  rg.fillStyle = '#b0b0b0'; rg.fillRect(0, 0, n, n);
  // матовое поле: мелкое зерно в шероховатости и цвете
  for (let i = 0; i < 26000; i++) { const x = R() * n, y = R() * n, v = R(); rg.fillStyle = `rgba(${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},.12)`; rg.fillRect(x, y, 2, 2); cg.fillStyle = `rgba(0,0,0,${0.04 * v})`; cg.fillRect(x, y, 2, 2); }
  const all = (fn) => { fn(bg, '#ffffff'); fn(rg, '#1c1c1c'); fn(cg, '#ffffff'); };
  // приподнятый кант
  all((g, col) => { if (!col) return; g.strokeStyle = col; g.lineWidth = 46; g.beginPath(); g.arc(cx, cx, n * 0.47, 0, TAU); g.stroke(); });
  // тонкое кольцо и бусины
  all((g, col) => { if (!col) return; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(cx, cx, n * 0.415, 0, TAU); g.stroke(); });
  all((g, col) => { if (!col) return; g.fillStyle = col; for (let i = 0; i < 90; i++) { const q = (i / 90) * TAU; g.beginPath(); g.arc(cx + Math.cos(q) * n * 0.392, cx + Math.sin(q) * n * 0.392, 4.5, 0, TAU); g.fill(); } });
  // номинал и надпись по дуге
  all((g, col) => { if (!col) return; txt(g, big, cx, cx + 120, { w: 800, size: 360, col, align: 'center', track: -0.04 }); });
  all((g, col) => { if (!col) return; arcText(g, arc, cx, cx, n * 0.335, 46, col, F.disp); });
  // свет поверх: размытый рельеф даёт мягкие фаски
  bg.filter = 'blur(2px)'; bg.drawImage(bc, 0, 0); bg.filter = 'none';
  return [cc, bc, rc];
}
function ridges() { const c = cv(2048, 16), g = c.getContext('2d'); for (let x = 0; x < 2048; x += 6) { g.fillStyle = (x / 6) % 2 ? '#ffffff' : '#3a3a3a'; g.fillRect(x, 0, 6, 16); } return c; }

function coin(renderer, env, big, arc, color, { rough = 1, envI = 1.1 } = {}) {
  const [cc, bc, rc] = faceMaps(big, arc);
  const map = tex(cc, renderer), bump = tex(bc, renderer, false), rm = tex(rc, renderer, false);
  const rt = tex(ridges(), renderer, false); rt.wrapS = THREE.RepeatWrapping;
  const face = new THREE.MeshPhysicalMaterial({ color, map, bumpMap: bump, bumpScale: 4.5, roughness: rough, roughnessMap: rm, metalness: 1, envMap: env, envMapIntensity: envI, clearcoat: 0.25, clearcoatRoughness: 0.2 });
  const side = new THREE.MeshPhysicalMaterial({ color, bumpMap: rt, bumpScale: 2.5, roughness: 0.32, metalness: 1, envMap: env, envMapIntensity: envI });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.24, 192, 1), [side, face, face]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// стеклянная плашка: «● ДА   54¢ → $1»
function chipCanvas(label, now, end, hot) {
  const w = 900, h = 190, c = cv(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(34,35,41,.86)'); gr.addColorStop(1, 'rgba(18,19,23,.86)');
  g.fillStyle = gr; rr(g, 4, 4, w - 8, h - 8, 40); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 3; rr(g, 5.5, 5.5, w - 11, h - 11, 38); g.stroke();
  const hl = g.createLinearGradient(0, 0, w, 0); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(0.5, hot ? 'rgba(255,120,50,.9)' : 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(90, 5, w - 180, 3);
  g.fillStyle = hot ? C.or : C.t3; g.beginPath(); g.arc(64, h / 2, 13, 0, TAU); g.fill();
  txt(g, label, 96, h / 2 + 17, { w: 500, size: 50, fam: F.mono, col: hot ? C.or : C.t2 });
  const wE = txt(g, end, w - 52, h / 2 + 24, { w: 800, size: 74, col: hot ? C.t1 : C.t2, align: 'right', track: -0.02 });
  const wA = txt(g, '→', w - 52 - wE - 22, h / 2 + 16, { w: 500, size: 50, fam: F.text, col: C.t3, align: 'right' });
  txt(g, now, w - 52 - wE - 22 - wA - 22, h / 2 + 18, { w: 600, size: 54, fam: F.text, col: C.t2, align: 'right' });
  return c;
}

export async function build(E) {
  const { scene, camera, renderer, env } = E;
  const or = new THREE.Color(C.or);
  // стол: тёмный камень с мелким зерном и мягким лаком
  const tc = cv(2048, 2048), tg = tc.getContext('2d'), R = rng(11);
  tg.fillStyle = '#7d7d7d'; tg.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 900; i++) { const x = R() * 2048, y = R() * 2048, r = 20 + R() * 120, v = R() > 0.5 ? 255 : 0; const gg = tg.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(${v},${v},${v},.05)`); gg.addColorStop(1, `rgba(${v},${v},${v},0)`); tg.fillStyle = gg; tg.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 160000; i++) { const v = R(); tg.fillStyle = `rgba(${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${0.05 + R() * 0.05})`; tg.fillRect(R() * 2048, R() * 2048, 1 + R() * 2, 1 + R() * 2); }
  const trm = tex(tc, renderer, false); trm.wrapS = trm.wrapT = THREE.RepeatWrapping; trm.repeat.set(3, 3);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshPhysicalMaterial({ color: '#1A1B1F', map: trm, roughness: 0.55, roughnessMap: trm, bumpMap: trm, bumpScale: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.5, envMap: env, envMapIntensity: 0.08 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

  const T = 0.24;
  const yes = coin(renderer, env, '$1', 'ЕСЛИ «ДА»', '#F24A06', { envI: 1.35 });
  const no = coin(renderer, env, '$0', 'ЕСЛИ «НЕТ»', '#34363C', { envI: 0.9 });
  yes.position.set(-2.4, T / 2, 0.3); yes.rotation.set(0.0, Math.PI / 2 + 0.16, 0.0);
  no.position.set(2.6, T / 2, -1.0); no.rotation.set(0.0, Math.PI / 2 - 0.12, 0.0);
  scene.add(yes, no);
  // контактные тени: тёмное размытое пятно прямо под ребром
  const ac = cv(256, 256), ag = ac.getContext('2d'), agr = ag.createRadialGradient(128, 128, 60, 128, 128, 128);
  agr.addColorStop(0, 'rgba(0,0,0,.95)'); agr.addColorStop(0.55, 'rgba(0,0,0,.6)'); agr.addColorStop(1, 'rgba(0,0,0,0)'); ag.fillStyle = agr; ag.fillRect(0, 0, 256, 256);
  const at = tex(ac, renderer);
  for (const k of [yes, no]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: at, transparent: true, depthWrite: false })); a.rotation.x = -Math.PI / 2; a.position.set(k.position.x + 0.25, 0.004, k.position.z + 0.15); scene.add(a); }

  // свет: большой софтбокс сверху-слева, оранжевая скользящая контра сзади-справа, холодная заливка
  const key = new THREE.SpotLight('#fff4ea', 640, 40, 0.6, 1.0, 2); key.position.set(-11, 9, 5); key.target.position.set(0, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 10; key.shadow.blurSamples = 24; key.shadow.bias = -0.0004; scene.add(key, key.target);
  const rim = new THREE.SpotLight(or, 200, 30, 0.4, 0.8, 2); rim.position.set(10, 1.6, -6); rim.target.position.set(0, 0, 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight('#aab6ff', 0.35); fill.position.set(3, 6, 12); scene.add(fill);
  // мягкое оранжевое пятно на столе за монетами
  const sc = cv(512, 512), sg = sc.getContext('2d'), rgd = sg.createRadialGradient(256, 256, 0, 256, 256, 256);
  rgd.addColorStop(0, 'rgba(255,90,20,.55)'); rgd.addColorStop(1, 'rgba(255,77,0,0)'); sg.fillStyle = rgd; sg.fillRect(0, 0, 512, 512);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshBasicMaterial({ map: tex(sc, renderer), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.1 }));
  spot.rotation.x = -Math.PI / 2; spot.position.set(2.5, 0.005, -5.5); scene.add(spot);

  camera.position.set(-0.5, 13.4, 13.8); camera.lookAt(0.1, 0.5, 1.0);
  // плашки: висят над монетами, всегда лицом к камере, выноска вниз к канту
  const chip = (c, at, hot) => {
    const w = 3.3, h = w * c.height / c.width;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c, renderer), transparent: true, alphaTest: 0.01, toneMapped: false }));
    m.position.copy(at); m.quaternion.copy(camera.quaternion); scene.add(m);
    return m;
  };
  const cY = chip(chipCanvas('ДА', '54¢', '$1', true), new THREE.Vector3(-2.4, 1.85, -1.55), true);
  const cN = chip(chipCanvas('НЕТ', '46¢', '$0', false), new THREE.Vector3(2.6, 1.85, -2.85), false);
  const lineM = (hot) => new THREE.MeshBasicMaterial({ color: hot ? or.clone().multiplyScalar(2.2) : new THREE.Color(0.5, 0.5, 0.55), toneMapped: false, transparent: true, opacity: hot ? 1 : 0.6 });
  [[cY, yes, true], [cN, no, false]].forEach(([c, k, hot]) => {
    const a = c.position.clone().add(new THREE.Vector3(0, -0.36, 0)), b = new THREE.Vector3(k.position.x, T + 0.02, k.position.z - 1.55);
    const l = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 8, 0.012, 6, false), lineM(hot)); scene.add(l);
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), lineM(hot)); d.position.copy(b); scene.add(d);
  });

  const focus = camera.position.distanceTo(new THREE.Vector3(-1.2, 0.3, -0.4));
  return {
    post: { focus, aperture: 420, maxBlur: 14, bloom: [0.45, 0.5, 0.95], vig: 0.62, ca: 0.8, exposure: 1.0, tm: 0, lock: 1 },
    overlay(ctx) {
      watermark(ctx); section(ctx, '05 / Контракт');
      subs(ctx, ['В', 'конце', 'контракт', 'стоит', '$1', 'или', '$0'], 4);
      grain(ctx, 0.06);
    },
  };
}

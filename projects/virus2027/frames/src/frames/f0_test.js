// smoke test of the kit: two cards, pins, a thread, one Signal label, captions + lockup
import { THREE } from '../world.js';
import * as T from '../tex.js';
import { C, finish, text } from '../brand.js';
export default async function ({ out, gl, Wd }) {
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const a = Wd.card(T.card(700, 480, (g, w, h) => { text(g, 'CLASSIFIED', 40, 90, { size: 80, color: C.ink }); T.ghostLines(g, 40, 140, 600, 8, 2); }), { x: -2, y: 0.4, rot: 0.04, seed: 2 });
  const b = Wd.card(T.card(520, 640, (g) => { text(g, '01.01.2027', 40, 110, { size: 90, color: '#c23b00' }); T.ghostLines(g, 40, 160, 440, 10, 5); }), { x: 2.2, y: -0.2, rot: -0.06, seed: 3 });
  const p1 = a.at(350, 30, 0.02), p2 = b.at(260, 30, 0.02);
  Wd.pin(p1, { seed: 1 }); Wd.pin(p2, { seed: 2 });
  Wd.thread(Wd.pinTop(p1), Wd.pinTop(p2), { sag: 0.3 });
  Wd.key.position.set(0.5, 2.5, 9); Wd.key.target.position.set(0, 0, 0); Wd.key.angle = 0.45;
  Wd.updateShadows([a, b]);
  Wd.lookFrom(V(0, 0.2, 0), [0.4, -0.8, 9.5], 32);
  const m = Wd.labelMesh(T.label([['2027', C.sig]], { size: 200 }), { h: 0.9, tint: 1.0 }); m.position.set(0, 2.2, 2);
  Wd.render({ focus: Wd.depthOf(V(0, 0, 0)), aperture: 220, bloom: [0.7, 0.5, 1.0] });
  finish(out, gl, { caption: 'SOMETHING IS COMING IN 2027', active: 4 });
}

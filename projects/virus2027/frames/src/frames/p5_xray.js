// p5_xray — X-RAY, vertical 9:16 (TikTok). Same scene as v5_xray, recomposed: map fills the frame, big lens upper-middle,
// labels below the lens, captions + V-mark by finish().
import { build } from './v5_xray.js';
export const CFG916 = { target: [0.75, 0.35], off: [0.35, -3.6, 7.6], fov: 31, L: [0.8, 1.0, 0.9], R: 0.7, ca: 2.25, d1: [-40, 120], len: 470, fs: 30, vs: 64, af: 14, ka: 0.3, sp: 0.2,
  caption: 'LOOK CLOSER', active: 1 };
export default (ctx) => build(ctx, CFG916);

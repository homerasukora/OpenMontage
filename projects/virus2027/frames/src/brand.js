// VIRUS2027 — brand kit for 16:9 (1920×1080) code-drawn frames.
// Tokens come from virus-token.xyz (styles): near-black graphite, grain, one signal colour — orange.
// Fonts from the site: Bebas Neue (display), Manrope (text); IBM Plex Mono (data / labels), Courier Prime (typewritten dossier).
export const W = 1920, H = 1080;
export const C = {
  void: '#050506', black: '#08090c', deep: '#080a0f', bg: '#0f1013', panel: '#17181c', card: '#26272d',
  t1: '#f2f2f4', t2: '#a1a1aa', t3: '#6c6d75', dim: '#4a4b52',
  sig: '#ff4d00', sig2: '#ff6a26', hot: '#ff3b1f', ember: '#c23b00',
  paper: '#e6dfd2', ink: '#1d1b19',
  line: 'rgba(255,255,255,.09)', line2: 'rgba(255,255,255,.16)',
};
export const HEAD = 'Bebas Neue', SANS = 'Manrope', MONO = 'IBM Plex Mono', TYPE = 'Courier Prime';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const E = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  out5: (t) => 1 - Math.pow(1 - t, 5),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};
export function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export const font = (w, s, f = HEAD) => `${w} ${s}px "${f}"`;

export function text(ctx, s, x, y, o = {}) {
  ctx.save();
  ctx.font = font(o.w || 400, o.size || 48, o.f || HEAD);
  ctx.fillStyle = o.color || C.t1;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'alphabetic';
  ctx.letterSpacing = o.ls ? `${o.ls}px` : '0px';
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur || 30; }
  ctx.fillText(s, x, y);
  ctx.restore();
}
export function measure(ctx, s, o = {}) {
  ctx.save(); ctx.font = font(o.w || 400, o.size || 48, o.f || HEAD); ctx.letterSpacing = o.ls ? `${o.ls}px` : '0px';
  const m = ctx.measureText(s).width; ctx.restore(); return m;
}

// ── official raster assets from virus-token.xyz (never recoloured or redrawn) ──
const imgOf = (src) => { const i = new Image(); i.src = src; return i; };
export const IMG = {
  vmark: imgOf('assets/v-mark.png'),         // paper-textured V (1254²)
  vira: imgOf('assets/mascot.png'),          // Vira standing (1254²)
  viraThink: imgOf('assets/mascot-think.png'),
  coin: imgOf('assets/coin.png'),
};
export async function ready() {
  await Promise.all(Object.values(IMG).map((i) => i.decode()));
  const loads = [];
  for (const [f, ws] of [[HEAD, [400]], [SANS, [400, 500, 600, 700, 800]], [MONO, [400, 500, 600]], [TYPE, [400, 700]]])
    for (const w of ws) loads.push(document.fonts.load(`${w} 40px "${f}"`, 'Ab2027'));
  await Promise.all(loads);
}

// ── grain (site overlay) ─────────────────────────────────────
let grainCv = null;
export function grain(ctx, frame = 0, amt = 0.07) {
  if (!grainCv) {
    grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 384;
    const g = grainCv.getContext('2d'), id = g.createImageData(384, 384), r = rng(7);
    for (let i = 0; i < id.data.length; i += 4) { const v = (r() * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0);
  }
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = amt;
  const r = rng(frame * 31 + 3), ox = -(r() * 384) | 0, oy = -(r() * 384) | 0;
  for (let y = oy; y < H; y += 384) for (let x = ox; x < W; x += 384) ctx.drawImage(grainCv, x, y);
  ctx.restore();
}

// ── lockup: V-mark + VIRUS2027 (Bebas Neue), as in the site header / og-image ──
export function lockup(ctx, cx, cy, s = 1, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  const m = 40 * s, size = 30 * s, ls = size * 0.08;
  const tw = measure(ctx, 'VIRUS2027', { size, ls }) - ls;
  const total = m + 12 * s + tw, x0 = cx - total / 2;
  ctx.drawImage(IMG.vmark, x0, cy - m / 2, m, m);
  text(ctx, 'VIRUS', x0 + m + 12 * s, cy + size * 0.36, { size, ls, color: C.t1 });
  const wv = measure(ctx, 'VIRUS', { size, ls });
  text(ctx, '2027', x0 + m + 12 * s + wv, cy + size * 0.36, { size, ls, color: C.sig });
  ctx.restore();
}

// ── bottom of a 16:9 frame: captions (one line), lockup below ──
export const SUB_Y = 902;   // caption baseline
export const LOGO_Y = 968;  // lockup centre (bottom ≈ 990 → 90 px safe margin)
export const SAFE_PX = 760; // graphics stay above this while captions are on
export function band(ctx, a = 1) {
  const g = ctx.createLinearGradient(0, 620, 0, H);
  g.addColorStop(0, 'rgba(5,5,6,0)'); g.addColorStop(0.5, `rgba(5,5,6,${0.5 * a})`); g.addColorStop(1, `rgba(5,5,6,${0.8 * a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 620, W, H - 620);
}
// str — phrase; active — index of the spoken word (signal colour); Bebas Neue, uppercase
export function captions(ctx, str, active = -1, o = {}) {
  const size = o.size || 66, yb = o.y || SUB_Y;
  const words = str.split(' ');
  ctx.save(); ctx.font = font(400, size, HEAD); ctx.letterSpacing = `${size * 0.03}px`;
  const sp = ctx.measureText(' ').width * 1.15;
  const ws = words.map((w) => ctx.measureText(w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let x = W / 2 - tot / 2;
  words.forEach((wd, i) => {
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 3;
    ctx.fillStyle = i === active ? C.sig : C.t1;
    ctx.fillText(wd, x, yb); x += ws[i] + sp;
  });
  ctx.restore();
}
// the usual finish of a frame: GL image → band → captions → lockup → grain
export function finish(out, gl, { caption = null, active = -1, logo = true, grainAmt = 0.075, frame = 3, bandA = 1 } = {}) {
  out.drawImage(gl, 0, 0, W, H);
  if (caption) band(out, bandA);
  if (caption) captions(out, caption, active);
  if (logo) lockup(out, W / 2, LOGO_Y, 1, 0.92);
  grain(out, frame, grainAmt);
}

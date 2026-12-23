'use strict';
// People, built as solid models (solid.js) from the same pieces the clothes shop sells: hat, coat, scarf, legs, boots and an extra.
// They turn to any heading and have a pose for everything you can do. Every picture is made once and kept.
const FOOT = [24, 48], FRAME = [49, 56], TURNS_KEPT = 24, frames = new WeakMap(), dressed = new WeakMap();
const px = (p, x, y, w, h, c) => { p.fillStyle = c; p.fillRect(x, y, w, h); };
const sketch = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function limb(p, x0, y0, x1, y1, w, c) {                 // a thick pixel line
  const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) px(p, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, c);
}
function outline(c, ink) {                               // a dark edge around whatever is painted
  const p = c.getContext('2d'), { width: w, height: h } = c, img = p.getImageData(0, 0, w, h), a = img.data, solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = a[i * 4 + 3] > 120;
  p.fillStyle = ink;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!solid[y * w + x] && ((x && solid[y * w + x - 1]) || (x < w - 1 && solid[y * w + x + 1]) || (y && solid[y * w + x - w]) || (y < h - 1 && solid[y * w + x + w]))) p.fillRect(x, y, 1, 1);
}

const GOLD = ['#8f5a22', '#d0912f', '#ffd86b', '#fff6cf'], IRON = ['#3c4460', '#6b7492', '#a3aec8', '#e6ecfa'], WHITE = ['#8fa3c8', '#bfd0ea', '#eef4ff', '#ffffff'], TIMBER = ['#4a2a22', '#74452c', '#a86c40', '#d49a60'], LINEN = '#f7efe2';
// Patterns: y is height on the body, a the angle around it, 0 in front. They give a colour, null for a hole, or nothing for the plain cloth.
const PATTERNS = {
  stripes: c => (x, y) => ((y % 3) + 3) % 3 < 1.4 ? c : 0,
  wide: c => (x, y) => ((y % 5) + 5) % 5 < 2.5 ? c : 0,
  upright: c => (x, y, z, a) => Math.cos(a * 9) > .2 ? c : 0,
  swirl: c => (x, y, z, a) => Math.sin(a * 2 + y * 1.4) > .15 ? c : 0,
  dots: c => (x, y, z, a) => Math.cos(a * 6 + (Math.round(y / 2.6) % 2) * Math.PI) > .5 && Math.cos(y / 2.6 * Math.PI * 2) > .1 ? c : 0,
  tartan: (c, d = LINEN) => (x, y, z, a) => { const h = ((y % 4) + 4) % 4 < 1.2, v = Math.cos(a * 6) > .6; return h && v ? d : h || v ? c : 0; },
  knit: (c, d = c) => (x, y, z, a) => { const r = ((y % 6) + 6) % 6; return r < 1 ? d : r > 2 && r < 5 && Math.cos(a * 7 + (r > 3 && r < 4 ? Math.PI : 0)) > .35 ? c : 0; },
  stars: (c = '#ffe98f') => (x, y, z, a) => noise(Math.floor(a * 3.4 + 40), Math.floor(y * .75 + 20)) > .78 ? c : 0,
  patch: c => (x, y, z, a) => noise(Math.floor(a * 1.7 + 20), Math.floor(y / 2.6 + 20)) > .55 ? c : 0,
  icing: (c = '#ffffff') => (x, y, z, a) => Math.abs(((y % 4) + 4) % 4 - 2 - Math.sin(a * 6) * .8) < .55 ? c : 0,
  puff: c => (x, y) => ((y % 2.8) + 2.8) % 2.8 < .7 ? c : 0,
  half: c => x => x > 0 ? c : 0,
};
const blend = (c, to, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - t) + parseInt(to.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const skinTones = c => [blend(c, '#5a2430', .38), blend(c, '#8a3a40', .16), blend(c, '#ffe2c0', .1), blend(c, '#fff0dc', .38)];      // faces stay warm, even in the shade of a hat
const cloth = (v, more) => typeof v === 'string' ? { c: v, ...more } : v || null;
function dressUp(l) {                                    // a look can name plain colours; here each becomes a piece of clothing
  if (dressed.has(l)) return dressed.get(l);
  const trim = l.trim || LINEN, plain = typeof l.hat === 'string', hat = !plain ? l.hat : { top: { shape: 'top', c: '#2b3558', t: l.scarf }, chef: { shape: 'chef', c: '#ffffff' }, bun: { shape: 'bun', c: l.hair } }[l.hat] || { shape: 'pom', c: l.hat, t: trim };
  const v = { skin: skinTones(l.skin), hair: l.hair || '#5b3a30', beard: l.beard, apron: l.apron, bag: l.bag, child: l.child, hat, coat: cloth(l.coat, { t: trim }), scarf: cloth(l.scarf), legs: cloth(l.legs || '#3b3a5e'), boots: cloth(l.boots || '#5a3a40'), extra: l.extra || null };
  dressed.set(l, v); return v;
}

/* ---------- hats: h is the middle of the head, which is about 5 wide ---------- */
const HATS = {
  pom(o, { dome, ring, ball }) { dome(); ring(1.5, 4.9, 1.2, o.t); ball(0, 6.6, 0, 2, o.pom || o.t); },
  peak(o, { dome, ring, plate }) { dome(); for (const y of [4, 5]) plate(y, 5.6, 1, o.c, -.3); ring(2, 4.9, 1, o.t); plate(1.6, 4.4, .7, '#1c2240', 2.8); },      // for railway people
  beanie(o, { dome, ring }) { dome(); ring(1.7, 4.8, 1.35, o.t); },
  santa(o, { dome, ring, ball, rod }) { dome(); ring(1.5, 4.9, 1.4, o.t); rod([0, 3.6, 0], [2, 7.4, -1.6], 3.6, 2.2); rod([2, 7.4, -1.6], [5.6, 5, -2.6], 2.1, 1.1); ball(6.2, 3.6, -2.8, 1.8, o.t); },
  elf(o, { dome, ring, ball, rod }) { dome(); ring(1.4, 4.9, 1.1, o.t); rod([0, 3.4, 0], [0, 10.6, -1.4], 3.9, .9); ball(0, 11.4, -1.6, 1.25, GOLD); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .5; ball(Math.sin(a) * 5.4, .6, Math.cos(a) * 5.4, .8, GOLD); } },
  top(o, { rod, plate }) { plate(2.4, 6.6, .8, o.c); rod([0, 4, 0], [0, 9.6, 0], 4, 4.3, o.c, y => y > 11 ? null : 0); plate(10.2, 4.1, .7, o.c); for (const y of [3.7, 4.5]) plate(y, 4.35, .55, o.t); },
  beret(o, { plate, ball, rod }) { for (const [y, r] of [[2.2, 4.9], [3.2, 5.8], [4.1, 5.6]]) plate(y, r, 1.1, o.c, -.8); rod([0, 5, -.8], [.3, 6.6, -.6], .6, .5); },
  flaps(o, { dome, ring, ball, rod }) { dome(); ring(1.8, 4.8, 1.5, o.t); for (const s of [-1, 1]) { rod([s * 5, .6, -.4], [s * 5, -3.2, .2], 1.7, 1.3, o.c); rod([s * 5, -4.4, .4], [s * 4.8, -7.4, 1], .5, .5, o.t); } ball(0, 5.6, 0, 1, o.t); },
  muffs(o, { ball, arch }) { arch(5.6, .7, o.t); for (const s of [-1, 1]) { ball(s * 5.4, -.4, 0, 2.2); ball(s * 6.4, -.4, 0, 1.3, o.t); } },
  cowboy(o, { plate, rod, ring }) { ring(2.6, 7, .75, o.c, 1.8); plate(2.2, 6, .8, o.c); rod([-1.3, 4, 0], [-1.6, 6.6, 0], 3.4, 2.6); rod([1.3, 4, 0], [1.6, 6.6, 0], 3.4, 2.6); ring(3.4, 4, .8, o.t); },
  chef(o, { plate, ball }) { for (const y of [1.8, 2.8, 3.8]) plate(y, 4.6, .8, '#dfeaf7'); ball(0, 6.8, 0, 4.4, WHITE); for (let i = 0; i < 6; i++) ball(Math.sin(i) * 3.5, 6.6, Math.cos(i) * 3.5, 2.5, WHITE); },
  bun(o, { ball }) { ball(0, 5.8, -1.4, 2.9); ball(1, 7, .2, .6, '#ffffff'); },
  lamp(o, { dome, plate, ball, rod }) { dome(); plate(1.8, 5.9, .7, o.c); rod([0, 4, 4.4], [0, 4, 5.4], 1.9, 1.7, IRON); ball(0, 4, 6.2, 1.3, ['#ffd86b', '#fff0a8', '#fffbe0', '#ffffff']); },
  antlers(o, { arch, rod, ball }) { arch(5.3, .8, o.t); for (const s of [-1, 1]) { rod([s * 2.4, 4.6, 0], [s * 5.4, 9.2, 0], .95, .75); rod([s * 5.4, 9.2, 0], [s * 6, 13, .4], .75, .6); rod([s * 4.4, 7.6, 0], [s * 3, 10.6, .4], .7, .55); rod([s * 5.6, 9.8, 0], [s * 8.4, 11, 0], .7, .55); ball(s * 2.2, 4.8, 1, .9, GOLD); } },
  bucket(o, { plate, rod, arch }) { plate(2.2, 5.6, .8, o.c); rod([0, 3.6, 0], [0, 8, 0], 4.7, 3.7, o.c, y => y > 9.4 ? null : 0); plate(9, 3.6, .7, o.t); },
  wizard(o, { plate, rod, ball }) { plate(2.1, 7.2, .8, o.c); rod([0, 3, 0], [0, 9, -.4], 4.4, 2.2); rod([0, 9, -.4], [2.4, 13, -1.8], 2.1, .7); for (const y of [3.4, 4.2]) plate(y, 4.3, .6, o.t); ball(0, 4, 4.5, 1, GOLD); },
  wreath(o, { ball }) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ball(Math.sin(a) * 4.9, 2.5 + (i % 2) * .7, Math.cos(a) * 4.9, 1.5); if (i % 3 === 0) ball(Math.sin(a) * 6, 3.3, Math.cos(a) * 6, .8, o.t); } },
  candles(o, { ball, rod }) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ball(Math.sin(a) * 4.7, 2.7, Math.cos(a) * 4.7, 1.3); if (i % 4 === 1 || i % 8 === 4) { const x = Math.sin(a) * 4.7, z = Math.cos(a) * 4.7; rod([x, 4, z], [x, 7.6, z], .85, .85, o.t); ball(x, 9.2, z, .95, ['#ff9a3c', '#ffc75c', '#ffe98f', '#ffffff']); } } },
  crown(o, { ring, rod, ball }) { for (const y of [2.6, 3.6]) ring(y, 4.7, .8, o.c); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.sin(a) * 4.8, z = Math.cos(a) * 4.8; rod([x, 4, z], [x * 1.08, 7, z * 1.08], 1, .55); ball(x * 1.1, 7.6, z * 1.1, .75, i % 2 ? o.t : WHITE); } },
  fir(o, { plate, rod, ball }) { plate(2, 5.4, .8, '#f3f8ff'); for (const [y, r] of [[3.4, 4.8], [6.4, 3.9], [9.2, 2.9]]) rod([0, y, 0], [0, y + 2.8, 0], r, r * .45); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 4.7 - i * .32; ball(Math.sin(a) * r, 3.2 + i * .9, Math.cos(a) * r, .8, ['#e8483f', GOLD, '#67b3cf'][i % 3]); } ball(0, 13, 0, 1.4, GOLD); },
  gift(o, { rod, ball }) { for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j += 6) { rod([i * 1.25, 3, j * 1.25], [i * 1.25, 8.4, j * 1.25], .9, .9, i ? o.c : o.t); rod([j * 1.25, 3, i * 1.25], [j * 1.25, 8.4, i * 1.25], .9, .9, i ? o.c : o.t); } for (let i = -3; i <= 3; i++) rod([i * 1.25, 8.6, -3.8], [i * 1.25, 8.6, 3.8], .9, .9, i ? o.c : o.t); for (const s of [-1, 1]) { rod([0, 9.8, 0], [s * 2.6, 11.2, 0], .8, 1.3, o.t); } },
  bear(o, { dome, ring, ball }) { dome(); ring(1.5, 4.9, 1.2, o.c); for (const s of [-1, 1]) { ball(s * 3.8, 5, .2, 2); ball(s * 3.9, 5.1, 1.4, 1.1, o.t); } },
  halo(o, { ring, rod }) { ring(8, 4, .7, o.c); rod([0, 4.6, -3.6], [0, 7.8, -4], .4, .4, IRON); },
};

/* ---------- extras ---------- */
const EXTRAS = {
  glasses(o, { hook, rod, HY }) { for (const s of [-1, 1]) { hook([s * 2.3, HY - .3, 5.6], 1.9, .55, o.c); rod([s * 4.4, HY - .1, 4.2], [s * 5.8, HY, -.4], .5, .5, o.c); } rod([-.5, HY, 6], [.5, HY, 6], .5, .5, o.c); },
  shades(o, { rod, HY }) { for (const s of [-1, 1]) { rod([s * 1.5, HY - .4, 5.6], [s * 3.1, HY - .4, 5], 1.5, 1.4, o.c); rod([s * 4.4, HY - .1, 4.2], [s * 5.8, HY, -.4], .5, .5, o.c); } rod([-1, HY, 6], [1, HY, 6], .6, .6, o.c); },
  nose(o, { ball, HY }) { ball([0, HY - 1.7, 6], 1.4, o.c); },
  pack(o, { ball, rod, T }) { rod([-1.4, T - 5, -5.2], [-1.4, T - 1.4, -5], 2.3, 2, o.c); rod([1.4, T - 5, -5.2], [1.4, T - 1.4, -5], 2.3, 2, o.c); rod([-2, T, -4.8], [2, T, -4.8], 1.2, 1.2, o.t); ball([0, T - 4.6, -7.4], .9, GOLD); for (const s of [-1, 1]) rod([s * 2.8, T, 3], [s * 3, T - 4.4, 3.8], .6, .6, o.t); },
  sack(o, { ball, rod, T }) { ball([0, T - 3.4, -7], 4.4, o.c); ball([0, T - 5, -7], 4.2, o.c); rod([0, T, -6.4], [1.2, T + 2.4, -5.4], 1.6, 2.2, o.c); ball([.6, T + .8, -6], 1.7, o.t); },
  cape(o, { rod, T, flow }) { for (let i = -4; i <= 4; i++) rod([i * .85, T + .6, -2.8 + Math.abs(i) * .5], [i * 1.35, 3.6 + flow * .7, -4.6 + Math.abs(i) * .35 - flow], 1, 1.3, o.c, o.pat); ball2(rod, [0, T + .6, 3.6], GOLD); },
  wings(o, { rod, T, flap }) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = .95 - i * .42 + flap * .18; rod([s * 1.2, T - 1.6, -4], [s * (1.2 + Math.cos(a) * (9 - i * .9)), T - 1.6 + Math.sin(a) * (9 - i), -5.4], 1, 1.15 - i * .08, o.c, o.pat); } },
  fairy(o, { rod, T, flap }) { for (const s of [-1, 1]) { rod([s, T - 1, -4], [s * (5.4 + flap), T + 4, -5.4], 1, 2.9, o.c); rod([s, T - 3, -4], [s * (4.6 + flap), T - 5.6, -5.2], .9, 2.1, o.t); } },
  bulbs(o, { ball, T }) { for (let i = 0; i < 26; i++) { const a = i * .68, y = T - .8 - i * .27, r = 4.7 + (T - y) * .12, at = [Math.sin(a) * (r + .5), y, Math.cos(a) * (r - .6)]; ball(at, .55, '#1f4a3a'); if (i % 2) ball([at[0] * 1.1, y - .5, at[2] * 1.1], .95, ['#ff5f52', GOLD, '#67d6ff', '#8ff08a'][(i >> 1) % 4]); } },
  balloon(o, { rod, ball, T, HY }) { rod([5.8, T - 6, .6], [7.2, HY + 9, -1], .3, .3, LINEN); ball([7.4, HY + 13, -1], 4, o.c); ball([7.3, HY + 9, -1], .8, o.c); },
  tail(o, { rod, flap }) { rod([0, 7.6, -3.6], [flap, 7, -7.4], 1.3, 2.3, o.c); rod([flap, 7, -7.4], [flap * 2, 10.6, -10], 2.3, 1.4, o.c); rod([flap * 2, 10.8, -10.2], [flap * 2.2, 12.4, -10.6], 1.3, .7, o.t); },
  sash(o, { rod, T }) { for (const z of [1, -1]) for (let i = 0; i <= 8; i++) { const f = i / 8, x = -3.6 + f * 7.4; ball2(rod, [x, T - .2 - f * 6.4, z * (3.7 - Math.abs(f - .5) * 1.4) + z * .35], o.c, 1.05); } ball2(rod, [-.2, T - 3, 4.6], GOLD, 1.3); },
  teddy(o, { ball, T }) { const z = -6.4; ball([0, T - 3.6, z], 2.7, o.c); ball([0, T + .6, z], 2.3, o.c); for (const s of [-1, 1]) { ball([s * 1.8, T + 2.5, z], 1, o.c); ball([s * 2.7, T - 2, z + .6], 1.2, o.c); ball([s * 1.7, T - 6, z - .6], 1.3, o.c); } ball([0, T, z - 2], 1.1, LINEN); ball([0, T - 1.6, z - 2], .9, '#d2433f'); },
};
const ball2 = (rod, at, c, r = 1) => rod(at, at, r, r, c);

function person3(l, { pose, k, carry, only, mouth }) {          // every part of someone, in one pose
  const v = dressUp(l), list = [], marks = [], turn = k / 8 * Math.PI * 2, run = pose === 'run', going = run || pose === 'walk' || pose === 'push', seated = pose === 'sit' || pose === 'ride';
  const low = pose === 'crouch' ? 2.6 : seated ? 3 : 0, rise = going ? Math.abs(Math.cos(turn)) * (run ? 1.7 : .8) : 0, breath = pose === 'idle' && k % 2 ? .45 : 0, up = rise - low, lean = run ? .16 : pose === 'push' ? .3 : pose === 'crouch' ? .34 : 0;
  const flow = going ? run ? 4 : 2 : 0, flap = going ? Math.sin(turn * 2) : breath * 2, T = 14.4, HY = 20.9 + (v.child ? .2 : 0), headSize = v.child ? 6.1 : 5.6;
  let part = '';
  const L = ([x, y, z]) => [x, y + up, z + Math.max(0, y - 7) * lean], shown = () => !only || only === part;
  const put = (a, b, r0, r1, c, pat) => { if (shown()) list.push([a, b, r0, r1, c, pat && ((x, y, z) => pat(x, y - up, z - Math.max(0, y - up - 7) * lean, Math.atan2(x, z)))]); };
  const rod = (a, b, r0, r1, c, pat) => put(L(a), L(b), r0, r1, c, pat), ball = (a, r, c, pat) => rod(a, a, r, r, c, pat);
  const hoop = (y, r, t, c, wave = 0, z = 0, pat) => { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, b = a + Math.PI / 10; rod([Math.sin(a) * r, y + Math.abs(Math.sin(a)) * wave, Math.cos(a) * r + z], [Math.sin(b) * r, y + Math.abs(Math.sin(b)) * wave, Math.cos(b) * r + z], t, t, c, pat); } };
  const hook = ([x, y, z], r, t, c) => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ball([x + Math.sin(a) * r, y + Math.cos(a) * r, z - Math.abs(x + Math.sin(a) * r) * .12], t, c); } };
  const pat = o => o.pat && PATTERNS[o.pat](o.p, o.q);

  /* legs and boots */
  const boot = v.boots, tall = boot.style === 'tall' ? 5.6 : boot.style === 'low' ? 2.2 : 3.6;
  for (const s of [-1, 1]) {
    const a = turn + (s > 0 ? 0 : Math.PI), swing = going ? Math.sin(a) * (run ? 5 : 3.2) : 0, lift = going ? Math.max(0, Math.cos(a)) * (run ? 4 : 2.2) : 0;
    const hip = [s * 2.1, 8 + up, 0], foot = seated ? [s * 2.4, pose === 'ride' ? 3 : 1.6, 5.6] : [s * 2.2, 1.6 + lift, swing - (run ? lift * .5 : 0)], knee = seated ? [s * 2.5, 5.6, 4.4] : [s * 2.2, (hip[1] + foot[1]) / 2, (hip[2] + foot[2]) / 2 + lift * .5 + low * .9];
    part = 'legs'; const lp = pat(v.legs), wide = v.legs.style === 'baggy' ? .45 : 0;
    put(hip, knee, 2 + wide, 1.8 + wide, v.legs.c, lp && ((x, y, z) => lp(x, y, z, Math.atan2(x - s * 2.2, z)))); put(knee, foot, 1.8 + wide, 1.55 + wide, v.legs.c, lp && ((x, y, z) => lp(x, y, z, Math.atan2(x - s * 2.2, z))));
    part = 'boots'; const f = tall / 7, shaft = [foot[0] + (knee[0] - foot[0]) * f, foot[1] + (knee[1] - foot[1]) * f, foot[2] + (knee[2] - foot[2]) * f], bp = pat(boot), toe = [foot[0] + s * .2, foot[1] - .1, foot[2] + 1.8];
    put(shaft, foot, 1.95, 1.85, boot.c, bp); put(foot, toe, 1.8, 1.65, boot.c, bp);
    if (boot.t) put(shaft, shaft, 2.25, 2.25, boot.t);
    if (boot.style === 'curl') { put(toe, [toe[0], toe[1] + 1.4, toe[2] + 2], 1.2, .7, boot.c, bp); put([toe[0], toe[1] + 2.6, toe[2] + 1.7], [toe[0], toe[1] + 2.6, toe[2] + 1.7], .95, .95, GOLD); }
    if (boot.style === 'skate') { put([foot[0], foot[1] - 1.5, foot[2] - 1.8], [toe[0], foot[1] - 1.5, toe[2] + 1.6], .5, .5, IRON); }
    if (boot.style === 'bunny') { for (const e of [-.6, .6]) put([toe[0] + e, toe[1] + 1.2, toe[2]], [toe[0] + e * 1.7, toe[1] + 3.6, toe[2] - 1.4], .7, .6, boot.c); put([toe[0], toe[1] + .3, toe[2] + 1.7], [toe[0], toe[1] + .3, toe[2] + 1.7], .5, .5, '#e07f83'); }
    if (boot.style === 'snow') put([foot[0], foot[1] - 1.3, foot[2] - 2.4], [toe[0], foot[1] - 1.3, toe[2] + 2.4], .9, 1.4, TIMBER);
  }

  /* coat: two round columns side by side, so nobody is a barrel */
  part = 'coat';
  const coat = v.coat, cp = pat(coat), hem = coat.style === 'long' && !seated ? 4.8 : coat.style === 'dress' && !seated ? 5 : 7.8, flare = coat.style === 'dress' ? 1.7 : coat.style === 'long' ? .8 : .35, puffy = coat.style === 'puffer' ? .45 : 0, sleeve = coat.sleeve || coat.c;
  for (const s of [-1, 1]) rod([s * 1.35, hem, 0], [s * 1.25, T - 1.2, 0], 3.35 + flare + puffy, 2.9 + puffy, coat.c, cp);
  if (coat.t && coat.style !== 'puffer') { const r = 3.35 + flare; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, e = (i + 1) / 18 * Math.PI * 2, at = q => [Math.sin(q) * (r + 1.15), hem - 1.6, Math.cos(q) * (r - .2)]; rod(at(a), at(e), .95, .95, coat.t); } }
  if (coat.style === 'santa') { for (const y of [9.6]) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, e = a + .36; rod([Math.sin(a) * 4.6, y, Math.cos(a) * 3.5], [Math.sin(e) * 4.6, y, Math.cos(e) * 3.5], .8, .8, '#2b2233'); } ball([0, 9.6, 4.1], 1.2, GOLD); rod([0, 12.6, 3.3], [0, 8, 3.9], .9, .9, coat.t); ball([0, 9.6, 4.3], 1.2, GOLD); }
  else if (coat.style === 'tux') { rod([0, 13, 2.3], [0, 9.4, 2.9], 1.5, .9, '#ffffff'); }
  else if (coat.style === 'coal') for (const y of [12.4, 10, 7.8]) ball([0, y, 3.5], .8, '#2b2233');
  else if (coat.style !== 'plain' && !v.apron) for (const y of [11.6, 9]) ball([.2, y, 3.2 + (12 - y) * .08], .65, coat.b || GOLD);
  if (v.apron) rod([0, 12.4, 1.7], [0, 7.6, 2.3], 2.2, 2.8, v.apron);
  if (v.bag) { rod([-4.6, 8, 1.2], [-4.6, 8, -1.8], 2.1, 2.1, v.bag); rod([-4.8, 9.6, 1.2], [-4.8, 9.6, -1.8], .8, .8, '#e0ad72'); rod([2.6, T, 2.2], [-4, 9.6, 2.6], .6, .6, v.bag); }

  /* arms: hands say what the pose is */
  const swing = Math.sin(turn), wob = k % 2, idleHand = s => [s * 5.9, 8.2 + breath, 1];
  const DIG = [[[1.6, 11, 5.4], [-.4, 13.4, 2.6], [.4, 1.6, 12]], [[1.6, 11.6, 6.4], [-.4, 13.6, 3], [.4, 3, 13.4]], [[2, 13.4, 6.4], [0, 12, 3], [.6, 16.4, 13]], [[3, 17, 2.4], [1, 14, 4.6], [3.6, 24, -5.4]]][k % 4];
  const hand = {
    walk: s => [s * 5.7, 8.4, -s * swing * 3.4 + .8], run: s => [s * 4.9, 10.6 - s * swing * 1.2, -s * swing * 5 + 2], push: s => [s * 3.4, 12.4, 6.6],
    pray: s => [s * .8, 13.4, 5.4], bless: s => [s * 8.4, 16.6, 4.6], play: s => [s * 4.4 + (k % 4 === (s > 0 ? 1 : 3) ? s * 1.6 : 0), 11.6 + (k % 2 === (s > 0 ? 0 : 1) ? .9 : 0), 6.8],
    cheer: s => [s * 7.6, 23.4 + (wob ? s : -s) * .9, 1.2], wave: s => s > 0 ? [7.4 + wob * 1.8, 22.6, 2] : idleHand(s), reach: s => s > 0 ? [4, 19, 8.6] : idleHand(s),
    throw: s => s > 0 ? [[5.4, 16, -5], [5, 21, -1], [3.4, 14, 7]][k % 3] : [-5, 11, 4], dig: s => s > 0 ? DIG[0] : DIG[1], crouch: s => [s * 3, 7 + wob * .8, 6.4], sit: s => [s * 4.6, 9, 4], ride: s => carry === 'up' ? [s * 7, 21.5, 0] : [s * 5, 9.6, 4.6],
  }[pose] || idleHand, hands = {};
  for (const s of [-1, 1]) {
    let to = hand(s);
    if (carry === 'book') to = [s * 2, 11, 5.4]; else if (carry && carry !== 'up' && s > 0 && !['cheer', 'wave'].includes(pose)) to = carry === 'pole' ? [5, 11.4, 8.4] : carry === 'lantern' ? [5.4, 11.4, 6] : [2.4, 10.6, 5]; else if (['cake', 'gift'].includes(carry)) to = [-2.4, 10.6, 5];
    const from = [s * 4, T - 1.4, 0], mid = [(from[0] + to[0]) / 2 + s * .7, (from[1] + to[1]) / 2 - .5, (from[2] + to[2]) / 2 - .5], wrist = [mid[0] + (to[0] - mid[0]) * .72, mid[1] + (to[1] - mid[1]) * .72, mid[2] + (to[2] - mid[2]) * .72]; hands[s] = to;
    part = 'coat'; rod(from, mid, 1.9 + puffy, 1.65 + puffy, sleeve, cp); rod(mid, wrist, 1.65 + puffy, 1.5 + puffy, sleeve, cp); if (coat.t) ball(wrist, 1.75, coat.t);
    part = 'scarf'; if (!only) ball(to, 1.7, v.scarf ? v.scarf.c : LINEN);
  }

  /* scarf */
  const sc = v.scarf, sp = sc && pat(sc);
  if (sc?.style === 'bow') { for (const s of [-1, 1]) rod([s * .4, T - .4, 4], [s * 2.8, T - .4, 3.6], .7, 1.5, sc.c, sp); ball([0, T - .4, 4.3], .9, sc.t || sc.c); }
  else if (sc?.style === 'bell') { hoop(T, 3.5, .8, sc.c); ball([0, T - 1.4, 4.2], 1.6, GOLD); }
  else if (sc) {
    hoop(T + .5, 3.1, 1.35, sc.c, 0, 0, sp);
    if (sc.style !== 'cowl') { const drift = Math.sin(turn * 2) * .8; if (going) { rod([-2.4, T + .4, -2.6], [-3, T - .6 + drift, -6 - flow * .6], 1.3, 1.2, sc.c, sp); if (run) rod([-3, T - .6 + drift, -8], [-3.2, T - 1 - drift, -11], 1.2, 1, sc.c, sp); } else rod([-2, T - .4, 3.2], [-2.3, T - 5.6, 4], 1.25, 1.25, sc.c, sp); if (sc.t) ball(going ? [-3.1, T - .8 - (run ? drift : 0), run ? -11.4 : -7.6] : [-2.3, T - 6.2, 4.1], 1.2, sc.t); }
    else hoop(T + 1.4, 3.3, 1.3, sc.c, 0, 0, sp);
  }

  /* head */
  part = 'head'; const bow = pose === 'pray' ? 1 : 0, c = [0, HY + breath * .6 - bow * 1.2, .2 + bow * 1.8], skin = v.skin, R = headSize, at = (x, y, z) => [x, c[1] + y, c[2] + z];
  ball(c, R, skin); for (const s of [-1, 1]) ball(at(s * (R - .1), -.8, -.2), 1, skin);
  ball(at(0, .1, -.25), R + .3, v.hair, (x, y, z) => { const h = y - c[1]; return h > 3 || z < c[2] - .9 || (Math.abs(x) > R - .9 && h > -.6 && z < c[2] + 1.2) ? h < -3.6 ? null : 0 : null; });
  ball(at(0, -1.7, R - .1), .75, skin);
  if (v.beard) { rod(at(-2, -3, 2.5), at(2, -3, 2.5), 2.1, 2.1, v.beard); rod(at(0, -4, 2.9), at(0, -5.6, 2.9), 2, 1.2, v.beard); }
  const face = (x, y, w, h, col, off = 0) => { if (shown()) marks.push([L([x, c[1] + y, c[2] + Math.sqrt(Math.max(1, R * R - x * x - y * y)) + off]), w, h, col]); };
  if (bow) { face(-2.1, -1, 2, .8, '#22142a'); face(2.1, -1, 2, .8, '#22142a'); } else { face(-2.1, .5, 1, 2, '#22142a'); face(2.1, .5, 1, 2, '#22142a'); } face(-3.5, -2, 1.4, .8, '#e2877a'); face(3.5, -2, 1.4, .8, '#e2877a'); if (mouth) face(0, -3.2, 1.6, 1.8, '#5a1f30'); else if (!v.beard) face(0, -3, 1, .6, '#a8505a');

  /* hat and extra */
  part = 'hat'; const o = v.hat;
  if (o) {
    const hp = pat(o), q = (x, y, z) => at(x, y + R - 4, z - .5);
    HATS[o.shape](o, {
      dome: () => ball(at(0, .5, -.4), R + .55, o.c, (x, y, z, a) => { const h = y - c[1]; return h < 2.6 ? null : hp ? hp(x, h, z, a) : 0; }),
      ring: (y, r, t, col = o.c, wave = 0) => hoop(c[1] + y + R - 4, r + (R - 5) * .6, t, col, wave, c[2] - .5), plate: (y, r, t, col = o.c, z = 0) => { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; rod(q(0, y, z), q(Math.sin(a) * r, y, Math.cos(a) * r + z), t, t, col); } },
      ball: (x, y, z, r, col = o.c) => ball(q(x, y, z), r, col), rod: (a, b, r0, r1, col = o.c, cut) => rod(q(...a), q(...b), r0, r1, col, cut ? (x, y) => cut(y - c[1]) : hp && ((x, y, z, w) => hp(x, y - c[1], z, w))),
      arch: (r, t, col) => { for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; ball(q(Math.sin(a) * r, Math.cos(a) * r - .2, 0), t, col); } },
    });
  }
  part = 'extra'; if (v.extra) EXTRAS[v.extra.shape]({ ...v.extra, pat: pat(v.extra) }, { rod, ball, hook, T, HY: c[1], flow, flap });

  /* things in hand */
  part = 'hand'; const [hx, hy, hz] = hands[1];
  if (pose === 'dig') { rod(DIG[1], DIG[2], .6, .6, TIMBER); const [x, y, z] = DIG[2]; for (const s of [-1, 0, 1]) rod([x + s * 1.3, y, z - .6], [x + s * 1.2, y - .4, z + 2.4], 1, .8, IRON); if (k % 4 > 1) ball([x, y + 1.2, z + .8], 2, WHITE); }
  if (pose === 'reach') { rod([hx, hy - 1, hz], [hx, hy + 5, hz + .6], .6, .6, TIMBER); ball([hx, hy + 7, hz + .7], 1.7, ['#e8683a', '#ff9a3c', '#ffd86b', '#fff6cf']); ball([hx, hy + 8.6 + wob * .5, hz + .7], 1, ['#ff9a3c', '#ffd86b', '#fff0a8', '#ffffff']); }
  if (pose === 'throw' && k % 3 < 2) ball([hx, hy + 1.6, hz], 1.9, WHITE);
  if (carry === 'lantern') { rod([hx, hy - 1, hz + .4], [hx, hy - 2.4, hz + .4], .4, .4, IRON); ball([hx, hy - 2.8, hz + .4], 1.3, '#4a3040'); rod([hx, hy - 4.2, hz + .4], [hx, hy - 5.4, hz + .4], 1.5, 1.5, ['#ffb43c', '#ffd86b', '#fff0a8', '#ffffff']); ball([hx, hy - 7.2, hz + .4], 1.2, '#4a3040'); }
  if (carry === 'candle' || carry === 'flame') { rod([hx, hy - .4, hz + .6], [hx, hy + 4, hz + .6], 1, 1, WHITE); if (carry === 'flame') { ball([hx, hy + 6.4, hz + .6], 2, ['#e8683a', '#ff9a3c', '#ffd86b', '#fff6cf']); ball([hx, hy + 8.8, hz + .6], 1.2, ['#ff9a3c', '#ffd86b', '#fff0a8', '#ffffff']); } }
  if (carry === 'pole') { rod([hx + .8, 2, hz], [hx + .8, 28, hz], .55, .55, TIMBER); ball([hx + .8, 29.6, hz], 1.5, ['#ff9a3c', '#ffd86b', '#fff0a8', '#ffffff']); }
  if (carry === 'book') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) rod([s * (.4 + i * .8), 10.4, 6 - i * .25], [s * (.4 + i * .8), 14, 7.2 - i * .25], .5, .5, i > 2 ? '#a8323f' : LINEN);
  if (carry === 'gift') { for (let i = -2; i <= 2; i++) rod([i * 1.1, 10.6, 6.8], [i * 1.1, 14.4, 6.8], 1.4, 1.4, i ? '#d2433f' : GOLD); for (const s of [-1, 1]) rod([0, 16, 6.8], [s * 1.8, 17, 6.8], .6, .9, GOLD); }
  if (carry === 'cake') { for (const [y, r, col] of [[10.6, 4.2, WHITE], [12.2, 3.2, '#e8a0a8'], [13.8, 3, WHITE]]) for (let i = 0; i < 12; i++) rod([0, y, 7.6], [Math.sin(i) * r, y, 7.6 + Math.cos(i) * r], .8, .8, col); for (const x of [-1.6, 0, 1.6]) { rod([x, 14.6, 7.6], [x, 16.6, 7.6], .45, .45, '#67d6ff'); ball([x, 17.6, 7.6], .6, GOLD); } }
  return { list, marks };
}

const VIEWS = { side: .38, down: Math.PI / 2 - .12, up: -Math.PI / 2 - .12 }, viewYaw = (view, flip) => view === 'side' && flip ? Math.PI - VIEWS.side : VIEWS[view];
// The picture for one moment.
function figureFrame(look, { view = 'down', flip = false, yaw = viewYaw(view, flip), pose = 'idle', k = 0, blink = false, carry = '', size = 1, only = '', mouth = false } = {}) {
  if (!frames.has(look)) frames.set(look, new Map());
  const step = ((Math.round(yaw / (Math.PI * 2) * TURNS_KEPT) % TURNS_KEPT) + TURNS_KEPT) % TURNS_KEPT, kept = frames.get(look), key = [step, pose, k, +blink, carry, size, only, mouth].join();
  if (!kept.has(key)) {
    const real = size * (look.child ? .86 : 1), { list, marks } = person3(look, { pose, k, carry, only, mouth });
    if (blink) for (const m of marks.slice(0, 2)) { m[2] = .7; m[0][1] -= .8; }
    if (kept.size > 500) kept.clear();
    kept.set(key, Solid.paint(list, { yaw: step / TURNS_KEPT * Math.PI * 2, size: real, half: Math.round(FOOT[0] * size), top: Math.round(FOOT[1] * size), low: Math.round((FRAME[1] - FOOT[1]) * size), rise: .3, ink: '#1c1630', marks }));
  }
  return kept.get(key);
}
function figure(p, x, b, look, options) { const s = options?.size || 1; p.drawImage(figureFrame(look, options), Math.round(x) - Math.round(FOOT[0] * s), Math.round(b) - Math.round(FOOT[1] * s)); }
const footShadow = (p, x, b, r = 6) => { p.globalAlpha = .3; disc(p, x - 1, b, r, '#1d2f5e', .34); p.globalAlpha = 1; };

// Which way someone faces while moving. The view is the nearest of side, up and down; the heading is exact.
function face(who, dx, dy) {
  if (Math.abs(dx) + Math.abs(dy) < .01) return;
  const across = Math.abs(dx) * (who.view === 'side' ? 1.35 : .8) > Math.abs(dy);
  who.view = across ? 'side' : dy < 0 ? 'up' : 'down'; who.heading = Math.atan2(dy, dx);
  if (Math.abs(dx) > .01) who.flip = dx < 0;
}
// People turn on their feet instead of snapping round. Standing still they show you a little more of their face.
function turned(who, view = who.view, flip = who.flip, moving = who.moving) {
  const rest = viewYaw(view, flip), to = moving && who.heading !== undefined ? who.heading : rest, dt = Math.min(.1, now - (who.turnedAt ?? now)); who.turnedAt = now;
  who.yaw ??= to; const d = Math.atan2(Math.sin(to - who.yaw), Math.cos(to - who.yaw)); who.yaw += settings.calm ? d : d * Math.min(1, dt * 13);
  return who.yaw;
}

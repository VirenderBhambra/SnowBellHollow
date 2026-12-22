'use strict';
// Snowbell Church: the building in the village, its yard, and the inside with its walls, arches, furniture and candles.
const ASHLAR = { light: '#aaa2b6', mid: '#867e98', dark: '#5d5676' }, NAVE = { light: '#a58c8c', mid: '#856c78', dark: '#574358' }, OAK = { light: '#9a6238', mid: '#744329', dark: '#482620' };
const GLASS = ['#3f74d0', '#c93a4a', '#f0b03c', '#3f9a6a', '#7f56c0', '#4fb0d8'], LEAD = '#241a34';

/* ---------- pointed arches and coloured glass ---------- */
// Half the width of a pointed arch, up pixels above its foot. Its sides stand straight, then lean in to a point.
const archHalf = (w, h, up) => { const bow = w * .86, y = up - (h - bow); return y <= 0 ? w / 2 : up > h ? -1 : Math.sqrt(Math.max(0, 1 - (y / bow) ** 2 * .75)) * w - w / 2; };
function archFill(p, cx, b, w, h, c) { for (let up = 0; up < h; up++) { const half = Math.round(archHalf(w, h, up)); if (half > 0) px(p, cx - half, b - up - 1, half * 2, 1, c); } }
// One window: stone frame, panes in lead, and an optional picture. Returned on its own so that it can be lit.
function glassArch(w, h, seed, picture) {
  const c = sketch(w, h), p = c.getContext('2d');
  for (let up = 0; up < h; up++) { const half = Math.round(archHalf(w, h, up)); for (let i = -half; i < half; i++) {
    const rim = i < 2 - half || i > half - 3 || up < 2 || archHalf(w, h, up + 2) < Math.abs(i + .5), a = i + up + 400, d = i - up + 400, n = noise((a >> 2) + seed * 7, (d >> 2) + seed);
    px(p, (w >> 1) + i, h - up - 1, 1, 1, rim ? ((up >> 2) + (i < 0 ? 0 : 1)) % 2 ? '#d8433f' : '#ffd070' : a % 4 === 0 || d % 4 === 0 ? LEAD : blend(GLASS[Math.floor(n * 6)], '#fff3d0', noise(a >> 2, seed) * .35));
  } }
  if (picture) { p.globalCompositeOperation = 'source-atop'; picture(p, w, h); p.globalCompositeOperation = 'source-over'; }
  return c;
}
function glassRose(r, seed = 1) {                         // twelve petals around a star
  const c = sketch(r * 2 + 1, r * 2 + 1), p = c.getContext('2d');
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j), a = (Math.atan2(j, i) / (Math.PI * 2) + 1) * 12 % 12, part = Math.floor(a), off = Math.abs(a - part - .5);
    if (d > r + .3) continue;
    const ring = d < r * .28 ? 0 : d < r * .66 ? 1 : 2, lead = Math.abs(d - r * .28) < .5 || Math.abs(d - r * .66) < .5 || (ring && off * d > .5 * d - .9 && ring < 3);
    px(p, r + i, r + j, 1, 1, d > r - .9 ? '#ffd070' : lead ? LEAD : ring === 0 ? '#fff3c4' : ring === 1 ? GLASS[(part + seed) % 2 ? 0 : 1] : blend(GLASS[[2, 0, 3, 4][(part + seed) % 4]], '#fff3d0', .2));
  }
  return c;
}
const dimmed = new WeakMap();
function unlit(c) {                                      // the same glass at night, seen from its dark side
  if (!dimmed.has(c)) { const n = sketch(c.width, c.height), p = n.getContext('2d'); p.drawImage(c, 0, 0); p.globalCompositeOperation = 'source-atop'; p.fillStyle = 'rgba(22,24,64,.68)'; p.fillRect(0, 0, c.width, c.height); dimmed.set(c, n); }
  return dimmed.get(c);
}
const WINDOW_ART = {                                      // what the big windows show
  sky(p, w, h) { const f = p.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#1c2f86'); f.addColorStop(.55, '#3f6fd0'); f.addColorStop(1, '#8a6ad0'); p.fillStyle = f; p.fillRect(3, 3, w - 6, h - 5); for (let i = 0; i < 14; i++) px(p, 4 + noise(i, w) * (w - 8) | 0, 4 + noise(i, h) * h * .6 | 0, 1, 1, '#dcebff'); },
  leads(p, w, h) { p.globalAlpha = .75; for (let j = 9; j < h; j += 11) px(p, 0, j, w, 1, LEAD); for (let i = 0; i < h; i++) { const x = Math.round(w / 2 + Math.sin(i * .14) * w * .2); px(p, x, i, 1, 1, LEAD); } p.globalAlpha = 1; },
  star(p, w, h) {
    this.sky(p, w, h); const cx = w >> 1, y = Math.round(h * .3);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, n = i % 4 === 0 ? 15 : i % 2 ? 6 : 10; for (let k = 2; k < n; k++) px(p, Math.round(cx + Math.cos(a) * k), Math.round(y + Math.sin(a) * k), 1, 1, k < 6 ? '#fff6cf' : '#ffd86b'); } disc(p, cx, y, 3, '#ffffff');
    for (let j = y + 6; j < h - 18; j++) if (j % 2) px(p, cx - 1, j, 2, 1, 'rgba(255,240,180,.55)');
    disc(p, cx - 8, h - 2, 13, '#2f7a5a', .6); disc(p, cx + 10, h, 13, '#3f9a6a', .6); px(p, cx - 7, h - 17, 14, 9, '#8a4a34'); for (let j = 0; j < 6; j++) px(p, cx - 9 + j, h - 18 - j, 18 - j * 2, 1, '#c93a4a'); px(p, cx - 3, h - 14, 6, 6, '#ffe49a');
    this.leads(p, w, h);
  },
  tree(p, w, h) { this.sky(p, w, h); const cx = w >> 1; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const half = 1 + j * (.55 + i * .12); px(p, Math.round(cx - half), h - 46 + i * 8 + j, Math.round(half * 2), 1, j > 6 ? '#2a7a50' : '#46b070'); } px(p, cx - 1, h - 7, 3, 5, '#a8683c'); px(p, 3, h - 4, w - 6, 3, '#eef4ff'); disc(p, cx, h - 48, 2, '#ffd86b'); for (const [i, j, c] of [[-3, 34, 2], [2, 28, 1], [-4, 22, 0], [4, 18, 2], [-1, 14, 1]]) px(p, cx + i, h - j, 2, 2, GLASS[c]); this.leads(p, w, h); },
  bell(p, w, h) { this.sky(p, w, h); const cx = w >> 1, y = h - 40; px(p, cx - 1, 8, 2, y - 8, '#f0b03c'); for (let j = 0; j < 15; j++) { const half = j < 3 ? 2 + j : 4 + j * .28 + (j > 12 ? 2 : 0); px(p, Math.round(cx - half), y + j, Math.round(half * 2), 1, j > 12 ? '#d0912f' : '#ffd86b'); px(p, Math.round(cx - half) + 1, y + j, 2, 1, '#fff6cf'); } disc(p, cx, y + 17, 2, '#c93a4a'); disc(p, cx, h, 13, '#eef4ff', .5); this.leads(p, w, h); },
};

/* ---------- the building ---------- */
function crossArt(p, x, b, s = 1) { px(p, x - 1, b - 9 * s, 2, 9 * s, '#d0912f'); px(p, x - 1, b - 9 * s, 1, 9 * s, '#fff0a8'); px(p, x - 3 * s, b - 6 * s - 1, 6 * s, 2, '#ffd86b'); }
function buttress(p, x, b, h, w = 6) {                    // a stepped pier leaning on the wall, snow on every step
  for (const [up, out] of [[h, 0], [Math.round(h * .62), 1], [Math.round(h * .28), 2]]) { px(p, x - out, b - up, w + out * 2, up, ASHLAR.mid); px(p, x - out, b - up, 1, up, LEAD); px(p, x + w + out - 3, b - up, 2, up, ASHLAR.light); px(p, x + w + out - 1, b - up, 1, up, ASHLAR.dark); for (let j = 6; j < up; j += 6) px(p, x - out + 1, b - j, w + out * 2 - 2, 1, ASHLAR.dark); px(p, x - out - 1, b - up - 2, w + out * 2 + 2, 2, SNOW.light); px(p, x - out - 1, b - up - 2, w + out * 2 + 2, 1, SNOW.hi); }
}
function ledge(p, x, y, w) { px(p, x, y, w, 2, ASHLAR.light); px(p, x, y + 2, w, 1, LEAD); px(p, x, y - 2, w, 2, SNOW.light); px(p, x, y - 2, w, 1, SNOW.hi); for (let i = 2; i < w; i += 3) if (noise(i, x) > .55) px(p, x + i, y + 2, 1, 1 + (noise(x, i) * 4 | 0), '#cfe6f4'); }
function pinnacle(p, x, b, h) { px(p, x - 2, b - h * .45, 5, h * .45, ASHLAR.mid); px(p, x + 1, b - h * .45, 1, h * .45, ASHLAR.light); triangle(p, x, b - h, b - Math.round(h * .45), x - 3, x + 3, ASHLAR.dark); triangle(p, x + 1, b - h + 1, b - Math.round(h * .45), x, x + 3, SNOW.light); px(p, x, b - h - 2, 1, 2, '#ffd86b'); }
function onGlass(list) {                                  // windows of a building: dark now, lit layer handed to homeLit
  return p => { for (const { c, cx, b } of list) { const w = c.width, h = c.height, l = cx - (w >> 1), t = b - h; if (w !== h) { archFill(p, cx, b + 2, w + 6, h + 6, ASHLAR.dark); archFill(p, cx, b + 1, w + 4, h + 4, ASHLAR.light); px(p, l - 3, b + 1, w + 6, 2, SNOW.hi); } else { disc(p, cx, t + (h >> 1), (w >> 1) + 3, ASHLAR.dark); disc(p, cx, t + (h >> 1), (w >> 1) + 2, ASHLAR.light); } p.drawImage(unlit(c), l, t); } };
}
const CHURCH_GLASS = { rose: glassRose(13), side: glassArch(10, 27, 3), slim: glassArch(8, 20, 5), top: glassRose(4, 2) };
function churchSide(p, on, D, wall) {                     // the long wall you glimpse past the corner
  planks(p, 0, 0, D, wall, ASHLAR, 'stone');
  for (const cx of [Math.round(D * .28), Math.round(D * .74)]) { onGlass([{ c: CHURCH_GLASS.side, cx, b: wall - 12 }])(p); on.drawImage(CHURCH_GLASS.side, cx - 5, wall - 39); }
  for (const x of [0, Math.round(D * .5) - 2, D - 5]) buttress(p, x, wall, 34, 4);
}
HOMES.church = { w: 98, h: 104, deep: 44, draw(p, x, b) {
  const cx = x + 49, wall = 52;
  planks(p, x, b - wall, 98, wall, ASHLAR, 'stone'); gable(p, cx, b - wall + 1, 98, 52, ASHLAR, 'stone', 5);
  for (let j = 6; j < 46; j += 6) for (let i = 0; i < 9; i++) { const half = 49 * j / 52 - 8, dx = (noise(i, j) * 2 - 1) * half; px(p, Math.round(cx + dx), b - wall - 51 + j + 2, 7, 3, noise(j, i) > .5 ? ASHLAR.light : ASHLAR.dark); }
  // the portal: arch inside arch inside arch
  for (const [w, h, c] of [[44, 50, LEAD], [42, 49, ASHLAR.light], [36, 45, ASHLAR.dark], [34, 44, ASHLAR.light], [28, 40, LEAD], [26, 39, ASHLAR.mid], [22, 36, LEAD]]) archFill(p, cx, b, w, h, c);
  archFill(p, cx, b, 20, 35, '#6b3a2a'); archFill(p, cx, b - 22, 20, 13, '#ffb84a'); for (let i = -8; i < 9; i += 3) px(p, cx + i, b - 22, 1, 22, '#4a2620'); px(p, cx - 1, b - 23, 2, 23, '#2e1a24'); px(p, cx - 10, b - 23, 20, 2, '#2e1a24');
  for (const s of [-1, 1]) { for (const y of [6, 16]) { px(p, s < 0 ? cx - 9 : cx + 2, b - y, 7, 1, '#ffd070'); px(p, cx + s * 9 - (s > 0 ? 2 : 0), b - y - 1, 2, 3, '#d0912f'); } disc(p, cx + s * 4, b - 12, 1, '#ffd86b'); wreathArt(p, cx + s * 5, b - 18); }
  triangle(p, cx, b - 33, b - 24, cx - 5, cx + 5, LEAD); px(p, cx - 1, b - 30, 2, 6, '#fff3c4'); px(p, cx - 3, b - 28, 6, 1, '#fff3c4');
  for (let i = 0; i <= 30; i++) { const t = i / 30, up = t < .3 ? t / .3 * 25 : t > .7 ? (1 - t) / .3 * 25 : 25 + Math.sin((t - .3) / .4 * Math.PI) * 24, half = archHalf(44, 50, up); px(p, Math.round(cx + (t < .5 ? -1 : 1) * Math.max(0, half)) - 1, Math.round(b - up) - 1, 3, 3, i % 3 ? '#2f7a4a' : '#469468'); }
  const windows = [{ c: CHURCH_GLASS.rose, cx, b: b - 57 }, { c: CHURCH_GLASS.side, cx: x + 16, b: b - 13 }, { c: CHURCH_GLASS.side, cx: x + 82, b: b - 13 }, { c: CHURCH_GLASS.top, cx, b: b - 87 }];
  ledge(p, x + 1, b - 54, 34); ledge(p, x + 63, b - 54, 34); onGlass(windows)(p);
  for (const l of [x - 1, x + 25, x + 67, x + 93]) buttress(p, l, b, l === x - 1 || l === x + 93 ? 52 : 44); for (const s of [x + 1, x + 97]) pinnacle(p, s, b - 53, 18); crossArt(p, cx, b - 107);
  for (const [w, up] of [[52, 0], [44, 2]]) { px(p, cx - w / 2, b - up - 1, w, 3, ASHLAR.light); px(p, cx - w / 2, b - up - 1, w, 1, SNOW.hi); px(p, cx - w / 2, b - up + 2, w, 1, LEAD); }
  const lamps = [[cx - 26, b - 26], [cx + 25, b - 26]]; for (const [i, j] of lamps) { px(p, i - 2, j - 5, 5, 8, '#26314f'); px(p, i - 1, j - 4, 3, 6, '#ffd27a'); px(p, i, j - 3, 1, 4, '#fff6cf'); px(p, i - 3, j - 6, 7, 1, SNOW.hi); }
  return { windows: [], glass: windows, glows: [[cx, b - 70, 34, '#d8606a', .4], [x + 16, b - 26, 20, '#5a86e0', .4], [x + 82, b - 26, 20, '#5a86e0', .4], [cx, b - 24, 26, '#ff9a3c', .5], ...lamps.map(([i, j]) => [i, j, 17, '#ff9a3c', .5]), [cx, b + 6, 48, '#d9772e', .5, .3]], bulbs: Array.from({ length: 9 }, (_, i) => { const up = [16, 26, 36, 43, 48][i < 5 ? i : 8 - i]; return [Math.round(cx + Math.sign(i - 4) * Math.max(0, archHalf(44, 50, up))) - 1, b - up]; }),
    shape: { wall, roof: 52, walls: ASHLAR, style: 'stone', tiles: SLATE, seed: 5, sides: churchSide } };
} };
HOMES.belfry = { w: 36, h: 152, deep: 30, draw(p, x, b) {
  const cx = x + 18, wall = 98; planks(p, x, b - wall, 36, wall, ASHLAR, 'stone');
  for (const l of [x - 2, x + 32]) buttress(p, l, b, 66, 5); for (const y of [34, 68]) ledge(p, x - 3, b - y, 42);
  // the bell chamber, open to the night
  for (const s of [-8, 8]) { archFill(p, cx + s, b - 72, 14, 22, LEAD); archFill(p, cx + s, b - 72, 12, 21, ASHLAR.light); archFill(p, cx + s, b - 72, 10, 19, '#5a2a1c'); archFill(p, cx + s, b - 72, 10, 12, '#a85a2c'); }
  for (const s of [-8, 8]) { px(p, cx + s - 1, b - 90, 2, 4, '#3a2030'); for (let j = 0; j < 8; j++) { const half = j < 2 ? 1 + j : 2 + (j > 5 ? 2 : j > 3 ? 1 : 0); px(p, cx + s - half, b - 86 + j, half * 2, 1, j > 6 ? '#d0912f' : '#ffc75c'); px(p, cx + s - half + 1, b - 86 + j, 1, 1, '#fff6cf'); } px(p, cx + s - 1, b - 78, 2, 2, '#8a4a1c'); }
  for (let i = 0; i < 6; i++) { px(p, x - 2 + i * 7, b - wall - 3, 5, 5, ASHLAR.mid); px(p, x - 2 + i * 7, b - wall - 4, 5, 2, SNOW.hi); }
  // the spire: slates below, snow blown against its right side
  for (let j = 0; j < 54; j++) { const half = Math.max(1, Math.round(17 * j / 53)), y = b - 152 + j, snow = half * (.55 - noise(j >> 2, 3) * .5); px(p, cx - half, y, half * 2, 1, j % 5 === 4 ? SLATE.dark : SLATE.mid); for (let i = -half; i < half; i++) { if ((i + (Math.floor(j / 5) % 2) * 3 + 60) % 6 === 0 && j % 5 < 4) px(p, cx + i, y, 1, 1, SLATE.dark); else if (j % 5 === 0) px(p, cx + i, y, 1, 1, SLATE.light); if (i > snow) px(p, cx + i, y, 1, 1, i > snow + 3 ? SNOW.hi : SNOW.mid); } px(p, cx - half - 1, y, 1, 1, LEAD); px(p, cx + half, y, 1, 1, SNOW.shade); }
  archFill(p, cx, b - 108, 10, 15, LEAD); archFill(p, cx, b - 108, 8, 13, '#ffb84a'); px(p, cx, b - 121, 1, 13, LEAD); px(p, cx - 6, b - 109, 12, 2, SNOW.hi);
  for (const s of [x - 1, x + 37]) pinnacle(p, s, b - wall - 1, 22); crossArt(p, cx, b - 151, 1);
  const windows = [{ c: CHURCH_GLASS.side, cx, b: b - 38 }, { c: CHURCH_GLASS.slim, cx, b: b - 9 }]; onGlass(windows)(p);
  return { windows: [], glass: windows, glows: [[cx, b - 80, 26, '#ff9a3c', .6], [cx, b - 50, 20, '#5a86e0', .4], [cx, b - 18, 16, '#5a86e0', .35], [cx, b - 114, 12, '#ff9a3c', .4]], bulbs: garland(x - 3, b - 66, 42, 2), shape: { wall, roof: 54, spire: true, walls: ASHLAR, style: 'stone', tiles: SLATE, seed: 7 } };
} };

/* ---------- the yard ---------- */
const NATIVITY = (p, x, b, snowy) => {                    // a small stable, everybody in it, and one star
  px(p, x - 24, b - 24, 49, 24, WOOD.line); px(p, x - 22, b - 23, 45, 22, '#3a2030'); for (let i = -21; i < 23; i += 5) px(p, x + i, b - 23, 1, 20, WOOD.dark); for (let i = -22; i < 23; i++) px(p, x + i, b - 3 - (noise(i, 8) * 2 | 0), 1, 4, i % 3 ? '#d9b45c' : '#f0d488');
  for (const i of [-25, -9, 8, 23]) { px(p, x + i, b - 25, 3, 25, WOOD.mid); px(p, x + i + 1, b - 25, 1, 25, WOOD.light); if (i === -9 || i === 8) px(p, x + i, b - 21, 3, 21, '#3a2030'); }
  for (let j = 0; j < 12; j++) px(p, x - 29 + j * 2, b - 24 - j, 59 - j * 4, 1, j % 3 ? WOOD.mid : WOOD.dark); if (snowy) for (let j = 3; j < 14; j++) px(p, x - 27 + j * 2, b - 25 - j, 55 - j * 4, 1, j > 8 ? SNOW.hi : SNOW.light); else for (let i = -28; i < 29; i += 4) px(p, x + i, b - 24, 2, 2, '#d9b45c');
  const person = (i, robe, light, skin, hood, h = 13) => { px(p, x + i - 3, b - h, 7, h - 2, robe); px(p, x + i + 1, b - h, 2, h - 2, light); px(p, x + i - 2, b - h - 5, 5, 5, hood); px(p, x + i - 1, b - h - 4, 3, 3, skin); px(p, x + i - 1, b - h - 3, 1, 1, WOOD.line); px(p, x + i + 1, b - h - 3, 1, 1, WOOD.line); };
  person(-7, '#3f74d0', '#7ba4e8', '#d9a27c', '#dfe9fa', 12); person(8, '#7a4a34', '#a86c48', '#a86c48', '#5b3128', 14); person(17, '#7a3a78', '#b060a8', '#7a4a34', '#f0b03c'); person(-17, '#2f7a5a', '#46b070', '#c98d62', '#e8e0d0', 12); limb(p, x - 13, b - 2, x - 13, b - 17, 1, WOOD.light);
  px(p, x - 3, b - 6, 7, 4, WOOD.light); px(p, x - 4, b - 7, 9, 2, '#f0d488'); px(p, x - 2, b - 9, 5, 3, '#ffffff'); px(p, x - 2, b - 9, 2, 2, '#f0c4a0'); sprite(p, SHEEP, { w: '#efe6dc', k: '#3a2f44', e: '#ffffff' }, x - 23, b - 6); px(p, x + 16, b - 5, 7, 4, '#8a7a70'); px(p, x + 21, b - 8, 3, 4, '#8a7a70');
  sprite(p, ['....s....', '....s....', '...sws...', 'ssswwwsss', '...sws...', '....s....', '....s....'], { s: '#ffd86b', w: '#ffffff' }, x - 4, b - 46);
};
Object.assign(DEEP, { stonewall: 3, nativity: 9, lych: 12, pew: 3, votive: 5, organ: 12, stove: 7, giving: 5, lectern: 3, hymnboard: 2, coats: 3 });
Object.assign(PROPS, {
  stonewall: [13, 13, [-13, 4, 26, 5], (p, x, b) => { planks(p, x - 13, b - 10, 26, 10, ASHLAR, 'stone'); px(p, x - 13, b - 12, 26, 2, ASHLAR.light); for (let i = -13; i < 13; i++) px(p, x + i, b - 13 - (noise(i + x, 2) > .4 ? 1 : 0), 1, 2, SNOW.hi); }],
  lych: [27, 54, [-24, 6, 8, 7], (p, x, b) => {           // stone posts and an iron arch, so the church door stays in sight
    for (const s of [-23, 16]) { planks(p, x + s, b - 20, 8, 20, ASHLAR, 'stone'); px(p, x + s - 1, b - 22, 10, 3, ASHLAR.light); px(p, x + s - 1, b - 24, 10, 2, SNOW.hi); disc(p, x + s + 4, b - 26, 2, '#26314f'); }
    for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI, c = Math.cos(a), t = Math.sin(a), X = Math.round(x - c * 19), Y = Math.round(b - 26 - t * 18); px(p, X, Y, 2, 2, '#26314f'); if (i % 3 === 0) px(p, Math.round(x - c * 15), Math.round(b - 26 - t * 13), 1, 1, '#4a5a8c'); if (t > .5) px(p, X, Y - 1, 2, 1, SNOW.hi); if (i % 6 === 3) px(p, Math.round(x - c * 17), Math.round(b - 26 - t * 15.5), 1, 2, '#4a5a8c'); if (i % 10 === 5) px(p, X, Y, 2, 2, '#2f7a4a'); }
    crossArt(p, x + 1, b - 44, .7); px(p, x, b - 39, 1, 4, '#26314f'); px(p, x - 3, b - 35, 7, 8, '#26314f'); px(p, x - 2, b - 34, 5, 6, '#ffd27a'); px(p, x - 1, b - 33, 3, 4, '#fff6cf');
  }, { solid2: [16, 6, 8, 7], light: [0, -20, 48, '#d9772e'], glows: [[0, -31, 18, '#ff9a3c', .5]] }],
  yardlamp: [5, 27, [-2, 3, 5, 4], (p, x, b) => { px(p, x, b - 17, 2, 17, '#26314f'); px(p, x + 1, b - 17, 1, 17, '#4a5a8c'); px(p, x - 2, b - 2, 6, 2, '#26314f'); px(p, x - 3, b - 25, 7, 9, '#26314f'); px(p, x - 2, b - 24, 5, 7, '#ffd27a'); px(p, x - 1, b - 23, 3, 5, '#fff6cf'); px(p, x - 4, b - 27, 9, 2, SNOW.hi); }, { light: [0, -14, 48, '#d9772e'], glows: [[0, -21, 17, '#ff9a3c', .5]] }],
  nativity: [30, 48, [-26, 10, 53, 11], (p, x, b, n) => NATIVITY(p, x, b, !n), { label: 'Admire', says: ['The donkey is a real donkey. He refuses to leave.', 'One wise man is late. As usual.'], light: [0, -10, 52, '#d9772e'], glows: [[0, -10, 26, '#ff9a3c', .5], [0, -42, 18, '#ffe49a', .7]] }],
  appletree: [22, 50, [-3, 4, 7, 5], (p, x, b, n) => {     // a bare fruit tree under snow, lanterns in its arms
    disc(p, x, b, 8, SNOW.shade, .3); limb(p, x - 1, b - 2, x - 1, b - 18, 3, WOOD.dark); limb(p, x + 1, b - 2, x + 1, b - 18, 1, WOOD.light);
    const grow = (ax, ay, a, len, w) => { const bx = ax + Math.cos(a) * len, by = ay - Math.sin(a) * len; limb(p, ax, ay, bx, by, w, WOOD.dark); limb(p, ax, ay - 1, bx, by - 1, 1, len > 6 ? SNOW.light : SNOW.hi); if (len > 4) for (const s of [-.55, .5]) grow(bx, by, a + s * (1 + noise(len, n + s) * .5), len * .68, Math.max(1, w - 1)); };
    grow(x, b - 17, 2.35 + noise(n, 1) * .3, 12, 2); grow(x, b - 17, 1.55, 12, 2); grow(x, b - 17, .75 - noise(n, 2) * .3, 12, 2);
    for (const [i, j, c] of [[-12, 24, '#ff8a5a'], [10, 27, '#ffd86b'], [1, 33, '#ff6b6b']]) { px(p, x + i, b - j - 3, 1, 3, WOOD.line); px(p, x + i - 2, b - j, 5, 5, WOOD.line); px(p, x + i - 1, b - j, 3, 4, c); px(p, x + i, b - j + 1, 1, 2, '#fff6cf'); }
  }, { label: 'Look', says: ['Apples: none. Lanterns: ripe.', 'Someone hung mittens to dry. In December.', 'A robin has booked this branch.'], light: [0, -16, 44, '#d9772e'], glows: [[-12, -22, 9, '#ff9a3c', .6], [10, -25, 9, '#ffc75c', .6], [1, -31, 9, '#ff8a5a', .6]] }],
  snowangel: [13, 3, null, (p, x, b) => { for (const [i, j, r, s] of [[0, 0, 5, 1.3], [-7, -1, 6, .6], [7, -1, 6, .6], [0, 7, 7, .6]]) disc(p, x + i, b + j, r, SNOW.shade, s); disc(p, x, b - 8, 3, SNOW.shade); disc(p, x + 1, b + 1, 3, SNOW.deep, 1.2); disc(p, x, b - 8, 2, SNOW.deep); for (let k = 0; k < 14; k++) px(p, x - 13 + k * 2, b + 11 - Math.round(Math.sin(k / 13 * Math.PI) * 3), 1, 1, SNOW.hi); }, { flat: true, down: 14, label: 'Look', says: 'A snow angel. The wings were hard work.' }],
});

/* ---------- inside: furniture ---------- */
const CANDLE = '#f6ead0', FLAME = ['#ff8a2c', '#ffd070', '#fff6da'];
const candleArt = (p, x, b, h) => { px(p, x, b - h, 2, h, CANDLE); px(p, x, b - h, 1, h, '#fffaf0'); px(p, x + 1, b - h + 2, 1, h - 2, '#cbb698'); };
function flame(x, y, time, seed = 0, r = 9) {             // y is the wick
  const t = settings.calm ? 0 : Math.sin(time * 9 + seed * 5) + Math.sin(time * 14.3 + seed * 3) * .6, lean = t > 1.1 ? 1 : t < -1.1 ? -1 : 0;
  rect(g, x, y - 3, 2, 3, FLAME[1]); rect(g, x, y - 2, 1, 2, FLAME[2]); rect(g, x + (lean > 0 ? 1 : 0), y - 4 - (t > .5 ? 1 : 0), 1, 1 + (t > .5 ? 1 : 0), FLAME[0]); if (r) glow(g, x + 1, y - 2, r, '#ff9a3c', .5 + t * .06);
}
const pewGreen = (p, x, y) => { for (let i = -4; i < 5; i++) px(p, x + i, y + Math.abs(i % 3), 1, 3, i % 2 ? '#2f7a4a' : '#469468'); px(p, x - 2, y + 1, 4, 3, '#d2433f'); px(p, x - 2, y + 4, 1, 4, '#d2433f'); px(p, x + 1, y + 4, 1, 3, '#a4303c'); };
Object.assign(PROPS, {
  pew: [37, 25, [-35, 6, 71, 7], (p, x, b, n) => {         // seen from behind: carved back, book shelf, a candle on the aisle end
    px(p, x - 35, b - 15, 71, 15, WOOD.line); px(p, x - 34, b - 13, 69, 12, OAK.mid); px(p, x - 34, b - 16, 69, 3, OAK.light); px(p, x - 34, b - 16, 69, 1, '#c98a52'); px(p, x - 34, b - 13, 69, 1, OAK.dark);
    for (let i = -32; i < 32; i += 11) { px(p, x + i, b - 11, 9, 8, OAK.dark); archFill(p, x + i + 4, b - 3, 8, 8, OAK.light); archFill(p, x + i + 4, b - 3, 6, 6, OAK.mid); } px(p, x - 34, b - 2, 69, 1, OAK.dark);
    for (const s of [-36, 33]) { px(p, x + s, b - 18, 4, 18, WOOD.line); px(p, x + s + 1, b - 17, 2, 17, OAK.light); disc(p, x + s + 1, b - 19, 1, '#c98a52'); }
    for (const [i, c] of [[-22, '#a8323f'], [6, '#2f5f96'], [19, '#a8323f']]) { px(p, x + i + n * 3, b - 18, 5, 2, c); px(p, x + i + n * 3, b - 18, 5, 1, LINEN); }
    const e = n ? -35 : 34; pewGreen(p, x + e, b - 14); px(p, x + e - 2, b - 20, 5, 2, '#d0912f'); candleArt(p, x + e - 1, b - 20, 5);
  }, { label: 'Sit', act: 'pew', flames: n => [[n ? -36 : 33, -25]], light: n => [n ? -35 : 34, -18, 26, '#d9772e'] }],
  altar: [32, 46, [-31, 11, 63, 12], (p, x, b) => {
    px(p, x - 31, b - 20, 63, 20, WOOD.line); px(p, x - 30, b - 17, 61, 16, '#efe6d8'); for (let i = -30; i < 31; i++) { px(p, x + i, b - 17, 1, 16, i % 6 === 0 ? '#cfc2b4' : i % 6 === 1 ? '#ffffff' : '#efe6d8'); if (i % 4 === 0) px(p, x + i, b - 3, 2, 2, '#d0912f'); }
    px(p, x - 12, b - 18, 25, 17, '#a4303c'); px(p, x - 12, b - 18, 1, 17, '#ffd86b'); px(p, x + 12, b - 18, 1, 17, '#ffd86b'); px(p, x - 12, b - 3, 25, 1, '#ffd86b'); sprite(p, ['....s....', '...sws...', '.s.sws.s.', '..swwws..', 'sswwwwwss', '..swwws..', '.s.sws.s.', '...sws...', '....s....'], { s: '#d0912f', w: '#ffe49a' }, x - 4, b - 14);
    px(p, x - 32, b - 21, 65, 4, '#ffffff'); px(p, x - 32, b - 18, 65, 1, '#c9b8c0'); px(p, x - 32, b - 21, 65, 1, '#fffaf0'); crossArt(p, x, b - 21, 2); px(p, x - 4, b - 23, 8, 2, '#d0912f');
    for (const i of [-28, -20, -12, 11, 19, 27]) { const h = Math.abs(i) > 24 ? 14 : Math.abs(i) > 16 ? 11 : 8; px(p, x + i - 1, b - 24, 4, 3, '#d0912f'); candleArt(p, x + i, b - 23, h); }
    for (const s of [-1, 1]) for (const [i, j, c] of [[0, 0, '#d2433f'], [3, 2, '#e8635a'], [-3, 2, '#d2433f'], [0, 3, '#2f7a4a']]) px(p, x + s * 7 + i - 1, b - 27 + j, 3, 3, c);
    px(p, x + 14, b - 24, 5, 3, '#fffaf0');
  }, { flames: () => [-28, -20, -12, 11, 19, 27].map(i => [i, Math.abs(i) > 24 ? -37 : Math.abs(i) > 16 ? -34 : -31]), light: () => [0, -24, 62, '#d9772e'], label: 'Kneel', act: 'kneel' }],
  candlestand: [6, 48, [-3, 3, 6, 4], (p, x, b, n) => { const h = 30 + n * 4; px(p, x - 4, b - 2, 9, 2, '#8f5a22'); px(p, x - 2, b - 4, 5, 2, '#d0912f'); px(p, x, b - h, 2, h - 3, '#d0912f'); px(p, x, b - h, 1, h - 3, '#fff0a8'); for (const j of [10, 20]) px(p, x - 1, b - j, 4, 2, '#ffd86b'); px(p, x - 3, b - h - 1, 8, 2, '#ffd86b'); candleArt(p, x, b - h - 1, 8); }, { flames: n => [[0, -39 - n * 4]], light: n => [0, -30 - n * 4, 38, '#d9772e'] }],
  votive: [17, 34, [-15, 6, 31, 7], (p, x, b) => { for (const s of [-15, 13]) { px(p, x + s, b - 26, 2, 26, '#26314f'); px(p, x + s + 1, b - 26, 1, 26, '#4a5a8c'); } for (let r = 0; r < 3; r++) { px(p, x - 15 + r, b - 11 - r * 6, 31 - r * 2, 2, '#4a5a8c'); px(p, x - 15 + r, b - 9 - r * 6, 31 - r * 2, 1, '#1c2240'); for (let i = 0; i < 4; i++) { px(p, x - 11 + i * 7, b - 15 - r * 6, 3, 4, ['#a4303c', '#2f5f96', '#d0912f', '#2f7a5a'][(i + r) % 4]); px(p, x - 10 + i * 7, b - 16 - r * 6, 1, 1, CANDLE); } } sprite(p, ['..s..', '.sws.', 'swwws', '.sws.', '..s..'], { s: '#d0912f', w: '#ffe49a' }, x - 2, b - 33); }, { label: 'Light', act: 'votive', votive: true, light: () => [0, -16, 40, '#d9772e'] }],
  lectern: [11, 25, [-5, 4, 11, 5], (p, x, b) => { px(p, x - 5, b - 3, 11, 3, '#8f5a22'); px(p, x - 1, b - 15, 3, 13, '#d0912f'); px(p, x - 1, b - 15, 1, 13, '#fff0a8'); px(p, x - 9, b - 20, 19, 5, WOOD.line); px(p, x - 8, b - 19, 17, 3, '#ffd86b'); px(p, x - 7, b - 22, 7, 4, '#fffaf0'); px(p, x + 1, b - 22, 7, 4, '#fffaf0'); px(p, x, b - 22, 1, 4, '#a98f86'); px(p, x + 3, b - 18, 2, 7, '#a4303c'); }],
  stonefont: [12, 30, [-10, 7, 21, 8], (p, x, b) => { disc(p, x, b - 2, 10, NAVE.dark, .4); px(p, x - 6, b - 6, 13, 5, NAVE.mid); px(p, x - 3, b - 14, 7, 9, NAVE.mid); px(p, x + 1, b - 14, 2, 9, NAVE.light); for (let j = 0; j < 8; j++) { const half = 10 - (j > 4 ? j - 4 : 0) * 2; px(p, x - half, b - 21 + j, half * 2 + 1, 1, j ? NAVE.mid : NAVE.light); px(p, x + half - 4, b - 21 + j, 3, 1, NAVE.light); } disc(p, x, b - 21, 10, NAVE.light, .3); disc(p, x, b - 21, 8, '#3f74b0', .3); px(p, x - 4, b - 22, 5, 1, '#a5e3ff'); for (let i = 0; i < 9; i++) px(p, x - 10 + i * 2, b - 18 + (i % 2), 2, 2, i % 3 ? '#2f7a4a' : '#d2433f'); }, { label: 'Look', says: 'Very old, very holy, and very cold. Ask any baby.' }],
  organ: [32, 98, [-30, 14, 61, 15], (p, x, b) => {
    px(p, x - 30, b - 40, 61, 40, WOOD.line); px(p, x - 29, b - 39, 59, 38, OAK.mid); for (const i of [-29, 20]) { px(p, x + i, b - 39, 10, 38, OAK.dark); archFill(p, x + i + 5, b - 6, 8, 26, OAK.light); archFill(p, x + i + 5, b - 6, 6, 24, OAK.mid); }
    px(p, x - 17, b - 34, 35, 17, '#2a1626'); for (let r = 0; r < 2; r++) { px(p, x - 16, b - 21 - r * 5, 33, 4, '#fffaf0'); for (let i = 0; i < 11; i++) { px(p, x - 14 + i * 3, b - 21 - r * 5, 1, 4, '#a98f86'); if (i % 7 !== 2 && i % 7 !== 6) px(p, x - 13 + i * 3, b - 21 - r * 5, 1, 2, WOOD.line); } } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) disc(p, x + s * 13, b - 31 + i * 0 + i, 1, '#ffd86b'); px(p, x - 7, b - 33, 15, 7, '#fffaf0'); for (let i = 0; i < 3; i++) px(p, x - 6, b - 32 + i * 2, 13, 1, '#a98f86');
    px(p, x - 16, b - 8, 33, 6, OAK.dark); for (let i = 0; i < 7; i++) px(p, x - 14 + i * 5, b - 7, 2, 5, WOOD.hi);
    px(p, x - 32, b - 43, 65, 4, '#c98a52'); px(p, x - 32, b - 40, 65, 1, WOOD.line);
    for (let i = 0; i < 13; i++) { const cx = x - 27 + i * 4.4 | 0, h = 24 + Math.round(Math.abs(Math.cos(i / 12 * Math.PI * 2)) * 22); px(p, cx, b - 43 - h, 5, h, WOOD.line); px(p, cx + 1, b - 42 - h, 3, h - 1, '#d0912f'); px(p, cx + 1, b - 42 - h, 1, h - 1, '#8f5a22'); px(p, cx + 3, b - 42 - h, 1, h - 1, '#fff0a8'); px(p, cx + 1, b - 52, 3, 4, '#2a1626'); px(p, cx + 1, b - 54, 3, 2, '#fff6cf'); }
    for (const i of [-31, -2, 26]) { px(p, x + i, b - 92, 6, 50, OAK.mid); px(p, x + i + 4, b - 92, 1, 50, OAK.light); px(p, x + i, b - 92, 1, 50, WOOD.line); disc(p, x + i + 3, b - 95, 2, '#ffd86b'); }
  }, { label: 'Listen', act: 'organ', light: () => [0, -24, 34, '#d9772e'], flames: () => [[-24, -47], [23, -47]] }],
  stove: [13, 100, [-10, 8, 21, 9], (p, x, b) => { px(p, x - 1, b - 100, 5, 76, '#1c2240'); px(p, x + 2, b - 100, 1, 76, '#4a5a8c'); for (const j of [40, 66]) px(p, x - 2, b - j, 7, 2, '#4a5a8c'); px(p, x - 10, b - 26, 21, 24, '#151022'); px(p, x - 9, b - 25, 19, 22, '#2b2f4c'); px(p, x + 6, b - 25, 2, 22, '#4a5a8c'); px(p, x - 11, b - 28, 23, 3, '#3c4470'); for (const i of [-9, 7]) px(p, x + i, b - 2, 3, 2, '#151022'); px(p, x - 6, b - 18, 13, 11, '#151022'); px(p, x - 5, b - 17, 11, 9, '#ff7a35'); px(p, x - 3, b - 14, 7, 6, '#ffc75c'); px(p, x - 1, b - 12, 3, 4, '#fff3c4'); for (const i of [-2, 1, 4]) px(p, x + i, b - 17, 1, 9, '#151022'); px(p, x - 8, b - 33, 7, 5, '#a8323f'); px(p, x - 1, b - 32, 2, 1, '#a8323f'); }, { label: 'Warm up', says: 'The most popular pew is the one next to the stove.', light: () => [0, -8, 50, '#ff7a35'], glows: [[0, -12, 24, '#ff7a35', .6]] }],
  giving: [9, 22, [-6, 5, 13, 6], (p, x, b) => { px(p, x - 6, b - 16, 13, 16, WOOD.line); px(p, x - 5, b - 15, 11, 14, OAK.mid); px(p, x + 3, b - 15, 2, 14, OAK.light); px(p, x - 7, b - 18, 15, 3, OAK.light); px(p, x - 2, b - 17, 5, 1, '#151022'); bellIcon(p, x - 3, b - 12); }, { label: 'Give', act: 'give' }],
  hymnboard: [10, 34, [-7, 3, 15, 4], (p, x, b) => { for (const s of [-7, 6]) px(p, x + s, b - 24, 2, 24, OAK.dark); px(p, x - 9, b - 32, 19, 25, WOOD.line); px(p, x - 8, b - 31, 17, 23, OAK.mid); px(p, x - 9, b - 34, 19, 3, OAK.light); ['14', '7', '25'].forEach((s, i) => { px(p, x - 6, b - 30 + i * 7, 13, 7, '#fffaf0'); textCentered(p, s, x + .5, b - 30 + i * 7, '#2a1626'); }); }, { label: 'Read', act: 'hymns' }],
  coats: [17, 32, [-15, 4, 31, 5], (p, x, b) => { px(p, x - 15, b - 30, 31, 3, OAK.light); for (const s of [-15, 13]) px(p, x + s, b - 30, 2, 30, OAK.dark); for (const [i, c, l, h] of [[-12, '#3f7a86', '#5fa0aa', 18], [-3, '#a8434a', '#c9626c', 20], [6, '#c98a52', '#e0ad72', 17]]) { px(p, x + i, b - 27, 7, h, c); px(p, x + i + 5, b - 27, 1, h, l); px(p, x + i + 2, b - 29, 3, 2, '#ffd86b'); } px(p, x - 11, b - 3, 5, 3, '#3a2430'); px(p, x - 4, b - 3, 5, 3, '#844c30'); px(p, x + 5, b - 3, 5, 3, '#2f6350'); px(p, x + 1, b - 34, 8, 4, '#d2433f'); disc(p, x + 5, b - 35, 1, '#fffaf0'); }, { label: 'Look', says: 'One of the hats is purring.' }],
  poinsettia: [7, 13, [-4, 3, 8, 4], (p, x, b) => { px(p, x - 4, b - 6, 9, 6, WOOD.line); px(p, x - 3, b - 5, 7, 5, '#d0912f'); px(p, x - 3, b - 5, 7, 1, '#ffd86b'); for (const [i, j, c] of [[-5, 8, '#2f7a4a'], [3, 8, '#2f7a4a'], [-4, 11, '#d2433f'], [0, 13, '#e8635a'], [3, 11, '#d2433f'], [-1, 9, '#d2433f']]) px(p, x + i, b - j, 3, 3, c); px(p, x, b - 10, 1, 1, '#ffd86b'); }],
});

/* ---------- inside: the building itself ---------- */
// The room lies between LEFT and RIGHT, from the altar wall to the door. Rows of pillars split it into a nave and two aisles.
const Church = (() => {
  const LEFT = 64, RIGHT = 384, BACK = 122, FRONT = 342, MID = 224, PILLARS = [130, 318], BAYS = [196, 262, 330], HIGH = 216, ROWS = [220, 243, 266, 289], PEWS = [172, 276];
  const SEATS = ROWS.flatMap((y, r) => PEWS.flatMap(x => [-25, -8, 9, 26].map(dx => [x + dx, y - 5, r])));
  function stones(p, w, h, pal, course = 9) {              // big worn blocks, lit from below by candles
    for (let y = h, row = 0; y > 0; y -= course, row++) for (let x = -(row % 2) * 9; x < w; x += 18) { const n = noise(x + 40, row + w), c = n > .72 ? pal.light : n < .2 ? blend(pal.dark, pal.mid, .5) : pal.mid; px(p, x, y - course, 17, course - 1, c); px(p, x, y - course, 17, 1, blend(c, '#ffe2b8', .25)); px(p, x, y - 1, 18, 1, pal.dark); px(p, x + 17, y - course, 1, course, pal.dark); if (n > .4 && n < .5) px(p, x + 5, y - 5, 3, 1, pal.dark); }
    const f = p.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(14,8,30,.86)'); f.addColorStop(.45, 'rgba(20,10,36,.42)'); f.addColorStop(1, 'rgba(60,24,30,0)'); p.fillStyle = f; p.fillRect(0, 0, w, h);
  }
  const swag = (p, x, y, w, sag) => { for (let i = 0; i <= w; i++) { const t = i / w, d = Math.round(Math.sin(t * Math.PI) * sag); px(p, x + i, y + d, 2, 3, i % 3 ? '#2f7a4a' : '#469468'); if (i % 7 === 3) px(p, x + i, y + d + 1, 2, 2, i % 2 ? '#ffd86b' : '#e8483f'); } for (const i of [0, w]) { px(p, x + i - 2, y - 1, 5, 4, '#d2433f'); px(p, x + i - 2, y + 3, 1, 6, '#d2433f'); px(p, x + i + 2, y + 3, 1, 5, '#a4303c'); } };
  const frame = (p, cx, b, w, h) => { archFill(p, cx, b + 3, w + 10, h + 9, NAVE.dark); archFill(p, cx, b + 2, w + 8, h + 7, NAVE.light); archFill(p, cx, b + 1, w + 4, h + 4, LEAD); px(p, cx - (w >> 1) - 6, b + 2, w + 12, 3, NAVE.light); px(p, cx - (w >> 1) - 6, b + 5, w + 12, 1, NAVE.dark); };
  let back, side, bay, panes, ribs;
  function build() {
    if (back) return;
    const W3 = RIGHT - LEFT; let p;
    /* the altar wall */
    back = sketch(W3, HIGH); p = back.getContext('2d'); stones(p, W3, HIGH, NAVE);
    archFill(p, MID - LEFT, HIGH, 172, 176, NAVE.dark); archFill(p, MID - LEFT, HIGH, 168, 173, NAVE.light); archFill(p, MID - LEFT, HIGH, 160, 168, LEAD);
    p.save(); p.beginPath(); for (let up = 0; up < 166; up += 2) { const half = Math.round(archHalf(158, 166, up)); p.rect(MID - LEFT - half, HIGH - up - 2, half * 2, 2); } p.clip(); stones(p, W3, HIGH, { light: '#96808e', mid: '#735c70', dark: '#4a3850' }); p.restore();
    const wins = [[MID - LEFT, 40, 34, 84, 'star'], [MID - LEFT - 44, 44, 24, 62, 'bell'], [MID - LEFT + 44, 44, 24, 62, 'tree'], [33, 40, 24, 58, ''], [W3 - 33, 40, 24, 58, '']];
    panes = wins.map(([x, up, w, h, art], i) => { frame(p, x, HIGH - up, w, h); const c = glassArch(w, h, i + 11, art && ((q, a, b) => WINDOW_ART[art](q, a, b))); p.drawImage(c, x - (w >> 1), HIGH - up - h); return [x + LEFT, up + h * .5, h * .7 | 0, i]; });
    const rose = glassRose(9, 1); for (const s of [-1, 1]) { disc(p, MID - LEFT + s * 26, HIGH - 127, 12, NAVE.light); disc(p, MID - LEFT + s * 26, HIGH - 127, 10, LEAD); p.drawImage(rose, MID - LEFT + s * 26 - 9, HIGH - 136); }
    px(p, 0, HIGH - 24, W3, 24, OAK.mid); for (let i = 0; i < W3; i += 14) { px(p, i, HIGH - 24, 1, 24, WOOD.line); archFill(p, i + 7, HIGH - 3, 10, 18, OAK.dark); archFill(p, i + 7, HIGH - 3, 8, 16, OAK.light); archFill(p, i + 7, HIGH - 3, 6, 14, OAK.mid); } px(p, 0, HIGH - 26, W3, 3, '#c98a52'); px(p, 0, HIGH - 23, W3, 1, WOOD.line);
    swag(p, 86, HIGH - 36, 40, 7); swag(p, W3 - 128, HIGH - 36, 40, 7); px(p, MID - LEFT - 34, HIGH - 40, 68, 16, '#a4303c'); for (let i = 0; i < 68; i += 5) px(p, MID - LEFT - 34 + i, HIGH - 40, 2, 16, '#7c2740'); px(p, MID - LEFT - 35, HIGH - 42, 70, 3, '#ffd86b');
    /* a side wall, one picture for both: along it runs y, from the altar to the door */
    side = sketch(FRONT - BACK, HIGH); p = side.getContext('2d'); stones(p, side.width, HIGH, NAVE);
    [37, 107, 174].forEach((x, i) => { frame(p, x, HIGH - 38, 26, 56); p.drawImage(glassArch(26, 56, i + 21, i === 1 ? (q, a, b) => WINDOW_ART.tree(q, a, b) : null), x - 13, HIGH - 94); });
    px(p, 0, HIGH - 22, side.width, 22, OAK.mid); for (let i = 0; i < side.width; i += 12) { px(p, i, HIGH - 22, 1, 22, WOOD.line); px(p, i + 3, HIGH - 18, 7, 14, OAK.dark); px(p, i + 4, HIGH - 17, 5, 12, OAK.light); px(p, i + 5, HIGH - 16, 3, 10, OAK.mid); } px(p, 0, HIGH - 24, side.width, 3, '#c98a52');
    for (const x of [72, 140, 206]) { px(p, x - 1, HIGH - 58, 3, 7, '#d0912f'); px(p, x - 4, HIGH - 52, 9, 2, '#ffd86b'); px(p, x - 1, HIGH - 64, 3, 6, CANDLE); px(p, x, HIGH - 67, 1, 3, '#ffd070'); disc(p, x, HIGH - 66, 7, 'rgba(255,170,80,.25)'); } for (const x of [54, 124]) swag(p, x, HIGH - 34, 34, 6);
    /* the arches across the room: a tall one over the nave, a low one over each aisle */
    bay = sketch(W3, HIGH); p = bay.getContext('2d'); stones(p, W3, HIGH, NAVE, 8);
    const cut = (cx, w, h) => { for (const [grow, c] of [[10, NAVE.dark], [8, NAVE.light], [4, NAVE.dark], [3, NAVE.mid]]) archFill(p, cx, HIGH, w + grow, h + grow * .7, c); for (let i = 0; i < 40; i++) { const up = h * i / 40, half = archHalf(w + 6, h + 4, up); if (i % 3 === 0) for (const s of [-1, 1]) px(p, Math.round(cx + s * half), HIGH - Math.round(up), 2, 2, NAVE.dark); } p.globalCompositeOperation = 'destination-out'; archFill(p, cx, HIGH, w, h, '#000'); p.globalCompositeOperation = 'source-over'; };
    cut(MID - LEFT, 172, 172); cut(31, 52, 96); cut(W3 - 31, 52, 96);
    for (const c of [back, bay]) {                         // the roof is lost in the dark
      const q = c.getContext('2d'), fade = q.createLinearGradient(0, 4, 0, 44); fade.addColorStop(0, '#120c1c'); fade.addColorStop(1, 'rgba(18,12,28,0)');
      q.save(); q.globalCompositeOperation = 'source-atop'; q.fillStyle = fade; q.fillRect(0, 0, c.width, 44); q.restore();
    }
    for (const at of PILLARS) {                            // round columns, bound with greenery
      const x = at - LEFT; p.clearRect(x - 9, HIGH - 74, 18, 74); for (let i = -6; i <= 6; i++) { const t = (i + 6) / 12; px(p, x + i, HIGH - 72, 1, 70, i === -6 || i === 6 ? LEAD : t < .3 ? NAVE.dark : t > .55 && t < .85 ? NAVE.light : NAVE.mid); } for (let j = 14; j < 70; j += 14) px(p, x - 5, HIGH - j, 11, 1, NAVE.dark);
      for (const [y, h, w, c] of [[76, 3, 20, NAVE.light], [73, 3, 17, NAVE.mid], [70, 2, 15, '#d0912f'], [9, 3, 15, NAVE.light], [6, 6, 18, NAVE.mid]]) { px(p, x - (w >> 1), HIGH - y, w, h, c); px(p, x - (w >> 1), HIGH - y + h - 1, w, 1, NAVE.dark); }
      for (let j = 0; j < 46; j++) { const i = Math.round(Math.sin(j * .28) * 6); if (Math.cos(j * .28) > -.35) { px(p, x + i - 1, HIGH - 64 + j, 3, 2, j % 3 ? '#2f7a4a' : '#469468'); if (j % 8 === 0) px(p, x + i, HIGH - 64 + j, 2, 2, j % 16 ? '#ffd86b' : '#e8483f'); } }
      px(p, x - 4, HIGH - 38, 9, 4, '#d2433f'); px(p, x - 3, HIGH - 34, 2, 7, '#d2433f'); px(p, x + 2, HIGH - 34, 2, 6, '#a4303c');
    }
  }
  function floor(cg) {                                     // stone flags, a red carpet, and two steps up to the altar
    const slab = (x, y, a, b, line) => (x % 12 === 0 || y % 10 === 0) ? line : ((Math.floor(x / 12) + Math.floor(y / 10)) % 2 ? a : b);
    rect(cg, 0, 0, 448, BACK, '#120c1c');                  // nothing shows over the top of the far wall
    for (let y = BACK; y < FRONT + 8; y++) for (let x = LEFT; x < RIGHT; x++) {
      const high = y < 188 && x > PILLARS[0] && x < PILLARS[1], n = noise(Math.floor(x / 12), Math.floor(y / 10)); let c = high ? slab(x, y, '#a58d86', '#8d7478', '#5f4a5c') : slab(x, y, n > .8 ? '#8a7480' : '#7f6a78', n > .8 ? '#6c566c' : '#624e66', '#463650');
      if (y > FRONT) { if (Math.abs(x - MID) > 16) c = y > FRONT + 5 ? '#241a30' : NAVE.light; else c = '#7f9cd0'; }
      rect(cg, x, y, 1, 1, c); if (noise(x, y) > .988 && y < FRONT) rect(cg, x, y, 1, 1, '#a58d86');
    }
    for (const [y, c, d] of [[178, '#c9b0a0', '#4f3a50'], [188, '#b89c94', '#43304a']]) { rect(cg, PILLARS[0], y, PILLARS[1] - PILLARS[0], 2, c); rect(cg, PILLARS[0], y + 2, PILLARS[1] - PILLARS[0], 3, d); }
    for (let y = 150; y < FRONT - 2; y++) for (let x = MID - 13; x < MID + 13; x++) { const e = Math.min(x - MID + 13, MID + 12 - x), step = [178, 179, 188, 189].includes(y), fold = [180, 181, 182, 190, 191, 192].includes(y), motif = Math.abs(x - MID + .5) + Math.abs((y % 18) - 9) < 4; rect(cg, x, y, 1, 1, e === 1 || e === 2 ? '#e0a83c' : e === 0 ? '#6b1f34' : motif ? '#d8843c' : fold ? '#6b1f34' : step ? '#d2505a' : (x + y) % 2 ? '#a4303c' : '#982c3a'); }
    for (let x = MID - 13; x < MID + 13; x += 2) rect(cg, x, FRONT - 2, 1, 3, '#e0a83c');
    for (const [x, y] of [[98, 230], [98, 300], [350, 226]]) { rect(cg, x - 8, y - 4, 17, 9, '#2a1c34'); for (let i = -7; i < 8; i += 2) rect(cg, x + i, y - 3, 1, 7, '#d08a4a'); }                         // warm air from below
    for (const [x, y, c] of [[116, 268, '#a8323f'], [334, 300, '#2f5f96'], [128, 212, '#fffaf0']]) { rect(cg, x, y, 6, 4, WOOD.line); rect(cg, x + 1, y, 4, 3, c); }
    rect(cg, MID - 15, FRONT - 12, 30, 9, '#5b4a34'); for (let i = 0; i < 28; i += 2) rect(cg, MID - 14 + i, FRONT - 11, 1, 7, '#7a6646');
    for (let i = 0; i < 24; i++) disc(cg, MID - 20 + noise(i, 3) * 40, FRONT - 6 + noise(i, 4) * 8, noise(i, 5) * 2, i % 3 ? SNOW.light : SNOW.hi, .6);                                              // everyone brings a little snow in
  }
  const chandelier = (time, x, b) => {                     // b: the middle of its ring
    rect(g, x, b - 120, 1, 108, '#6b4a34'); for (const s of [-1, 1]) limb(g, x, b - 14, x + s * 21, b - 1, 1, '#d0912f');
    for (let i = 0; i < 52; i++) { const a = i / 52 * Math.PI * 2, front = Math.sin(a) > 0; rect(g, x + Math.cos(a) * 23, b + Math.sin(a) * 6, 2, front ? 3 : 2, front ? i % 2 ? '#ffd86b' : '#d0912f' : '#8f5a22'); } disc(g, x, b - 14, 2, '#ffd86b');
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + .3, cx = Math.round(x + Math.cos(a) * 22), cy = Math.round(b + Math.sin(a) * 6); candleArt(g, cx, cy, 6); flame(cx, cy - 6, time, i + x, 8); }
    for (let i = 0; i < 9; i++) rect(g, x - 16 + i * 4, b + 5 + Math.round(Math.sin(i / 8 * Math.PI) * 4), 3, 2, i % 2 ? '#2f7a4a' : '#469468'); rect(g, x - 1, b + 9, 3, 4, '#d2433f'); glow(g, x, b, 48, '#ff9a3c', .34, .7);
  };
  const votives = (x, b, time) => { for (let i = 0; i < Math.min(12, candles); i++) flame(x - 10 + i % 4 * 7, b - 16 - Math.floor(i / 4) * 6, time, i * 3, 8); };
  let candles = 0;                                         // how many you have lit
  function furnish({ cg, objects, block, still, lights, canvasOf }) {
    build(); floor(cg);
    for (const y of BAYS) { objects.push({ y, x: LEFT, top: y - HIGH, w: RIGHT - LEFT, h: HIGH, art: bay, still: true, deep: 7, overhead: true, flat: true }); for (const x of PILLARS) block(x - 7, y - 6, 14, 8); }
    for (const [x, y, up] of [[MID, 214, 132], [MID, 286, 126]]) { objects.push({ y, x: x - 50, top: y - up - 122, w: 100, h: 160, overhead: true, draw: (_, time) => chandelier(time, x, y - up) }); lights.push({ x, y, r: 92, level: () => .7, up: up - 30 }); }
    const tree = canvasOf(60, 72), bulbs = bigTree(tree.getContext('2d'), 30, 70, 70, 24, 6);
    objects.push({ y: 172, x: 262, top: 100, w: 60, h: 76, art: tree, artX: 262, artTop: 102, draw: (_, time) => { g.save(); g.translate(262, 102); g.drawImage(tree, 0, 0); treeLit(g, 30, 70, bulbs, 1, settings.calm ? 0 : time, 70); g.restore(); glow(g, 292, 104, 18, '#ffe49a', .6); } }); block(284, 164, 17, 9); lights.push({ x: 292, y: 172, r: 44, up: 26, level: () => .8, hue: '#d9772e' });
    still(76, 202, 16, 122, 322, p => { for (let y = 202; y < 306; y++) px(p, 84, y, 1, 1, y % 5 < 2 ? '#8a6a34' : '#d9b45c'); for (let j = 0; j < 14; j++) px(p, 83, 286 + j, 3, 1, (j >> 2) % 2 ? '#d2433f' : '#fffaf0'); px(p, 82, 306, 5, 6, '#e0a83c'); px(p, 82, 310, 1, 3, '#fff0a8'); px(p, 86, 310, 1, 3, '#8f5a22'); });
    // moonlight: one patch of colour on the floor for each window on the right, and candle light on the walls
    for (const y of [159, 229, 296]) { lights.push({ x: LEFT, y, r: 50, up: 62, level: () => .85 }, { x: RIGHT, y, r: 54, up: 62, level: () => .9 }); }
    for (const [x, up, r] of panes) lights.push({ x, y: BACK, r: Math.max(34, r), up, level: () => .8 });
  }
  function walls() {                                       // drawn after the floor, before anything that stands on it
    for (const x of [LEFT, RIGHT]) View.along(side, x, BACK, x === LEFT ? .3 : .22);
    View.board(back, LEFT, BACK - HIGH, BACK);
  }
  // Beams through the right-hand windows, crossing the nave: coloured on the floor, dusty in the air.
  let air;
  function beams(time) {                                 // painted small and drawn large: cheap, and soft at the edges
    const breathe = settings.calm ? 1 : .92 + Math.sin(time * .5) * .08; air ||= sketch(W, H); if (air.width !== W || air.height !== H) { air.width = W; air.height = H; }
    const p = air.getContext('2d'); p.clearRect(0, 0, W, H); p.globalCompositeOperation = 'lighter';
    for (const [i, y] of [159, 229, 296].entries()) for (const [k, c] of ['#3f74d0', '#c93a7a', '#e0a83c'].entries()) {
      const at = y - 7 + k * 7, near = 300 - i * 14, far = near - 46, X = (x, z) => View.X(x, z), Y = (z, h) => View.Y(z, h);
      const f = p.createLinearGradient(X(RIGHT, at), Y(at, 70), X(far, at + 14), Y(at + 14)); f.addColorStop(0, c + '00'); f.addColorStop(.16, c); f.addColorStop(1, c + '00');
      for (const w of [2, 5, 8, 12]) {                     // four thin layers, wider and wider: a soft edge
        const y0 = at - w / 2, y1 = at + w / 2; p.globalAlpha = .034 * breathe; p.fillStyle = f; p.beginPath(); p.moveTo(X(RIGHT, y0), Y(y0, 76 + w * 1.6)); p.lineTo(X(RIGHT, y1), Y(y1, 60 - w * 1.6)); p.lineTo(X(near + w, y1 + 14), Y(y1 + 14)); p.lineTo(X(far - w, y0 + 14), Y(y0 + 14)); p.fill();
        p.globalAlpha = .085 * breathe; p.fillStyle = c; p.beginPath(); for (const [x, z] of [[near + w, y0 + 14], [near + w - 6, y1 + 14], [far - w, y1 + 14], [far - w + 6, y0 + 14]]) p.lineTo(X(x, z), Y(z)); p.fill();
      }
    }
    p.globalCompositeOperation = 'source-over'; g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.drawImage(air, 0, 0, W, H); g.restore();
    for (let i = 0; i < 40; i++) {                         // dust, bright only where a beam passes
      const t = settings.calm ? 0 : time, n = noise(i, 7), y = 170 + noise(i, 8) * 150, x = 260 + n * 116 + Math.sin(t * .2 + i) * 9, h = ((x - 240) * .62 + noise(i, 9) * 24 + Math.sin(t * .3 + i * 2) * 5);
      g.globalAlpha = .2 + .4 * Math.abs(Math.sin(t * .6 + i)); View.dot(x, y, 1, 1, i % 3 ? '#ffe9c0' : '#c9dcff', h);
    }
    g.globalAlpha = 1;
  }
  return { LEFT, RIGHT, BACK, FRONT, MID, ROWS, PEWS, SEATS, BAYS, furnish, walls, beams, votives, get candles() { return candles; }, set candles(n) { candles = n; } };
})();

'use strict';
// Everything that furnishes the world: big buildings, fences, benches, carts. x is the middle, b the ground line.
const BRICK = { light: '#9a5a5c', mid: '#7a434e', dark: '#54303f' }, CREAM = { light: '#efe0c2', mid: '#cdb692', dark: '#9c8268' }, PLUM = { light: '#8a5a7c', mid: '#6b4366', dark: '#4a2e4c' }, SLATE = { light: '#5b6a99', mid: '#46527d', dark: '#333c62' };

/* ---------- buildings, tall enough for the people who live in them ---------- */
function planks(p, x, y, w, h, c, style) {
  px(p, x, y, w, h, c.mid);
  if (style === 'log') for (let j = 0; j < h; j += 6) { px(p, x, y + j, w, 2, c.light); px(p, x, y + j + 5, w, 1, c.dark); for (let i = 0; i < w; i += 17) px(p, x + (i + j * 3) % w, y + j + 3, 5, 1, c.dark); }
  if (style === 'plank') for (let i = 0; i < w; i += 6) { px(p, x + i, y, 1, h, c.dark); px(p, x + i + 1, y, 1, h, c.light); for (let j = 0; j < 2; j++) px(p, x + i + 3, y + Math.floor(noise(x + i, j) * h), 1, 3, c.dark); }
  if (style === 'stone') for (let j = 0; j < h; j += 6) for (let i = -(j / 6 % 2) * 5; i < w; i += 10) { const l = Math.max(0, i), r = Math.min(w, i + 9), n = noise(i + x, j); if (r <= l) continue; px(p, x + l, y + j, r - l, 5, n > .7 ? c.light : n < .2 ? c.dark : c.mid); px(p, x + l, y + j, r - l, 1, c.light); px(p, x + l, y + j + 5, r - l, 1, c.dark); }
  if (style === 'timber') { px(p, x, y, w, h, CREAM.mid); for (let i = 0; i < w * h / 26; i++) px(p, x + noise(i, x) * (w - 3) | 0, y + noise(x, i) * h | 0, 3, 1, i % 3 ? CREAM.light : '#bda583'); for (let i = 0; i <= w; i += Math.floor(w / 4)) px(p, Math.min(x + w - 3, x + i), y, 3, h, c.mid); px(p, x, y, w, 2, c.mid); px(p, x, y + h - 9, w, 2, c.mid); }
  p.fillStyle = 'rgba(28,22,56,.3)'; p.fillRect(x, y, Math.round(w * .16), h); p.fillRect(x, y, w, 4);                 // shade under the eaves and away from the moon
  px(p, x, y + h - 4, w, 4, STONE.dark); for (let i = 2; i < w - 4; i += 8) px(p, x + i, y + h - 4, 6, 2, STONE.mid);     // footing
}
function snowRoof(p, x, y, w, h, c, slope, seed) {        // shingles below, snow on top; y is the eave
  for (let j = 0; j < h; j++) {
    const inset = Math.round((h - j) * slope), l = x + inset, n = w - inset * 2, row = Math.floor(j / 4);
    px(p, l, y - h + j, n, 1, j % 4 === 3 ? c.dark : c.mid);
    if (j % 4 < 3) for (let i = (row % 2) * 4; i < n; i += 8) { px(p, l + i, y - h + j, 1, 1, c.dark); if (j % 4 === 0) px(p, l + i + 1, y - h + j, 6, 1, c.light); }
    const line = i => h * .6 + Math.sin((i + seed * 9) * .11) * 4 + Math.sin((i + seed) * .31) * 2;
    for (let i = 0; i < n; i++) if (j < line(l + i - x)) { const edge = line(l + i - x) - j, lit = i / n + (bayer(i, j) - .5) * .3; px(p, l + i, y - h + j, 1, 1, edge < 2 ? SNOW.shade : lit > .6 || j < 2 ? SNOW.hi : lit > .28 ? SNOW.light : SNOW.mid); }
  }
  for (let i = 0; i < w; i++) { const n = noise(i >> 1, seed); px(p, x + i, y - 1, 1, 3, SNOW.light); px(p, x + i, y - 1, 1, 1, SNOW.hi); if (n > .72) px(p, x + i, y + 2, 1, 1 + Math.floor(noise(i, seed) * 4), '#cfe6f4'); else if (n > .3) px(p, x + i, y + 2, 1, 1, SNOW.mid); }
}
function gable(p, cx, y, w, h, c, style, seed) {          // a front with a pointed roof
  for (let j = 0; j <= h; j++) { const half = Math.round(w / 2 * j / h); px(p, cx - half, y - h + j, half * 2, 1, c.mid); if (style === 'plank') for (let i = -half; i < half; i++) if ((i + 600) % 6 === 0) px(p, cx + i, y - h + j, 1, 1, c.dark); if (style === 'stone' && j % 6 === 5) px(p, cx - half, y - h + j, half * 2, 1, c.dark); }
  for (let j = -4; j <= h + 3; j++) { const half = Math.round((w / 2 + 1) * j / h) + 5; for (const s of [-1, 1]) { const l = s < 0 ? cx - half : cx + half - 7; px(p, l, y - h + j, 7, 1, s < 0 ? SNOW.mid : SNOW.light); px(p, s < 0 ? l + 7 : l - 2, y - h + j, 2, 1, WOOD.dark); if (s > 0) px(p, l + 5, y - h + j, 2, 1, SNOW.hi); } }
  px(p, cx - 4, y - h - 6, 8, 3, SNOW.hi);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) if (noise(k, seed + s) > .4) px(p, cx + s * (w / 2 + 2) - 5 + k, y + 4, 1, 1 + Math.floor(noise(k, seed) * 5), '#cfe6f4');
}
function stack(p, x, y, h) {                              // brick chimney with a snow cap
  px(p, x - 1, y, 12, h, WOOD.line); px(p, x, y, 10, h, BRICK.mid); px(p, x + 7, y, 3, h, BRICK.light); for (let j = 3; j < h; j += 4) { px(p, x, y + j, 10, 1, BRICK.dark); px(p, x + (j % 8 ? 3 : 6), y + j - 3, 1, 3, BRICK.dark); }
  px(p, x - 2, y - 1, 14, 3, BRICK.dark); px(p, x - 2, y - 4, 14, 4, SNOW.light); px(p, x - 1, y - 5, 12, 2, SNOW.hi);
}
function bigDoor(p, cx, b, w, h, c, wreath) {
  px(p, cx - (w >> 1) - 3, b - h - 3, w + 6, h + 3, WOOD.line); px(p, cx - (w >> 1) - 2, b - h - 2, w + 4, h + 2, WOOD.light); px(p, cx - (w >> 1), b - h, w, h, c);
  for (let i = 3; i < w; i += 4) px(p, cx - (w >> 1) + i, b - h, 1, h, 'rgba(20,10,30,.35)'); px(p, cx - (w >> 1), b - h, w, 2, 'rgba(20,10,30,.35)');
  px(p, cx + (w >> 1) - 4, b - (h >> 1) + 1, 2, 2, '#ffd27a'); px(p, cx - (w >> 1) - 4, b - 1, w + 8, 3, STONE.mid); px(p, cx - (w >> 1) - 4, b - 1, w + 8, 1, SNOW.hi);
  if (wreath) wreathArt(p, cx, b - h + 9);
}
function wreathArt(p, x, y) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; px(p, Math.round(x + Math.cos(a) * 3.6) - 1, Math.round(y + Math.sin(a) * 3.6) - 1, 2, 2, i % 3 ? '#2f7a4a' : '#469468'); } for (const [i, j] of [[-4, 0], [3, -2], [1, -4]]) px(p, x + i, y + j, 1, 1, '#ff5f52'); px(p, x - 2, y + 3, 4, 2, '#e8483f'); }
function pane(p, { x, y, w, h }, shutter, box) {          // window with shutters and a snowy box of greenery
  if (shutter) for (const l of [x - 6, x + w + 2]) { px(p, l, y - 1, 4, h + 2, shutter); for (let j = 1; j < h; j += 2) px(p, l + 1, y + j, 2, 1, 'rgba(20,10,30,.35)'); }
  px(p, x - 2, y - 2, w + 4, h + 4, WOOD.line); px(p, x - 1, y - 1, w + 2, h + 2, WOOD.light); px(p, x, y, w, h, '#1c2c55'); px(p, x + w - 3, y + 1, 1, 3, '#48699b'); px(p, x + w - 2, y + 1, 1, 2, '#48699b');
  if (box) { px(p, x - 2, y + h + 1, w + 4, 4, WOOD.dark); for (let i = -2; i < w + 2; i++) { const n = noise(i, y); px(p, x + i, y + h - (n > .6 ? 1 : 0), 1, 2, n > .85 ? '#ff5f52' : '#2f7a5a'); } px(p, x - 2, y + h + 1, w + 4, 1, SNOW.hi); } else { px(p, x - 3, y + h + 2, w + 6, 2, SNOW.light); px(p, x - 3, y + h + 2, w + 6, 1, SNOW.hi); }
}
const garland = (x, y, w, sag = 3) => Array.from({ length: Math.floor(w / 9) + 1 }, (_, i) => { const t = i / Math.floor(w / 9); return [Math.round(x + t * w), Math.round(y + Math.sin(t * Math.PI * 3) ** 2 * sag)]; });
function cottage(p, x, b, { w, wallH, roofH, walls, style, roof, door, shutter, dormer, seed }) {
  stack(p, x + Math.round(w * .74), b - wallH - roofH - 8, 26);
  planks(p, x, b - wallH, w, wallH, walls, style); px(p, x - 1, b - wallH, 1, wallH, WOOD.line); px(p, x + w, b - wallH, 1, wallH, WOOD.line);
  snowRoof(p, x - 7, b - wallH + 3, w + 14, roofH, roof, .42, seed);
  const cx = x + (w >> 1), y = b - wallH + 13, windows = [{ x: x + 10, y, w: 12, h: 11 }, { x: x + w - 22, y, w: 12, h: 11 }];
  windows.forEach(v => pane(p, v, shutter, true)); bigDoor(p, cx, b, 14, 24, door, true);
  px(p, cx - 13, b - 32, 26, 3, WOOD.dark); px(p, cx - 14, b - 35, 28, 4, SNOW.light); px(p, cx - 13, b - 36, 26, 2, SNOW.hi); for (const s of [-12, 10]) px(p, cx + s, b - 30, 2, 5, WOOD.dark);
  if (dormer) { const d = { x: cx - 5, y: b - wallH - Math.round(roofH * .5), w: 10, h: 8 }; planks(p, cx - 9, d.y - 4, 18, 16, walls, 'plank'); gable(p, cx, d.y - 2, 18, 8, walls, '', 2); pane(p, d); windows.push(d); }
  return { windows, smoke: [x + Math.round(w * .74) + 5, b - wallH - roofH - 13], bulbs: garland(x - 3, b - wallH + 5, w + 5), shape: { wall: wallH, roof: roofH, hip: true, walls, style, tiles: roof, shutter, seed } };
}
const HOMES = {
  home: { w: 80, h: 72, draw: (p, x, b) => cottage(p, x, b, { w: 80, wallH: 38, roofH: 34, walls: LOG, style: 'log', roof: { light: '#6d8a86', mid: '#4d6b6c', dark: '#36505a' }, door: '#3f7a5c', shutter: '#3f7a5c', dormer: true, seed: 4 }) },
  granny: { w: 84, h: 72, draw: (p, x, b) => cottage(p, x, b, { w: 84, wallH: 38, roofH: 34, walls: PLUM, style: 'timber', roof: { light: '#a35c62', mid: '#80424f', dark: '#5a2f42' }, door: '#a8434a', shutter: '#6b8f7a', dormer: false, seed: 11 }) },
  ranger: { w: 76, h: 68, draw: (p, x, b) => cottage(p, x, b, { w: 76, wallH: 36, roofH: 32, walls: LOG, style: 'log', roof: { light: '#6f7a4c', mid: '#525f3c', dark: '#3b4733' }, door: '#8a5a3c', shutter: '', dormer: false, seed: 7 }) },
  post: { w: 70, h: 74, draw(p, x, b) {
    const r = cottage(p, x, b, { w: 70, wallH: 38, roofH: 34, walls: TEAL, style: 'plank', roof: SLATE, door: '#a94a48', shutter: '#e9dcc4', dormer: false, seed: 8 }), cx = x + 35;
    px(p, cx - 13, b - 62, 27, 18, WOOD.line); px(p, cx - 12, b - 61, 25, 16, '#f7efe2'); for (let i = 0; i < 13; i++) { px(p, cx - 12 + i, b - 61 + Math.floor(i * .65), 1, 1, '#a98f86'); px(p, cx + 12 - i, b - 61 + Math.floor(i * .65), 1, 1, '#a98f86'); } disc(p, cx, b - 52, 3, '#e8483f'); px(p, cx - 14, b - 64, 29, 3, SNOW.hi);
    return r;
  } },
  workshop: { w: 96, h: 88, draw(p, x, b) {
    const cx = x + 48; stack(p, x + 76, b - 84, 34); planks(p, x, b - 42, 96, 42, RED, 'plank'); gable(p, cx, b - 41, 96, 44, RED, 'plank', 3);
    px(p, x, b - 43, 96, 2, '#f7efe2'); px(p, x - 1, b - 42, 1, 42, WOOD.line); px(p, x + 96, b - 42, 1, 42, WOOD.line);
    bigDoor(p, cx, b, 26, 28, '#b98549', false); px(p, cx, b - 28, 1, 28, WOOD.line); for (const s of [-1, 1]) for (let i = 0; i < 11; i++) px(p, cx + s * (2 + i) - (s < 0 ? 1 : 0), b - 25 + i * 2, 2, 2, '#f7efe2');
    for (const s of [-21, 17]) { for (let j = 0; j < 30; j++) px(p, cx + s, b - 30 + j, 4, 1, (j + 60 >> 2) % 2 ? '#e8483f' : '#f7efe2'); px(p, cx + s, b - 32, 4, 2, SNOW.hi); }
    px(p, cx - 25, b - 40, 51, 8, WOOD.line); px(p, cx - 24, b - 39, 49, 6, WOOD.light); for (let i = 0; i < 7; i++) px(p, cx - 20 + i * 6, b - 38, 4, 4, ['#ffd86b', '#e8483f', '#8ff08a', '#67d6ff'][i % 4]); px(p, cx - 26, b - 42, 53, 3, SNOW.hi);
    const windows = [{ x: x + 8, y: b - 28, w: 12, h: 11 }, { x: x + 76, y: b - 28, w: 12, h: 11 }, { x: cx - 7, y: b - 66, w: 14, h: 12 }]; windows.forEach((v, i) => pane(p, v, '', i < 2));
    return { windows, smoke: [x + 81, b - 89], bulbs: [...garland(x + 2, b - 45, 90, 2)], shape: { wall: 41, roof: 44, walls: RED, style: 'plank', tiles: RED, seed: 3 } };
  } },
  tower: { w: 46, h: 124, draw(p, x, b) {
    const cx = x + 23; planks(p, x, b - 86, 46, 86, STONE, 'stone'); for (const l of [x - 2, x + 43]) { px(p, l, b - 86, 5, 86, STONE.light); for (let j = 0; j < 86; j += 7) px(p, l, b - 86 + j, 5, 1, STONE.dark); }
    gable(p, cx, b - 85, 46, 34, SLATE, 'stone', 5); for (const y of [40, 86]) { px(p, x - 4, b - y, 54, 4, STONE.dark); px(p, x - 4, b - y - 3, 54, 4, SNOW.light); px(p, x - 3, b - y - 4, 52, 2, SNOW.hi); }
    disc(p, cx, b - 63, 15, WOOD.line); disc(p, cx, b - 63, 14, WOOD.light); disc(p, cx, b - 63, 12, '#33406b'); bigDoor(p, cx, b, 14, 25, '#5b3a4a', true); px(p, cx, b - 128, 1, 9, WOOD.line); px(p, cx - 3, b - 125, 8, 2, '#ffc75c');
    const windows = [{ x: cx - 5, y: b - 97, w: 10, h: 9 }]; windows.forEach(v => pane(p, v));
    return { windows, clock: [cx, b - 63, 12], bulbs: garland(x - 2, b - 38, 48), shape: { wall: 85, roof: 34, walls: STONE, style: 'stone', tiles: SLATE, seed: 5 } };
  } },
  stall: { w: 60, h: 50, draw(p, x, b) {
    px(p, x + 3, b - 34, 54, 22, '#3b2338'); for (const j of [28, 20]) px(p, x + 5, b - j, 50, 1, WOOD.mid);
    [['#e8483f', 9], ['#f7efe2', 15], ['#4fa36b', 21], ['#e0ad72', 30], ['#3f86a8', 37], ['#f7efe2', 44], ['#e8483f', 49]].forEach(([c, i], n) => { px(p, x + i, b - 33, 4, 5, c); px(p, x + i, b - 33, 1, 5, 'rgba(255,255,255,.4)'); if (n % 2) px(p, x + i, b - 24, 5, 4, '#f7efe2'); });
    px(p, x + 1, b - 36, 3, 36, WOOD.mid); px(p, x + 56, b - 36, 3, 36, WOOD.light); px(p, x, b - 14, 60, 14, WOOD.mid); for (let i = 5; i < 60; i += 7) { px(p, x + i, b - 13, 1, 13, WOOD.dark); px(p, x + i + 1, b - 13, 1, 13, WOOD.light); } px(p, x - 2, b - 16, 64, 3, WOOD.hi); px(p, x - 2, b - 13, 64, 1, WOOD.line);
    px(p, x + 21, b - 11, 18, 9, WOOD.line); px(p, x + 22, b - 10, 16, 7, '#f7efe2'); px(p, x + 26, b - 8, 6, 4, '#844c30'); px(p, x + 32, b - 7, 2, 2, '#844c30'); disc(p, x + 12, b - 20, 4, '#c98a52'); px(p, x + 8, b - 25, 9, 2, WOOD.hi); px(p, x + 45, b - 19, 5, 4, '#e8483f'); px(p, x + 51, b - 19, 4, 4, '#f7efe2');
    for (let i = 0; i < 68; i++) { const c = (i >> 3) % 2, drop = [10, 11, 12, 12, 12, 12, 11, 10][i % 8]; px(p, x - 4 + i, b - 47, 1, drop, c ? '#f7efe2' : '#d2433f'); px(p, x - 4 + i, b - 38, 1, Math.max(1, drop - 9), c ? '#c9b8c0' : '#972f3f'); }
    px(p, x - 3, b - 50, 66, 4, SNOW.light); px(p, x - 1, b - 51, 62, 2, SNOW.hi);
    return { windows: [], bulbs: garland(x - 2, b - 35, 63, 2) };
  } },
};
function clockBig(p, [x, y, r], level) {
  p.globalAlpha = level; disc(p, x, y, r, '#ffdc86'); disc(p, x, y, r - 2, '#fff3c4'); p.globalAlpha = 1;
  for (let i = 0; i < 12; i++) px(p, Math.round(x + Math.sin(i * .5236) * (r - 2)), Math.round(y - Math.cos(i * .5236) * (r - 2)), 1, 1, WOOD.line);
  limb(p, x, y, x, y - r + 4, 1, WOOD.line); limb(p, x, y, x - 3, y - 5, 1, WOOD.line); px(p, x, y, 1, 1, '#e8483f');
}
function homeLit(v, level, time) {                        // light in the windows and on the snow; view.js adds the smoke
  v.windows.forEach(w => { windowLit(g, w, level); glow(g, w.x + w.w / 2, w.y + w.h / 2, 17, '#ff9a3c', level * .3); });
  if (v.clock) { clockBig(g, v.clock, level); glow(g, v.clock[0], v.clock[1], 30, '#ff9a3c', level * .3); }
  v.bulbs?.forEach(([x, y], k) => { const on = level > .5 && (settings.calm || Math.sin(time * 1.6 + k * 2.1) > -.8); rect(g, x, y, 2, 2, on ? BULBS[k % 4] : '#5a4a60'); if (on) glow(g, x, y, 5, BULBS[k % 4], level * .3); });
  v.glass?.forEach(({ c, cx, b }) => { g.globalAlpha = level; g.drawImage(c, cx - (c.width >> 1), b - c.height); g.globalAlpha = 1; });
  v.glows?.forEach(([x, y, r, c, a, squash]) => glow(g, x, y, r, c, a * level, squash));
  glow(g, v.x + v.w / 2, v.base + 5, 46, '#d9772e', level * .32, .28);
}
function streetLamp(p, x, b) {
  px(p, x - 1, b - 36, 3, 36, '#26314f'); px(p, x + 1, b - 36, 1, 36, '#4a5a8c'); px(p, x - 3, b - 3, 7, 3, '#26314f'); px(p, x - 2, b - 5, 5, 2, '#26314f'); px(p, x - 4, b - 38, 9, 2, '#26314f');
  px(p, x - 4, b - 47, 9, 9, '#26314f'); px(p, x - 3, b - 46, 7, 8, '#3a4a78'); px(p, x, b - 46, 1, 8, '#26314f'); px(p, x - 5, b - 49, 11, 2, '#26314f'); px(p, x - 4, b - 51, 9, 3, SNOW.hi); px(p, x - 2, b - 52, 5, 1, SNOW.hi);
  px(p, x - 4, b - 31, 4, 1, '#26314f'); wreathArt(p, x + 1, b - 29);
}
function streetLit([x, b], level) { g.globalAlpha = level; rect(g, x - 3, b - 46, 7, 8, '#ffd27a'); rect(g, x - 1, b - 44, 3, 5, '#fff6cf'); g.globalAlpha = 1; glow(g, x, b - 42, 26, '#ff9a3c', .36 * level); glow(g, x, b + 1, 34, '#d9772e', .32 * level, .32); }

/* ---------- things that stand about ---------- */
let dry = false;                                          // under a roof of rock nothing wears snow
const cap = () => dry ? WOOD.light : SNOW.hi;
const crateArt = (p, x, y, w, h, c = WOOD) => { px(p, x, y, w, h, WOOD.line); px(p, x + 1, y + 1, w - 2, h - 2, c.mid); px(p, x + 1, y + 1, w - 2, 1, c.light); for (let j = 4; j < h - 2; j += 4) px(p, x + 1, y + j, w - 2, 1, c.dark); limb(p, x + 2, y + h - 3, x + w - 4, y + 2, 1, c.light); px(p, x, y - 1, w, 2, cap()); };
const barrelArt = (p, x, b, top) => { px(p, x - 5, b - 13, 11, 13, WOOD.line); px(p, x - 4, b - 12, 9, 11, WOOD.mid); px(p, x + 2, b - 12, 2, 11, WOOD.light); for (const j of [10, 4]) px(p, x - 5, b - j, 11, 1, '#8b93ab'); px(p, x - 4, b - 14, 9, 2, top || cap()); };
const giftArt = (p, x, b, w, h, c, r) => { px(p, x, b - h, w, h, WOOD.line); px(p, x + 1, b - h + 1, w - 2, h - 2, c); px(p, x + w - 3, b - h + 1, 2, h - 2, 'rgba(255,255,255,.22)'); px(p, x + (w >> 1) - 1, b - h, 2, h - 1, r); px(p, x + 1, b - (h >> 1) - 1, w - 2, 2, r); px(p, x + (w >> 1) - 3, b - h - 2, 2, 2, r); px(p, x + (w >> 1) + 1, b - h - 2, 2, 2, r); };
const snowLine = (p, x, y, w) => { px(p, x, y, w, 2, SNOW.light); px(p, x, y, w, 1, SNOW.hi); };
const SHEEP = ['.....www...', '.wwwwwwkk..', 'wwwwwwwkek.', 'wwwwwwwkkk.', 'wwwwwwww...', '.wwwwww....'];
function sheep(p, x, b, { flip, step = 0 }) { sprite(p, [...SHEEP, ['.k..k......', 'k....k.....', '.k..k......', '..kk.......'][step], ['.k..k......', 'k....k.....', '.k..k......', '..kk.......'][step]], { w: '#efe6dc', k: '#3a2f44', e: '#ffffff' }, x - 5, b - 7, flip); }

// [half width, height above ground, blocked box as [left, up, width, depth], painter, { label, says, depth below }]
// How far back the boxy things reach; view.js gives these real sides. The rest already show their own roundness.
const DEEP = { crates: 9, gifts: 3, hay: 10, market: 13, fort: 6, bench: 2, woodpile: 11, trough: 6, board: 3, cart: 9, picks: 6, postbox: 6, mailbox: 4, birdtable: 5, fallen: 4, tent: 14, picket: 1, fenceH: 1, timber: 5, arch: 4, icefall: 6 };
const PROPS = {
  fenceH: [9, 13, [-9, 4, 18, 5], (p, x, b) => { for (const j of [10, 5]) { px(p, x - 8, b - j, 17, 2, WOOD.light); px(p, x - 8, b - j + 2, 17, 1, WOOD.line); } for (const i of [-8, 0, 7]) { px(p, x + i, b - 12, 2, 12, WOOD.mid); px(p, x + i, b - 13, 2, 2, SNOW.hi); } }],
  fenceV: [3, 14, [-3, 14, 6, 15], (p, x, b) => { px(p, x, b - 13, 2, 13, WOOD.mid); px(p, x + 1, b - 13, 1, 13, WOOD.light); px(p, x, b - 14, 2, 2, SNOW.hi); px(p, x, b - 5, 2, 5, WOOD.dark); }],
  picket: [9, 11, [-9, 4, 18, 5], (p, x, b) => { px(p, x - 9, b - 7, 18, 1, '#c9b8c0'); px(p, x - 9, b - 3, 18, 1, '#c9b8c0'); for (let i = -8; i < 9; i += 4) { px(p, x + i, b - 10, 2, 10, '#efe3d6'); px(p, x + i, b - 10, 1, 10, '#fffaf0'); px(p, x + i, b - 11, 2, 1, SNOW.hi); } }],
  bench: [11, 13, [-10, 5, 21, 6], (p, x, b) => { px(p, x - 10, b - 12, 21, 3, WOOD.light); px(p, x - 10, b - 9, 21, 1, WOOD.line); px(p, x - 10, b - 6, 21, 3, WOOD.hi); px(p, x - 10, b - 3, 21, 1, WOOD.dark); for (const i of [-9, 8]) px(p, x + i, b - 12, 2, 12, '#26314f'); snowLine(p, x - 10, b - 13, 21); }, { label: 'Sit', act: 'sit' }],
  barrels: [13, 18, [-12, 6, 25, 7], (p, x, b) => { barrelArt(p, x - 5, b - 2); barrelArt(p, x + 6, b, '#d2433f'); for (const i of [2, 5, 8]) px(p, x + i, b - 15, 2, 2, '#e8635a'); }, { label: 'Look', says: 'Apples, for the reindeer. Mostly.' }],
  crates: [14, 27, [-13, 7, 27, 8], (p, x, b) => { crateArt(p, x - 13, b - 12, 14, 12); crateArt(p, x + 2, b - 12, 12, 12); crateArt(p, x - 7, b - 24, 13, 12); }, { label: 'Look', says: 'Stamped: THIS WAY UP. It is not.' }],
  gifts: [15, 19, [-14, 6, 29, 7], (p, x, b) => { giftArt(p, x - 14, b, 13, 11, '#3f86a8', '#ffd86b'); giftArt(p, x + 1, b, 14, 13, '#d2433f', '#f7efe2'); giftArt(p, x - 7, b - 10, 11, 7, '#4fa36b', '#ffd86b'); }, { label: 'Shake', says: 'Rattle, rattle... quack?' }],
  woodpile: [17, 18, [-16, 7, 33, 8], (p, x, b) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const cx = x - 14 + r * 3 + i * 6, y = b - 4 - r * 5; disc(p, cx, y, 3, WOOD.line); disc(p, cx, y, 2, '#e0ad72'); px(p, cx, y, 1, 1, WOOD.mid); } for (let i = -9; i < 10; i++) px(p, x + i, b - 18 - (Math.abs(i) < 6 ? 1 : 0), 1, 2, SNOW.hi); }],
  well: [15, 38, [-13, 9, 27, 10], (p, x, b) => { disc(p, x, b - 5, 13, WOOD.line, .5); planks(p, x - 12, b - 12, 25, 12, STONE, 'stone'); disc(p, x, b - 12, 12, STONE.light, .34); disc(p, x, b - 12, 9, '#141a38', .34); for (const i of [-11, 9]) px(p, x + i, b - 32, 2, 20, WOOD.mid); px(p, x - 9, b - 24, 18, 2, WOOD.light); px(p, x, b - 22, 1, 8, '#e0ad72'); px(p, x - 2, b - 16, 5, 4, WOOD.dark); for (let j = 0; j < 8; j++) px(p, x - 6 - j, b - 38 + j, 13 + j * 2, 1, j < 5 ? SNOW.hi : SNOW.mid); }, { label: 'Shout', says: 'HELLO! ...hello ...hello ...who is this?' }],
  board: [15, 29, [-13, 4, 27, 5], (p, x, b) => { for (const i of [-12, 10]) px(p, x + i, b - 26, 3, 26, WOOD.dark); px(p, x - 14, b - 26, 29, 17, WOOD.line); px(p, x - 13, b - 25, 27, 15, WOOD.light); [['#f7efe2', -11, -23, 7, 8], ['#ffe9a8', -2, -22, 6, 6], ['#f7efe2', 6, -24, 6, 9], ['#bfe0c8', -3, -15, 8, 4]].forEach(([c, i, j, w, h]) => { px(p, x + i, b + j, w, h, c); px(p, x + i + 1, b + j + 2, w - 2, 1, '#a98f86'); px(p, x + i + (w >> 1), b + j, 1, 1, '#e8483f'); }); px(p, x - 15, b - 28, 31, 3, SNOW.hi); }, { label: 'Read', act: 'board' }],
  mailbox: [5, 19, [-3, 3, 6, 4], (p, x, b) => { px(p, x, b - 11, 2, 11, WOOD.mid); px(p, x - 4, b - 17, 9, 7, WOOD.line); px(p, x - 3, b - 16, 7, 5, '#d2433f'); px(p, x + 4, b - 19, 1, 4, '#ffd86b'); snowLine(p, x - 4, b - 18, 9); }, { label: 'Open', says: 'One postcard: "Look under the ice. S."' }],
  postbox: [7, 27, [-6, 5, 12, 6], (p, x, b) => { px(p, x - 6, b - 25, 12, 25, WOOD.line); px(p, x - 5, b - 24, 10, 23, '#d2433f'); px(p, x + 2, b - 24, 3, 23, '#e8635a'); px(p, x - 3, b - 18, 7, 2, WOOD.line); px(p, x - 3, b - 14, 7, 5, '#f7efe2'); px(p, x - 6, b - 3, 12, 3, '#972f3f'); px(p, x - 7, b - 27, 14, 3, SNOW.hi); }, { label: 'Post', says: 'Dear Santa, fewer socks this year.' }],
  sacks: [14, 17, [-13, 5, 27, 6], (p, x, b) => { for (const [i, r, c] of [[-7, 7, '#a7885c'], [6, 7, '#8f7350'], [0, 6, '#bd9c6c']]) { const y = b - r - (i ? 0 : 3); disc(p, x + i, y, r + 1, WOOD.line); disc(p, x + i, y, r, c); px(p, x + i - 2, y - r - 1, 5, 2, WOOD.line); px(p, x + i - 3, y - 1, 7, 5, '#f7efe2'); px(p, x + i, y + 1, 1, 1, '#e8483f'); } }, { label: 'Peek', says: 'Every letter says the same thing: PUPPY.' }],
  cart: [21, 24, [-19, 7, 38, 8], (p, x, b) => { for (const [i, h, c] of [[-13, 7, '#4fa36b'], [-5, 9, '#d2433f'], [4, 6, '#3f86a8']]) giftArt(p, x + i, b - 13, 9, h, c, '#ffd86b'); px(p, x - 17, b - 14, 32, 8, WOOD.line); px(p, x - 16, b - 13, 30, 6, WOOD.light); px(p, x - 16, b - 10, 30, 1, WOOD.dark); limb(p, x + 14, b - 9, x + 19, b - 3, 2, WOOD.mid); for (const i of [-9, 7]) { disc(p, x + i, b - 5, 5, WOOD.line); disc(p, x + i, b - 5, 3, WOOD.mid); px(p, x + i - 3, b - 5, 7, 1, WOOD.hi); px(p, x + i, b - 8, 1, 7, WOOD.hi); } }],
  sledge: [13, 9, [-11, 4, 23, 5], (p, x, b) => { sledArt(p, x, b - 1); px(p, x - 9, b - 8, 19, 2, WOOD.hi); }],
  cane: [6, 33, [-3, 3, 6, 4], (p, x, b) => { for (let j = 0; j < 27; j++) px(p, x - 1, b - 1 - j, 3, 1, (j >> 2) % 2 ? '#f7efe2' : '#e8483f'); for (let i = 0; i < 9; i++) { const a = Math.PI * i / 8; px(p, Math.round(x + 3 - Math.cos(a) * 4) - 1, Math.round(b - 28 - Math.sin(a) * 4), 3, 3, i % 4 > 1 ? '#f7efe2' : '#e8483f'); } }, { label: 'Lick', says: 'Your tongue is stuck. Nobody saw. Probably.' }],
  nutcracker: [8, 38, [-6, 5, 12, 6], (p, x, b) => { px(p, x - 7, b - 3, 15, 3, WOOD.dark); px(p, x - 4, b - 11, 3, 8, '#26314f'); px(p, x + 2, b - 11, 3, 8, '#26314f'); px(p, x - 5, b - 23, 11, 12, '#d2433f'); px(p, x + 3, b - 23, 3, 12, '#e8635a'); px(p, x - 5, b - 14, 11, 2, '#ffd86b'); px(p, x, b - 22, 1, 7, '#ffd86b'); for (const i of [-7, 6]) { px(p, x + i, b - 22, 2, 10, '#d2433f'); px(p, x + i, b - 23, 2, 2, '#ffd86b'); } px(p, x - 4, b - 31, 9, 8, '#f0c4a0'); px(p, x - 2, b - 29, 1, 2, WOOD.line); px(p, x + 2, b - 29, 1, 2, WOOD.line); px(p, x - 2, b - 26, 5, 2, '#fffaf0'); px(p, x - 2, b - 24, 5, 2, WOOD.line); px(p, x - 5, b - 38, 11, 7, '#26314f'); px(p, x - 5, b - 32, 11, 1, '#ffd86b'); px(p, x - 1, b - 36, 3, 3, '#ffd86b'); }, { label: 'Salute', says: 'CRACK! Attention!' }],
  gazebo: [32, 62, [-28, 12, 57, 13], (p, x, b) => { disc(p, x, b - 5, 30, WOOD.line, .24); disc(p, x, b - 7, 29, WOOD.mid, .24); for (let i = -26; i < 27; i += 5) px(p, x + i, b - 10, 1, 7, WOOD.dark); for (const i of [-26, -13, 11, 24]) { px(p, x + i, b - 40, 3, 34, '#efe3d6'); px(p, x + i + 2, b - 40, 1, 34, '#fffaf0'); } for (let i = -26; i < 26; i += 4) if (Math.abs(i) > 11) px(p, x + i, b - 17, 1, 9, '#c9b8c0'); px(p, x - 26, b - 18, 15, 2, '#efe3d6'); px(p, x + 13, b - 18, 14, 2, '#efe3d6'); for (let j = 0; j < 19; j++) { const h = 8 + j * 1.25; px(p, Math.round(x - h), b - 58 + j, Math.round(h * 2), 1, j < 12 ? (j < 2 ? SNOW.hi : SNOW.light) : j % 4 === 3 ? RED.dark : RED.mid); px(p, Math.round(x - h), b - 58 + j, Math.round(h * .5), 1, j < 12 ? SNOW.mid : RED.dark); } px(p, x - 1, b - 62, 3, 5, '#ffd86b'); for (let i = -30; i < 31; i++) px(p, x + i, b - 40, 1, 1 + (noise(i, 3) * 3 | 0), SNOW.hi); }, { bulbs: garlandAt => garland(garlandAt[0] - 28, garlandAt[1] - 38, 56) }],
  market: [21, 35, [-18, 8, 37, 9], (p, x, b, n) => { const c = ['#4b8590', '#c9626c', '#6b8f7a', '#7a4a8c'][n]; px(p, x - 17, b - 26, 2, 26, WOOD.mid); px(p, x + 16, b - 26, 2, 26, WOOD.light); px(p, x - 18, b - 12, 37, 12, WOOD.line); px(p, x - 17, b - 11, 35, 10, WOOD.mid); for (let i = -13; i < 17; i += 6) px(p, x + i, b - 11, 1, 10, WOOD.dark); px(p, x - 19, b - 13, 39, 3, WOOD.hi); const goods = [['#e8483f', '#ffc75c', '#8ff08a'], ['#e0ad72', '#c98a52', '#f7efe2'], ['#67d6ff', '#ff5f52', '#ffd86b']][n % 3]; if (n === 3) for (let i = 0; i < 4; i++) { const at = x - 13 + i * 9, h = ['#d2433f', '#3f86a8', '#3a9a52', '#ffc83c'][i]; px(p, at - 3, b - 18, 7, 3, h); px(p, at - 2, b - 20, 5, 2, h); px(p, at - 3, b - 15, 7, 2, '#f7efe2'); px(p, at - 1, b - 22, 3, 2, '#f7efe2'); } else for (let i = 0; i < 8; i++) disc(p, x - 14 + i * 4, b - 15 - i % 2, 2, goods[i % 3]); for (let i = 0; i < 42; i++) { const d = 8 + (i % 7 > 1 && i % 7 < 5 ? 2 : 1); px(p, x - 21 + i, b - 33, 1, d, (i / 7 | 0) % 2 ? '#f7efe2' : c); } px(p, x - 20, b - 35, 40, 3, SNOW.hi); }, { label: 'Browse', says: ['Shiny baubles! You can see your nose in every one.', 'Gingerbread people. They look worried.', 'Snow globes. There is a tiny you inside. Waving.'] }],
  sapling: [8, 23, [-3, 3, 6, 4], (p, x, b, n) => { px(p, x - 1, b - 4, 3, 4, WOOD.dark); const h = 17 + n * 5 % 5; for (let j = 0; j < h; j++) { const half = Math.min(7, 1 + (j % 6) * .8 + Math.floor(j / 6) * 1.6) | 0, y = b - 3 - h + j; px(p, x - half, y, half * 2 + 1, 1, '#1b5148'); px(p, x, y, half + 1, 1, '#2a6b56'); if (j % 6 === 5) px(p, x - half, y, half * 2 + 1, 1, '#0f3338'); if (j % 6 === 1) px(p, x, y, half + 1, 1, SNOW.hi); } }],
  fort: [20, 17, [-19, 8, 39, 9], (p, x, b) => { px(p, x - 19, b - 14, 39, 14, SNOW.shade); for (let r = 0; r < 3; r++) for (let i = -1; i < 5; i++) { const l = Math.max(-19, -19 + i * 9 + r % 2 * 4), w = Math.min(20, -19 + i * 9 + r % 2 * 4 + 8) - l; if (w > 0) { px(p, x + l, b - 14 + r * 5, w, 4, i % 2 ? SNOW.light : '#c6dcee'); px(p, x + l, b - 14 + r * 5, w, 1, SNOW.hi); } } for (const i of [-19, -7, 5, 15]) { px(p, x + i, b - 17, 5, 4, SNOW.light); px(p, x + i, b - 17, 5, 1, SNOW.hi); } }],
  flag: [9, 34, [-2, 2, 4, 3], (p, x, b) => { px(p, x, b - 33, 1, 33, WOOD.light); for (let i = 0; i < 12; i++) px(p, x + 1 + i, b - 32 + Math.round(Math.sin(i * .6)), 1, 8, '#d2433f'); sprite(p, ['.ww.', 'wkwk', '.ww.'], { w: '#fffaf0', k: '#d2433f' }, x + 4, b - 30); }],
  balls: [10, 11, [-8, 4, 17, 5], (p, x, b) => { for (const [i, j] of [[-6, 0], [0, 0], [6, 0], [-3, -5], [3, -5]]) { disc(p, x + i, b - 3 + j, 3, SNOW.mid); disc(p, x + i + 1, b - 4 + j, 2, SNOW.hi); } }],
  trough: [13, 12, [-12, 5, 25, 6], (p, x, b) => { px(p, x - 12, b - 9, 25, 7, WOOD.line); px(p, x - 11, b - 8, 23, 5, WOOD.mid); for (let i = -11; i < 12; i++) px(p, x + i, b - 10 - (noise(i, 4) * 3 | 0), 1, 3, i % 3 ? '#d9b45c' : '#f0d488'); for (const i of [-9, 7]) px(p, x + i, b - 3, 3, 3, WOOD.dark); }],
  hay: [12, 16, [-11, 6, 23, 7], (p, x, b) => { px(p, x - 11, b - 13, 23, 13, '#7a5a34'); px(p, x - 10, b - 12, 21, 11, '#d9b45c'); for (let i = 0; i < 40; i++) px(p, x - 10 + noise(i, 1) * 18 | 0, b - 12 + noise(i, 2) * 11 | 0, 3, 1, i % 2 ? '#f0d488' : '#b8923f'); for (const i of [-5, 5]) px(p, x + i, b - 13, 1, 13, '#d2433f'); for (let i = -11; i < 12; i++) px(p, x + i, b - 15 - (noise(i, 9) > .5 ? 1 : 0), 1, 3, SNOW.hi); }, { label: 'Flop', act: 'flop' }],
  birdtable: [9, 27, [-3, 3, 6, 4], (p, x, b) => { px(p, x, b - 16, 2, 16, WOOD.mid); px(p, x - 8, b - 17, 17, 2, WOOD.light); for (const i of [-6, 5]) px(p, x + i, b - 23, 1, 6, WOOD.mid); for (let j = 0; j < 5; j++) px(p, x - 4 - j, b - 28 + j, 9 + j * 2, 1, SNOW.hi); robin(p, x + 1, b - 18, false); }, { label: 'Whistle', says: 'The robin whistles back. In tune, too.' }],
  dock: [13, 4, null, (p, x, b) => { px(p, x - 12, b - 3, 25, 34, WOOD.line); for (let j = 0; j < 32; j += 4) { px(p, x - 11, b - 2 + j, 23, 3, noise(j, x) > .5 ? WOOD.light : '#96592f'); px(p, x - 11, b - 2 + j, 23, 1, WOOD.hi); } for (const i of [-14, 12]) for (const j of [6, 30]) { px(p, x + i, b + j - 8, 3, 10, WOOD.dark); px(p, x + i, b + j - 9, 3, 2, SNOW.hi); } }, { down: 34, flat: true }],
  hole: [10, 6, [-6, 4, 12, 7], (p, x, b) => { disc(p, x, b, 9, '#cfe6f4', .5); disc(p, x, b, 7, '#17304f', .5); px(p, x - 4, b - 1, 4, 1, '#4f83b8'); }, { down: 6, flat: true, label: 'Fish', act: 'fish' }],
  reeds: [9, 17, null, (p, x, b) => { for (let i = -7; i < 8; i += 2) { const h = 8 + noise(i, x) * 8 | 0; px(p, x + i, b - h, 1, h, i % 4 ? '#8a7a55' : '#6b5f48'); if (noise(x, i) > .5) px(p, x + i, b - h - 2, 1, 4, '#5b3128'); } px(p, x - 8, b - 1, 17, 2, SNOW.light); }],
  stump: [8, 11, [-7, 4, 14, 5], (p, x, b) => { px(p, x - 7, b - 8, 14, 8, WOOD.line); px(p, x - 6, b - 7, 12, 6, WOOD.mid); px(p, x + 2, b - 7, 3, 6, WOOD.light); disc(p, x, b - 8, 6, '#e0ad72', .4); disc(p, x, b - 8, 3, WOOD.light, .4); px(p, x - 5, b - 10, 6, 2, SNOW.hi); }],
  axe: [10, 17, [-7, 4, 14, 5], (p, x, b) => { PROPS.stump[3](p, x, b); limb(p, x, b - 9, x + 7, b - 16, 1, WOOD.hi); px(p, x - 2, b - 12, 4, 4, '#c3cbe0'); }],
  fallen: [23, 14, [-21, 6, 43, 7], (p, x, b) => { px(p, x - 20, b - 10, 41, 10, WOOD.line); px(p, x - 19, b - 9, 39, 8, WOOD.dark); px(p, x - 19, b - 8, 39, 3, WOOD.mid); for (let i = -15; i < 16; i += 6) px(p, x + i, b - 5, 4, 1, WOOD.line); disc(p, x + 20, b - 5, 5, WOOD.line); disc(p, x + 20, b - 5, 4, '#e0ad72'); disc(p, x + 20, b - 5, 2, WOOD.mid); for (let i = -20; i < 19; i++) px(p, x + i, b - 11 - (noise(i >> 2, 1) * 3 | 0), 1, 3, SNOW.hi); limb(p, x - 8, b - 9, x - 12, b - 14, 2, WOOD.dark); }],
  birch: [15, 58, [-4, 4, 8, 5], (p, x, b, n) => { for (let j = 0; j < 46; j++) { px(p, x - 2, b - j, j < 30 ? 5 : 3, 1, '#d8d3dd'); px(p, x + 2, b - j, 1, 1, '#f7f4f8'); if (noise(j, n) > .74) px(p, x - 2, b - j, 1 + noise(n, j) * 3 | 0, 1, '#3a2f44'); } for (const [i, y, i2, y2] of [[-1, 30, -11, 42], [1, 34, 11, 47], [-1, 40, -7, 54], [1, 44, 5, 56], [-6, 36, -13, 37], [7, 42, 13, 41]]) { limb(p, x + i, b - y, x + i2, b - y2, 1, '#8a8098'); px(p, x + i2 - 1, b - y2 - 1, 3, 1, SNOW.hi); } }],
  tent: [25, 34, [-22, 12, 45, 13], (p, x, b) => { triangle(p, x, b - 32, b, x - 24, x + 24, WOOD.line); triangle(p, x, b - 30, b - 1, x - 22, x + 22, '#b98549'); triangle(p, x + 1, b - 29, b - 1, x + 3, x + 22, '#d9a562'); triangle(p, x, b - 22, b - 1, x - 8, x + 7, '#2e1a24'); for (let j = 0; j < 14; j++) { px(p, x - 1 - Math.round(j * .73), b - 32 + j, 4, 2, SNOW.light); px(p, x + Math.round(j * .73), b - 32 + j, 4, 2, SNOW.hi); } limb(p, x - 22, b - 1, x - 25, b, 1, WOOD.light); }, { label: 'Peek', says: 'Somebody small is snoring. There is a tail.' }],
  bridge: [22, 8, null, (p, x, b) => { px(p, x - 21, b - 12, 43, 24, WOOD.line); for (let i = -20; i < 21; i += 5) { px(p, x + i, b - 11, 4, 22, noise(i, 2) > .5 ? WOOD.light : '#96592f'); px(p, x + i, b - 11, 1, 22, WOOD.hi); } for (const j of [-13, 10]) { px(p, x - 22, b + j - 6, 45, 2, WOOD.mid); snowLine(p, x - 22, b + j - 7, 45); for (const i of [-21, 0, 20]) px(p, x + i, b + j - 7, 2, 9, WOOD.dark); } }, { down: 14, flat: true, up: 20 }],
  icefall: [32, 48, [-30, 10, 61, 11], (p, x, b) => { px(p, x - 31, b - 42, 63, 42, STONE.dark); for (let j = 0; j < 42; j += 7) for (let i = -31; i < 32; i += 11) { const n = noise(i, j); px(p, x + i, b - 42 + j, 10, 6, n > .6 ? STONE.mid : '#5f688a'); px(p, x + i, b - 42 + j, 10, 1, STONE.light); } for (let i = -17; i < 18; i++) { const h = 40 - Math.abs(i) * .3 - noise(i, 3) * 7; px(p, x + i, b - 43, 1, h, ['#9cc9e6', '#cfe6f4', '#6fa6d2', '#e9f7ff'][(i + 60) % 7 % 4]); } for (let i = -31; i < 32; i++) px(p, x + i, b - 46 - (Math.sin(i * .2) * 1.5 | 0), 1, 5, SNOW.hi); }, { label: 'Listen', says: 'Behind the ice, the water is still running.' }],
  stones: [30, 26, null, (p, x, b) => { for (const [i, j, h] of [[-24, -8, 17], [-10, -14, 21], [8, -14, 19], [23, -7, 16], [-16, 6, 12], [17, 7, 12]]) { px(p, x + i - 4, b + j - h, 9, h, WOOD.line); px(p, x + i - 3, b + j - h + 1, 7, h - 2, STONE.mid); px(p, x + i + 1, b + j - h + 1, 3, h - 2, STONE.light); px(p, x + i - 2, b + j - h + 6, 3, 1, '#8ff0e0'); px(p, x + i - 1, b + j - h + 5, 1, 4, '#8ff0e0'); px(p, x + i - 4, b + j - h - 1, 9, 3, SNOW.hi); } }, { flat: true, down: 10, up: 38 }],
  arch: [31, 58, [-29, 3, 6, 4], (p, x, b) => { for (const s of [-27, 24]) { px(p, x + s - 1, b - 42, 6, 42, WOOD.line); px(p, x + s, b - 41, 4, 41, WOOD.mid); px(p, x + s + 2, b - 41, 2, 41, WOOD.light); for (let j = 0; j < 36; j += 3) px(p, x + s - 1 + j % 6 / 3, b - 40 + j, 5, 2, j % 2 ? '#2f7a4a' : '#20604f'); } px(p, x - 30, b - 52, 61, 13, WOOD.line); px(p, x - 29, b - 51, 59, 11, WOOD.light); px(p, x - 29, b - 42, 59, 2, WOOD.dark); textCentered(p, 'SLEDS', x, b - 49, '#fff3dc'); px(p, x - 31, b - 55, 63, 4, SNOW.hi); }, { solid2: [23, 3, 6, 4] }],
  // the caves
  timber: [32, 46, [-30, 4, 7, 5], (p, x, b) => { for (const s of [-29, 23]) { px(p, x + s, b - 38, 7, 38, WOOD.line); px(p, x + s + 1, b - 37, 5, 37, WOOD.mid); px(p, x + s + 4, b - 37, 2, 37, WOOD.light); } px(p, x - 32, b - 44, 65, 8, WOOD.line); px(p, x - 31, b - 43, 63, 6, WOOD.light); px(p, x - 31, b - 39, 63, 1, WOOD.dark); px(p, x - 3, b - 36, 1, 4, '#9a96b8'); lantern(p, x - 3, b - 23); }, { solid2: [24, 4, 7, 5], light: [-3, -26, 46, '#d9772e'] }],
  shrooms: [9, 11, [-6, 3, 13, 4], (p, x, b, n) => { const c = n % 2 ? ['#8ff0e0', '#3f9ab0'] : ['#c9a0ff', '#7a5ac0']; for (const [i, h, r] of [[-5, 5, 3], [1, 9, 4], [6, 4, 2]]) { px(p, x + i, b - h, 1, h, '#e9dff5'); disc(p, x + i, b - h, r, c[1], .6); disc(p, x + i, b - h - 1, r - 1, c[0], .5); } }, { light: [0, -6, 26, '#4fa8a8'] }],
  picks: [12, 19, [-10, 4, 21, 5], (p, x, b) => { crateArt(p, x - 9, b - 10, 15, 10); limb(p, x + 9, b - 1, x + 4, b - 16, 1, WOOD.light); for (let i = -4; i < 7; i++) px(p, x + 4 + i, b - 17 + Math.abs(i - 1) / 2 | 0, 1, 2, '#c3cbe0'); }, { label: 'Look', says: 'A lunch box, a pickaxe, and half a love letter.' }],
};

/* ---------- small lights for the dark corners ---------- */
const festoonBulbs = (x, b) => Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [Math.round(x - 36 + t * 71), Math.round(b - 41 + Math.sin(t * Math.PI) * 9)]; });
const postLamp = (p, x, b) => { px(p, x + 1, b - 12, 7, 9, '#26314f'); px(p, x + 2, b - 11, 5, 7, '#ffb84a'); px(p, x + 3, b - 10, 3, 5, '#fff6cf'); px(p, x + 3, b - 14, 3, 2, '#26314f'); };
Object.assign(PROPS, {
  festoon: [40, 48, [-39, 3, 5, 4], (p, x, b) => {         // two poles with a string of lights between them
    for (const s of [-37, 35]) { px(p, x + s, b - 44, 3, 44, WOOD.dark); px(p, x + s, b - 44, 1, 44, WOOD.light); px(p, x + s - 1, b - 46, 5, 2, SNOW.hi); disc(p, x + s + 1, b, 5, SNOW.light, .4); for (let j = 0; j < 30; j++) if (j % 5 < 2) px(p, x + s, b - 10 - j, 3, 1, '#2f7a4a'); px(p, x + s - 1, b - 40, 5, 3, '#d2433f'); }
    const b0 = festoonBulbs(x, b); for (let i = 1; i < b0.length; i++) limb(p, ...b0[i - 1], ...b0[i], 1, '#1f2a4a');
  }, { solid2: [35, 3, 5, 4], bulbs: ([x, b]) => festoonBulbs(x, b), light: [0, -26, 62] }],
  traillamp: [10, 31, [-3, 3, 5, 4], (p, x, b) => {       // a lantern on a crooked stick, to find the path by
    limb(p, x - 2, b - 1, x - 3, b - 25, 2, WOOD.dark); limb(p, x - 3, b - 24, x + 4, b - 27, 2, WOOD.dark); px(p, x - 3, b - 18, 1, 16, WOOD.light); px(p, x - 4, b - 28, 8, 2, SNOW.hi); px(p, x + 4, b - 26, 1, 5, '#26314f'); postLamp(p, x, b - 9); disc(p, x - 2, b, 5, SNOW.light, .4); px(p, x - 5, b - 13, 5, 2, '#d2433f'); px(p, x - 5, b - 11, 2, 4, '#d2433f');
  }, { light: [4, -16, 54], glows: [[4, -16, 20, '#ff9a3c', .55]] }],
  minelamp: [8, 34, [-4, 3, 7, 4], (p, x, b) => {         // the same, for people under the ground
    px(p, x - 3, b - 31, 4, 31, WOOD.line); px(p, x - 2, b - 30, 2, 29, WOOD.mid); px(p, x - 3, b - 31, 11, 3, WOOD.line); px(p, x - 2, b - 30, 9, 1, WOOD.light); px(p, x + 4, b - 28, 1, 4, '#8b93ab'); postLamp(p, x, b - 11); for (const [i, h] of [[-6, 3], [-4, 4], [1, 3]]) px(p, x + i, b - h, 4, h, i % 2 ? '#4a4577' : '#5a558a');
  }, { light: [4, -18, 52, '#d9772e'], glows: [[4, -18, 18, '#ff9a3c', .5]] }],
});
// What already shines but never lit anything around it.
for (const [kind, light] of Object.entries({ gazebo: [0, -20, 54], market: [0, -10, 36], tent: [0, -8, 34], icefall: [0, -20, 46, '#3f7fb8'], stones: [0, -10, 44, '#3f9ab0'], birdtable: [0, -10, 16] })) (PROPS[kind][4] ||= {}).light = light;

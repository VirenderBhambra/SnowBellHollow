'use strict';
// Every sprite is drawn in code, one art pixel per canvas pixel. Moonlight comes from the right.
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const noise = (x, y = 0) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;

const SNOW = { hi: '#dcebf5', light: '#b4cee6', mid: '#86a7d0', shade: '#5c7db3', deep: '#3c5a92' };
const WOOD = { hi: '#c98a52', light: '#a7683c', mid: '#844c30', dark: '#5b3128', line: '#2e1a24' };

function sprite(g, rows, pal, x, y, flip) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) rect(g, x + (flip ? row.length - 1 - i : i), y + j, 1, 1, pal[ch]); }));
}
function disc(g, cx, cy, r, c, squash = 1) {
  g.fillStyle = c;
  const ry = Math.round(r * squash);
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2)) * r);
    g.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2 + 1, 1);
  }
}

const glowCache = new Map();
/* ---------- twice the detail ----------
   A picture may know a finer copy of itself, twice as wide and high: solid models paint themselves again at that size, and
   finished pictures round off their own stairs. A sharpened canvas uses the finer copy wherever its pixels are small enough. */
const finerOf = c => typeof c.finer === 'function' ? c.finer = c.finer() : c.finer;
const settle = c => { c.finer ??= () => rounded(c); return c; };      // only for pictures that will not be painted on again
function rounded(c) {                                    // Scale2x: a corner is filled when its two neighbours agree
  const { width: w, height: h } = c, a = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), out = new Uint32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, p = a[i], u = y ? a[i - w] : p, d = y < h - 1 ? a[i + w] : p, l = x ? a[i - 1] : p, r = x < w - 1 ? a[i + 1] : p, o = y * w * 4 + x * 2;
    const cross = u !== d && l !== r;
    out[o] = cross && l === u ? l : p; out[o + 1] = cross && u === r ? r : p; out[o + w * 2] = cross && l === d ? l : p; out[o + w * 2 + 1] = cross && d === r ? r : p;
  }
  const n = sketch(w * 2, h * 2); n.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(out.buffer), w * 2, h * 2), 0, 0);
  return n;
}
function sharpen(p, enough = () => true) {
  const plain = CanvasRenderingContext2D.prototype.drawImage;
  p.drawImage = function (c, a, b, w, h, x, y, dw, dh) {
    const f = c.finer && enough() ? finerOf(c) : null;
    if (dw !== undefined) return f ? plain.call(this, f, a * 2, b * 2, w * 2, h * 2, x, y, dw, dh) : plain.call(this, c, a, b, w, h, x, y, dw, dh);
    if (f) return plain.call(this, f, a, b, w ?? c.width, h ?? c.height);
    return w === undefined ? plain.call(this, c, a, b) : plain.call(this, c, a, b, w, h);
  };
  return p;
}
function glowArt(r, color, squash = 1) {
  const key = `${r}${color}${squash}`;
  if (!glowCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = r * 2 + 1;
    const cg = c.getContext('2d');
    cg.fillStyle = color;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const v = Math.max(0, 1 - Math.hypot(i, j / squash) / r) ** 1.4 * 7;   // dithered between 7 steps
      cg.globalAlpha = Math.min(1, (Math.floor(v) + (v % 1 > bayer(i + r, j + r) ? 1 : 0)) / 7);
      cg.fillRect(i + r, j + r, 1, 1);
    }
    glowCache.set(key, c);
  }
  return glowCache.get(key);
}
function glow(g, x, y, r, color, alpha, squash = 1) {
  if (alpha <= 0) return;
  if (g.glows) { const m = g.getTransform(), f = g.canvas.fine || 1; g.glows.push([(x * m.a + y * m.c + m.e) / f, (x * m.b + y * m.d + m.f) / f, r, color, alpha, squash]); return; }   // light adds up on the screen, not on a sheet (view.js)
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = alpha;
  g.drawImage(glowArt(r, color, squash), Math.round(x - r), Math.round(y - r));
  g.restore();
}

/* ---------- landscape ---------- */
function sky(g, W, H, horizon) {
  const bands = ['#0b1230', '#0f1a42', '#142756', '#1b3a6b', '#25527e', '#336d8e', '#4b8a9c'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = Math.min(1, y / horizon) * (bands.length - 1);
    const i = Math.min(bands.length - 1, Math.floor(t) + (t % 1 > bayer(x, y) ? 1 : 0));
    rect(g, x, y, 1, 1, bands[i]);
  }
}
function moon(g, x, y) {
  glow(g, x, y, 34, '#6f97c4', .28);
  disc(g, x, y, 11, '#f4efd2');
  disc(g, x - 1, y + 1, 10, '#fffbe6');
  for (const [dx, dy, r] of [[-4, -3, 2], [3, 3, 2], [-2, 5, 1], [5, -4, 1]]) disc(g, x + dx, y + dy, r, '#e2dcc0');
}
function mountain(g, px, py, base, slope) {
  let l = px, r = px, ridge = px;
  for (let y = py; y < base; y++) {
    const d = y - py;
    l -= slope * (.45 + noise(px, y) * 1.1);
    r += slope * (.45 + noise(px + 9, y) * 1.1);
    ridge += (noise(px + 5, y) - .56) * 2.2;
    rect(g, l, y, ridge - l, 1, '#274672');
    rect(g, ridge, y, r - ridge, 1, '#35598a');
    const cap = 13 + noise(px, 1) * 8;
    if (d < cap) {
      const ragged = d > cap - 7 ? (d - cap + 7) * 1.6 * noise(px, y * 3) : 0;
      rect(g, l + ragged, y, ridge - l - ragged, 1, '#6f93bd');
      rect(g, ridge, y, Math.max(0, r - ridge - ragged), 1, '#b3cde2');
    }
  }
}
function hill(g, W, H, y0, amp, seed, color) {
  for (let x = 0; x < W; x++) {
    const y = y0 + Math.sin(x * .021 + seed) * amp + Math.sin(x * .057 + seed * 2) * amp * .4;
    rect(g, x, y, 1, H - y, color);
  }
}
function pine(g, x, base, h, c, snowy) {
  const tiers = Math.max(3, Math.round(h / 7)), hw = h * .3;
  rect(g, x - 1, base - 2, 2, 3, c.trunk);
  for (let i = 0; i < h - 2; i++) {
    const t = i / (h - 2) * tiers, f = t % 1;
    const half = Math.max(0, Math.round(hw * (Math.floor(t) * .75 + f * 1.25 + .1) / (tiers * .75 + .5)));
    const y = base - h + i;
    rect(g, x - half, y, half * 2 + 1, 1, f < .2 && i > 3 ? c.dark : c.mid);
    rect(g, x + half * .35, y, half * .65 + 1, 1, c.light);
    if (snowy && f > .45) {
      const n = Math.round(half * (.3 + noise(x + i, base) * .5));
      rect(g, x + half - n + 1, y, n, 1, snowy);
      if (noise(i, x) > .5) rect(g, x - half, y, Math.max(1, n / 2), 1, snowy);
    }
  }
}
const PINE_FAR = { dark: '#1c3a5e', mid: '#204467', light: '#295374', trunk: '#1c3a5e' };
const PINE_NEAR = { dark: '#0f2a3f', mid: '#17404d', light: '#21555a', trunk: '#2e1a24' };

function groundSnow(g, W, H, top, reach = 170) {        // reach: how far the light carries before the snow turns blue
  for (let x = 0; x < W; x++) {
    const edge = Math.round(top + Math.sin(x * .03 + 1) * 3 + Math.sin(x * .083) * 1.5);
    for (let y = edge; y < H; y++) {
      const drift = Math.sin(x * .035 + y * .19) * .5 + Math.sin(x * .013 - y * .11) * .5;
      const v = .62 + drift * .3 - Math.max(0, (y - top) / reach) + (bayer(x, y) - .5) * .22;
      rect(g, x, y, 1, 1, y === edge ? SNOW.hi : v > .72 ? SNOW.light : v > .36 ? SNOW.mid : SNOW.shade);
    }
  }
}
function path(g, cx, top, H) {
  for (let y = top; y < H; y++) {
    const d = y - top, half = 5 + d * .16, x = cx + Math.sin(d * .055) * 9;
    for (let i = -half; i <= half; i++) {
      const px = Math.round(x + i), n = noise(px >> 1, y >> 1);
      if (Math.abs(i) > half - 1.5 && n > .5) continue;
      rect(g, px, y, 1, 1, i < 2 - half ? SNOW.deep : n > .93 ? SNOW.mid : n < .08 ? SNOW.deep : SNOW.shade);
    }
  }
}

function layShadows(ground, things, left = 0, top = 0) {   // left, top: the spot in the world where this ground begins
  const all = document.createElement('canvas'), a = all.getContext('2d'); all.width = ground.width; all.height = ground.height; a.imageSmoothingEnabled = false;
  for (const o of things) if (o.art) { a.setTransform(1, 0, .62, -.3, -.62 * o.y - left, 1.3 * o.y - top); a.drawImage(o.art, o.artX ?? o.x, o.artTop ?? o.top); }
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = '#182a5c'; a.fillRect(0, 0, all.width, all.height);
  const c = ground.getContext('2d'); c.globalAlpha = .34; c.drawImage(all, 0, 0); c.globalAlpha = 1;
}

/* ---------- buildings ---------- */
function snowEdge(g, x, y, w, depth, seed) {           // hanging snow with a few icicles
  rect(g, x, y, w, depth, SNOW.light);
  rect(g, x, y, w, 1, SNOW.hi);
  for (let i = 0; i < w; i++) {
    const n = noise(x * 0 + i * 1.7, seed);
    rect(g, x + i, y + depth, 1, n > .82 ? 3 : n > .4 ? 1 : 0, n > .82 ? '#cfe6f4' : SNOW.mid);
  }
}
function wall(g, x, y, w, h, c, style) {
  rect(g, x, y, w, h, c.mid);
  rect(g, x + w - 5, y, 5, h, c.light);
  if (style === 'log') for (let j = 0; j < h; j += 4) { rect(g, x, y + j, w, 1, c.light); rect(g, x, y + j + 3, w, 1, c.dark); }
  if (style === 'plank') for (let i = 4; i < w; i += 5) rect(g, x + i, y, 1, h, c.dark);
  if (style === 'stone') for (let j = 0; j < h; j += 4) {
    rect(g, x, y + j + 3, w, 1, c.dark);
    for (let i = (j / 4 % 2) * 3 + 2; i < w; i += 6) rect(g, x + i, y + j, 1, 4, c.dark);
  }
  rect(g, x, y, 1, h, WOOD.line); rect(g, x + w - 1, y, 1, h, WOOD.line);
}
function eaveRoof(g, x, y, w, h, seed) {               // y = bottom of the roof
  for (let i = 0; i < h; i++) {
    const inset = Math.round((h - i) * .55), rx = x - 4 + inset, rw = w + 8 - inset * 2;
    rect(g, rx, y - h + i, rw, 1, i < 2 ? SNOW.hi : SNOW.light);
    rect(g, rx, y - h + i, rw * .3, 1, SNOW.mid);
    if (i > h * .6) for (let k = 0; k < rw; k++) if (noise(k + seed, i >> 1) > .82) rect(g, rx + k, y - h + i, 1, 1, SNOW.mid);
  }
  snowEdge(g, x - 4, y, w + 8, 2, seed);
}
function gableRoof(g, x, y, w, h, c, seed) {
  const cx = x + w / 2;
  for (let i = 0; i <= h; i++) {
    const half = Math.round((w / 2 + 4) * i / h) + 2, yy = y - h + i;
    if (i > 5) { rect(g, cx - half + 4, yy, half * 2 - 8, 1, i % 4 ? c.mid : c.dark); }
    const t = Math.min(half, 5);
    rect(g, cx - half, yy, t, 1, SNOW.mid); rect(g, cx + half - t, yy, t, 1, SNOW.light);
    rect(g, cx + half - 1, yy, 1, 1, SNOW.hi);
    if (i > 7) { rect(g, cx - half + 5, yy, 1, 1, WOOD.line); rect(g, cx + half - 6, yy, 1, 1, WOOD.line); }
  }
  rect(g, cx - 2, y - h - 1, 4, 1, SNOW.hi);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) rect(g, cx + s * (w / 2 + 2) - 2 + k, y + 1, 1, noise(k, seed) * 4, SNOW.light);
}
function chimney(g, x, y, h) {
  rect(g, x, y, 6, h, '#6f4350'); rect(g, x + 4, y, 2, h, '#8d5a5f');
  for (let j = 3; j < h; j += 3) rect(g, x, y + j, 6, 1, '#4d2d40');
  rect(g, x - 1, y - 2, 8, 3, SNOW.hi);
}
function door(g, x, y, w, h, c, wreath) {
  rect(g, x - 1, y - 1, w + 2, h + 1, WOOD.line); rect(g, x, y, w, h, c);
  for (let i = 2; i < w; i += 3) rect(g, x + i, y, 1, h, 'rgba(20,10,30,.3)');
  rect(g, x + w - 2, y + h / 2, 1, 1, '#ffd27a');
  if (wreath) {
    const wx = Math.floor(x + w / 2), wy = y + 4;
    rect(g, wx - 1, wy - 2, 3, 5, '#2f7a4a'); rect(g, wx - 2, wy - 1, 5, 3, '#2f7a4a');
    rect(g, wx, wy, 1, 1, c); rect(g, wx, wy + 2, 1, 1, '#e8483f');
  }
}
function windowFrame(g, { x, y, w, h }) {
  rect(g, x - 1, y - 1, w + 2, h + 2, WOOD.line);
  rect(g, x, y, w, h, '#1c2c55'); rect(g, x + w - 2, y, 1, 2, '#48699b');
  rect(g, x - 2, y + h + 1, w + 4, 1, SNOW.hi);
}
function windowLit(g, { x, y, w, h }, level) {
  if (level <= 0) return;
  g.save(); g.globalAlpha = level;
  rect(g, x, y, w, h, '#ffb347'); rect(g, x, y, w, Math.ceil(h * .6), '#ffdc86');
  rect(g, x + Math.floor(w / 2), y, 1, h, '#8a4a2a');
  if (h > 5) rect(g, x, y + Math.floor(h / 2), w, 1, '#8a4a2a');
  g.restore();
}

const RED = { light: '#a94a48', mid: '#893844', dark: '#642a3b' };
const TEAL = { light: '#4b8590', mid: '#386c7f', dark: '#28506a' };
const STONE = { light: '#8b93ab', mid: '#6d7694', dark: '#525a7a' };
const LOG = { light: '#a56a42', mid: '#87502f', dark: '#5e3429' };

// Each builder draws the unlit building and returns where its light and smoke come from.
const BUILDINGS = [
  { name: 'toy workshop', dx: -106, dy: 2, w: 44, h: 46, draw(g, x, b) {
    chimney(g, x + 32, b - 46, 18);
    wall(g, x, b - 23, 44, 23, RED, 'plank');
    gableRoof(g, x, b - 22, 44, 23, RED, 3);
    door(g, x + 15, b - 15, 14, 15, '#b98549', false);
    for (let j = 0; j < 15; j++) for (const s of [13, 30]) rect(g, x + s, b - 15 + j, 2, 1, (j >> 1) % 2 ? '#e8483f' : '#f7efe2');
    rect(g, x + 13, b - 17, 19, 2, '#f7efe2');
    const windows = [{ x: x + 4, y: b - 14, w: 6, h: 7 }, { x: x + 35, y: b - 14, w: 6, h: 7 }, { x: x + 19, y: b - 33, w: 6, h: 6 }];
    windows.forEach(v => windowFrame(g, v));
    return { windows, smoke: [x + 35, b - 49], deep: 24, shape: { wall: 22, roof: 23, walls: RED, style: 'plank', small: true, over: 6, drop: 0 } };
  } },
  { name: 'post office', dx: -48, dy: -13, w: 32, h: 34, draw(g, x, b) {
    chimney(g, x + 4, b - 37, 12);
    wall(g, x, b - 19, 32, 19, TEAL, 'plank');
    eaveRoof(g, x, b - 18, 32, 14, 8);
    door(g, x + 13, b - 13, 8, 13, '#a94a48', true);
    rect(g, x + 11, b - 27, 12, 8, WOOD.line); rect(g, x + 12, b - 26, 10, 6, '#f7efe2');   // envelope sign
    for (let i = 0; i < 5; i++) { rect(g, x + 12 + i, b - 26 + Math.min(i, 3), 1, 1, '#a98f86'); rect(g, x + 21 - i, b - 26 + Math.min(i, 3), 1, 1, '#a98f86'); }
    rect(g, x + 16, b - 23, 2, 2, '#e8483f');
    const windows = [{ x: x + 4, y: b - 12, w: 5, h: 6 }, { x: x + 25, y: b - 12, w: 4, h: 6 }];
    windows.forEach(v => windowFrame(g, v));
    return { windows, smoke: [x + 7, b - 40], deep: 18, shape: { wall: 18, roof: 14, hip: true, walls: TEAL, style: 'plank', small: true, over: 4, slope: .55 } };
  } },
  { name: 'clock tower', dx: 29, dy: -11, w: 22, h: 64, draw(g, x, b) {
    wall(g, x, b - 45, 22, 45, STONE, 'stone');
    gableRoof(g, x, b - 44, 22, 22, STONE, 5);
    rect(g, x - 1, b - 24, 24, 2, STONE.dark); rect(g, x - 1, b - 25, 24, 1, SNOW.hi);
    disc(g, x + 11, b - 35, 7, WOOD.line); disc(g, x + 11, b - 35, 6, '#33406b');
    door(g, x + 7, b - 12, 8, 12, '#5b3a4a', true);
    const windows = [{ x: x + 9, y: b - 21, w: 4, h: 5 }];
    windows.forEach(v => windowFrame(g, v));
    return { windows, clock: [x + 11, b - 35], deep: 20, shape: { wall: 44, roof: 22, walls: STONE, style: 'stone', small: true, over: 6, drop: 0 } };
  } },
  { name: 'log cabin', dx: 55, dy: 3, w: 44, h: 38, draw(g, x, b) {
    chimney(g, x + 7, b - 42, 14);
    wall(g, x, b - 20, 44, 20, LOG, 'log');
    eaveRoof(g, x, b - 19, 44, 16, 4);
    door(g, x + 18, b - 14, 9, 14, '#3f7a5c', true);
    const windows = [{ x: x + 6, y: b - 14, w: 8, h: 7 }, { x: x + 31, y: b - 14, w: 8, h: 7 }];
    windows.forEach(v => windowFrame(g, v));
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3 - j; i++) { disc(g, x + 33 + i * 5 + j * 2, b - 1 - j * 4, 2, WOOD.dark); rect(g, x + 32 + i * 5 + j * 2, b - 2 - j * 4, 3, 2, '#e0ad72'); }
    return { windows, smoke: [x + 10, b - 45], deep: 22, shape: { wall: 19, roof: 16, hip: true, walls: LOG, style: 'log', small: true, over: 4, slope: .55 } };
  } },
  { name: 'cocoa stall', dx: -72, dy: 20, w: 36, h: 28, draw(g, x, b) {
    rect(g, x + 2, b - 20, 32, 14, '#3b2338');
    rect(g, x + 6, b - 14, 24, 1, WOOD.mid);
    for (const [i, c] of [[8, '#e8483f'], [13, '#f7efe2'], [18, '#4fa36b'], [24, '#e0ad72']]) rect(g, x + i, b - 17, 3, 3, c);
    rect(g, x + 1, b - 22, 2, 22, WOOD.mid); rect(g, x + 33, b - 22, 2, 22, WOOD.light);
    rect(g, x, b - 9, 36, 9, WOOD.mid); rect(g, x, b - 10, 36, 2, WOOD.hi);
    for (let i = 5; i < 36; i += 6) rect(g, x + i, b - 8, 1, 8, WOOD.dark);
    rect(g, x + 13, b - 7, 9, 5, '#f7efe2'); rect(g, x + 15, b - 6, 5, 3, '#844c30'); rect(g, x + 20, b - 5, 1, 1, '#844c30');
    rect(g, x + 6, b - 13, 4, 3, '#f7efe2'); rect(g, x + 25, b - 13, 4, 3, '#e8483f');
    for (let i = 0; i < 40; i++) {
      const c = (i >> 2) % 2 ? '#f7efe2' : '#d2433f', drop = i % 4 === 0 || i % 4 === 3 ? 7 : 8;
      rect(g, x - 2 + i, b - 27, 1, drop, c);
      rect(g, x - 2 + i, b - 21, 1, drop - 6, (i >> 2) % 2 ? '#c9b8c0' : '#972f3f');
    }
    rect(g, x - 1, b - 29, 38, 3, SNOW.light); rect(g, x, b - 30, 36, 1, SNOW.hi);
    return { windows: [], deep: 9, open: [16, 14], bulbs: [0, 1, 2, 3, 4, 5].map(i => [x + 3 + i * 6, b - 18 + (i % 2)]) };
  } },
];
function clockFace(g, [x, y], level) {
  g.save(); g.globalAlpha = level; disc(g, x, y, 6, '#ffdc86'); disc(g, x, y, 4, '#fff3c4'); g.restore();
  rect(g, x, y - 4, 1, 5, WOOD.line); rect(g, x - 2, y - 2, 1, 1, WOOD.line); rect(g, x - 1, y - 1, 1, 1, WOOD.line);   // nearly midnight
}

function buildingLit(g, v, level) {                    // windows, clock, bulbs and glow on the snow; view.js adds the smoke
  v.windows.forEach(w => { windowLit(g, w, level); glow(g, w.x + w.w / 2, w.y + w.h / 2, 13, '#ff9a3c', level * .3); });
  if (v.clock) { clockFace(g, v.clock, level); glow(g, ...v.clock, 18, '#ff9a3c', level * .35); }
  v.bulbs?.forEach(([x, y], k) => { rect(g, x, y, 2, 2, level > .5 ? BULBS[k % 4] : '#6d5968'); glow(g, x, y, 7, '#ffb45c', level * .35); });
  glow(g, v.x + v.w / 2, v.base + 3, 26, '#d9772e', level * .3, .28);
}
function smoke(g, x, y, size, level, time, seed) {      // from a chimney; size 1 is a full-sized house
  const alpha = g.globalAlpha;
  if (level > .3) for (let k = 0; k < 6; k++) { const p = (time * .16 + k / 6) % 1; g.globalAlpha = (1 - p) * .42 * level * alpha; disc(g, x + (Math.sin(p * 5 + seed) * 4 - p * 12) * size, y - p * 32 * size, Math.max(1, Math.round((2 + p * 4) * size)), '#a9bcd8'); }
  g.globalAlpha = alpha;
}
// The side of a small building, seen when the camera is not straight in front of it: its wall, that wall lit up, and its snowy roof.
function smallSides(p, lit, roof, { wall: h, walls, style }) {
  const w = p.canvas.width, window = { x: (w >> 1) - 2, y: Math.round(h * .35), w: 5, h: 6 };
  wall(p, 0, 0, w, h, walls, style); windowFrame(p, window); windowLit(lit, window, 1);
  const { width, height } = roof.canvas; rect(roof, 0, 0, width, height, SNOW.light); rect(roof, 0, 0, width, 2, SNOW.hi);
  for (let y = 3; y < height; y++) for (let x = 0; x < width; x++) if (noise(x >> 1, y) > .84) rect(roof, x, y, 1, 1, SNOW.mid);
}

/* ---------- the big tree ---------- */
const TREE_H = 78;
function bigTree(g, x, base, tall = TREE_H, hw = 27, tiers = 6) {
  const lights = [], body = tall - 8;
  rect(g, x - 3, base - 9, 7, 9, WOOD.dark); rect(g, x + 1, base - 9, 3, 9, WOOD.mid);
  for (let i = 0; i < body; i++) {
    const t = i / body * tiers, tier = Math.floor(t), f = t % 1, y = base - tall + i;
    const half = Math.round(hw * (tier * .75 + f * 1.3 + .1) / (tiers * .75 + .55));
    for (let k = -half; k <= half; k++) {
      const n = noise(k * 1.3, i * 2.1), side = k / (half + 1);
      let c = side > .45 ? '#2f7a5a' : side > -.25 ? '#20604f' : '#164643';
      if (f < .16 && tier) c = '#0f3338';
      else if (n > .86) c = side > 0 ? '#469468' : '#20604f';
      else if (n < .12) c = '#123c3f';
      const edge = half - Math.abs(k);                       // snow rests on the branch tips
      const drip = noise((k + 60) >> 1, tier * 7) * 4;
      if ((f > .3 && edge < 1 + f * 3 * noise(i >> 1, tier)) || (tier < tiers - 1 && f > .84 && drip > 2.7) || (i < 5)) c = side > -.1 ? SNOW.hi : SNOW.mid;
      rect(g, x + k, y, 1, 1, c);
    }
    if (tier && Math.abs(f - .45) < tiers / body / 2)
      for (let k = -half + 2; k < half; k += 6) lights.push([x + k + tier % 2 * 2, y + Math.round((1 - (k / half) ** 2) * 3)]);
  }
  return lights;
}
function presents(g, x, base) {
  const wrap = [['#d2433f', '#f7efe2'], ['#3f86a8', '#ffd27a'], ['#4fa36b', '#e8483f']];
  [[-17, 9, 7], [9, 11, 8], [20, 7, 6]].forEach(([dx, w, h], i) => {
    const px = x + dx, py = base - h + 4;
    rect(g, px, py, w, h, wrap[i][0]); rect(g, px + (w >> 1), py, 1, h, wrap[i][1]); rect(g, px, py + 2, w, 1, wrap[i][1]);
    rect(g, px + (w >> 1) - 1, py - 1, 3, 1, wrap[i][1]);
  });
}
const BULBS = ['#ff5f52', '#ffd86b', '#67d6ff', '#8ff08a'];
function treeLit(g, x, base, lights, level, time, tall = TREE_H) {
  lights.forEach(([lx, ly], i) => {
    const on = level * (Math.sin(time * 2 + i * 2.4) > -.55 ? 1 : .35);
    rect(g, lx, ly, 2, 2, ['#8c3b45', '#8a7348', '#3c6b89', '#4a7d5a'][i % 4]);
    if (on > .05) { g.globalAlpha = Math.min(1, on); rect(g, lx, ly, 2, 2, BULBS[i % 4]); g.globalAlpha = 1; glow(g, lx, ly, 5, BULBS[i % 4], on * .35); }
  });
  sprite(g, ['...s...', '...s...', '..sss..', 'sssssss', '.sssss.', '..sss..', '.ss.ss.', '.s...s.'], { s: level > .5 ? '#ffe98f' : '#a28f66' }, x - 3, base - tall - 5);
}

/* ---------- props and creatures ---------- */
function lampPost(g, x, b) {                          // drawn unlit; lampLit adds the flame
  rect(g, x, b - 26, 2, 26, '#26314f'); rect(g, x - 1, b - 2, 4, 2, '#26314f');
  rect(g, x - 2, b - 33, 6, 7, '#26314f'); rect(g, x - 1, b - 32, 4, 5, '#3a4a78');
  rect(g, x - 3, b - 35, 8, 2, SNOW.hi);
}
function lampLit(g, [x, b], level) {
  g.globalAlpha = level; rect(g, x - 1, b - 32, 4, 5, '#ffd27a'); rect(g, x, b - 31, 2, 3, '#fff6cf'); g.globalAlpha = 1;
  glow(g, x + 1, b - 29, 18, '#ff9a3c', .35 * level); glow(g, x + 1, b + 1, 18, '#d9772e', .3 * level, .3);
}
function snowman(g, x, b, hat = 0) {                   // hat = how far it has jumped off
  disc(g, x, b, 9, SNOW.shade, .25);
  for (const [dy, r] of [[-7, 8], [-18, 6], [-26, 5]]) { disc(g, x, b + dy, r, SNOW.mid); disc(g, x + 1, b + dy - 1, r - 1, SNOW.hi); }
  rect(g, x - 4, b - 23, 9, 2, '#d2433f'); rect(g, x + 2, b - 22, 2, 7, '#d2433f');
  rect(g, x - 2, b - 27, 1, 1, WOOD.line); rect(g, x + 2, b - 27, 1, 1, WOOD.line); rect(g, x - 3, b - 26, 3, 1, '#f08a3c');
  for (const dy of [18, 14, 9]) rect(g, x - 1, b - dy, 1, 1, WOOD.line);
  rect(g, x - 5, b - 30 - hat, 11, 1, '#26314f'); rect(g, x - 3, b - 36 - hat, 7, 6, '#26314f'); rect(g, x - 3, b - 32 - hat, 7, 1, '#d2433f');
  rect(g, x - 12, b - 18, 6, 1, WOOD.dark); rect(g, x - 12, b - 20, 1, 2, WOOD.dark); rect(g, x + 6, b - 17, 6, 1, WOOD.dark); rect(g, x + 11, b - 20, 1, 3, WOOD.dark);
}
const CAT = ['.a...a.......', '.aa.aa.......', '.aaaaa.......', '.akaka.......', '.awpwa.......', '..rrrr.......', '..raaaa......', '..awaaaa.....', '..awaaaa.....', '..awabaaa....', '..awabaaa....', '..wwawwaa....'];
function cat(g, x, b, time, happy) {
  disc(g, x + 5, b, 6, SNOW.shade, .2);
  const blink = happy || time % 4 < .15, pal = { a: '#e08a45', b: '#b86434', w: '#fbeedd', p: '#e8707a', r: '#3f9a6a', k: blink ? '#b86434' : '#22182c' };
  sprite(g, CAT, pal, x, b - 11);
  const up = Math.sin(time * 1.8) > 0;
  rect(g, x + 8, b, 4, 1, '#e08a45'); rect(g, x + 11, b - (up ? 4 : 2), 1, up ? 4 : 2, '#e08a45'); rect(g, x + (up ? 12 : 11), b - (up ? 5 : 3), 1, 1, '#fbeedd');
}
function bellIcon(g, x, y) { sprite(g, ['...o...', '..yyy..', '..yhy..', '.yyhyy.', '.yyyyy.', 'yyyyyyy', '...o...'], { y: '#ffc75c', h: '#fff3c4', o: '#b86434' }, x, y); }
function heart(g, x, y) { sprite(g, ['.h.h.', 'hhhhh', 'hhhhh', '.hhh.', '..h..'], { h: '#ff6b74' }, x, y); }
function sleigh(g, x, y, time) {
  const c = '#0d1737', deer = [['....a.a', '....aaa', '.aaaa..', 'a.aaaa.', '.a...a.', 'a.....a'], ['....a.a', '....aaa', '.aaaa..', 'a.aaa..', '..a.a..', '..a.a..']];
  sprite(g, ['....rr..a', '...rrr.aa', 'a.arrraa.', 'aaaaaaaa.', '.aaaaaa..', 'a.a..a.aa', '.aaaaaaa.'], { a: c, r: '#a8323f' }, x, y);
  for (let i = 0; i < 3; i++) { sprite(g, deer[Math.floor(time * 5 + i) % 2], { a: c }, x + 13 + i * 9, y - i); rect(g, x + 9 + i * 9, y + 3 - i, 5, 1, c); }
}

/* ---------- logo: slab letters built from rectangles, with a lit lantern inside the first O of HOLLOW ---------- */
const LETTERS = {
  L: [10, [1, 0, 4, 15], [0, 0, 6, 2], [0, 12, 10, 3], [8, 10, 2, 3]],
  S: [10, [2, 0, 6, 3], [0, 2, 4, 5], [1, 6, 8, 3], [6, 8, 4, 5], [2, 12, 6, 3], [7, 1, 3, 3], [0, 11, 3, 3]],
  N: [12, [1, 0, 3, 15], [8, 0, 3, 15], [0, 0, 5, 2], [7, 0, 5, 2], [4, 2, 2, 4], [5, 5, 2, 4], [6, 8, 2, 4], [7, 10, 2, 4], [0, 13, 5, 2]],
  O: [11, [2, 0, 7, 3], [0, 2, 4, 11], [7, 2, 4, 11], [2, 12, 7, 3]],
  W: [15, [0, 0, 5, 2], [10, 0, 5, 2], [1, 2, 3, 7], [11, 2, 3, 7], [6, 3, 3, 6], [2, 9, 4, 4], [9, 9, 4, 4], [5, 8, 2, 3], [8, 8, 2, 3], [3, 13, 2, 2], [10, 13, 2, 2]],
  B: [11, [1, 0, 4, 15], [0, 0, 9, 3], [7, 2, 4, 4], [4, 6, 5, 3], [7, 8, 4, 5], [0, 12, 9, 3]],
  H: [12, [1, 0, 4, 15], [7, 0, 4, 15], [4, 6, 4, 3], [0, 0, 5, 2], [7, 0, 5, 2], [0, 13, 5, 2], [7, 13, 5, 2]],
  E: [10, [1, 0, 4, 15], [0, 0, 10, 3], [8, 3, 2, 1], [4, 6, 4, 3], [0, 12, 10, 3], [8, 11, 2, 1]],
};
const lineWidth = s => [...s].reduce((w, ch) => w + LETTERS[ch][0] + 1, -1);
function makeLogo() {
  const c = document.createElement('canvas'), W = lineWidth('SNOWBELL') + 6, H = 48;
  c.width = W; c.height = H;
  const g = c.getContext('2d'), mask = new Set(), key = (x, y) => y * 512 + x;
  let lantern;
  for (const [line, top] of [['SNOWBELL', 9], ['HOLLOW', 28]]) {
    let x = Math.round((W - lineWidth(line)) / 2);
    for (const ch of line) {
      const [w, ...parts] = LETTERS[ch];
      if (ch === 'O' && line === 'HOLLOW' && !lantern) lantern = [x + 4, top + 3];
      for (const [px, py, pw, ph] of parts) for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) mask.add(key(x + px + i, top + py + j));
      x += w + 1;
    }
  }
  const points = [...mask].map(k => [k % 512, Math.floor(k / 512)]);
  for (const [x, y] of points) rect(g, x - 1, y - 1, 3, 5, '#1d1430');               // outline and drop
  for (const [x, y] of points) if (!mask.has(key(x, y + 1))) rect(g, x, y + 1, 1, 1, '#93402f');
  for (const [x, y] of points) {
    const t = y - (y < 26 ? 9 : 28);
    rect(g, x, y, 1, 1, t < 5 ? '#ffe9a3' : t < 10 ? '#ffc75c' : '#ee9440');
    if (!mask.has(key(x - 1, y)) && t > 4) rect(g, x, y, 1, 1, '#ffe08a');
  }
  for (const [x, y] of points) if (!mask.has(key(x, y - 1))) {                       // settled snow
    const t = y - (y < 26 ? 9 : 28);
    if (t > 3) continue;
    rect(g, x, y - 1, 1, noise(x >> 1, y) > .45 ? 3 : 2, SNOW.hi);
  }
  return { canvas: c, lantern };
}
function lanternLit(g, x, y, time) {
  rect(g, x, y, 3, 9, '#ff9a3c'); rect(g, x, y + 3, 3, 6, '#ffd86b');
  rect(g, x + 1, y + (Math.sin(time * 6) > 0 ? 2 : 3), 1, 6, '#fffbe0'); rect(g, x, y + 5, 3, 2, '#fffbe0');
  glow(g, x + 1, y + 4, 17, '#ff9a3c', .28 + Math.sin(time * 5) * .04);
}

/* ---------- wooden signs and panels ---------- */
function board(g, x, y, w, h, label, { hot, disabled } = {}) {
  rect(g, x - 1, y, w + 2, h, WOOD.line); rect(g, x, y - 1, w, h + 2, WOOD.line);
  rect(g, x, y, w, h, disabled ? WOOD.dark : hot ? WOOD.light : WOOD.mid);
  rect(g, x, y, w, 1, disabled ? WOOD.mid : WOOD.hi); rect(g, x, y + h - 1, w, 1, disabled ? '#47272a' : WOOD.dark);
  for (let i = 0; i < 9; i++) rect(g, x + 2 + noise(i, w + y) * (w - 18), y + 3 + noise(i, 7) * (h - 6), 5 + noise(i, 2) * 9, 1, disabled ? '#52302b' : hot ? WOOD.mid : '#73412d');
  for (const nx of [x + 3, x + w - 4]) rect(g, nx, y + (h >> 1), 1, 1, '#d8c6b0');
  for (let i = 0; i < w; i++) { const n = noise((i + y) >> 2, y); if (n > .3) rect(g, x + i, y - 2, 1, n > .7 ? 3 : 2, SNOW.hi); }
  textCentered(g, label, x + w / 2 + 1, y + (h >> 1) - 2, WOOD.line);
  textCentered(g, label, x + w / 2, y + (h >> 1) - 3, disabled ? '#c09a80' : hot ? '#ffe27d' : '#fff3dc');
}
function panel(g, x, y, w, h) {
  rect(g, x - 5, y - 6, w + 10, h + 12, WOOD.line); rect(g, x - 6, y - 5, w + 12, h + 10, WOOD.line);
  rect(g, x - 5, y - 5, w + 10, h + 10, WOOD.mid); rect(g, x - 5, y - 5, w + 10, 1, WOOD.hi); rect(g, x - 5, y + h + 4, w + 10, 1, WOOD.dark);
  rect(g, x - 1, y - 1, w + 2, h + 2, WOOD.line); rect(g, x, y, w, h, '#f3dfb6'); rect(g, x, y, w, 2, '#d9bd8e');
  for (let i = 0; i < w + 10; i++) if (noise(i >> 2, 5) > .25) rect(g, x - 5 + i, y - 8, 1, noise(i >> 2, 5) > .6 ? 4 : 3, SNOW.hi);
}

/* ---------- surprise: a kitten bigger than the mountains ---------- */
function triangle(g, x, top, bottom, left, right, c) {       // apex at x, base from left to right
  for (let y = top; y <= bottom; y++) {
    const t = (y - top) / (bottom - top), l = Math.round(x + (left - x) * t);
    rect(g, l, y, Math.round(x + (right - x) * t) - l + 1, 1, c);
  }
}
const KITTEN = { w: 144, h: 172, cx: 72, cy: 72 };
function makeKitten(dark) {
  const c = document.createElement('canvas'); c.width = KITTEN.w; c.height = KITTEN.h;
  const k = c.getContext('2d'), { cx, cy } = KITTEN;
  const fur = dark ? '#080c22' : '#dd8542', shade = dark ? '#080c22' : '#b9632f', light = dark ? '#121a3c' : '#f2a860';
  for (const s of [-1, 1]) {
    triangle(k, cx + s * 46, cy - 68, cy - 14, cx + s * 62 - (s > 0 ? 46 : 0), cx + s * 62 + (s < 0 ? 46 : 0), shade);
    triangle(k, cx + s * 46, cy - 65, cy - 14, cx + s * 60 - (s > 0 ? 42 : 0), cx + s * 60 + (s < 0 ? 42 : 0), fur);
    if (!dark) triangle(k, cx + s * 45, cy - 54, cy - 20, cx + s * 53 - (s > 0 ? 24 : 0), cx + s * 53 + (s < 0 ? 24 : 0), '#e88f86');
  }
  disc(k, cx, cy + 62, 58, shade, .8);
  for (let y = -42; y <= 42; y++) for (let x = -62; x <= 62; x++) {
    const d = (x / 62) ** 2 + (y / 42) ** 2;
    if (d > 1) continue;
    const lit = x / 62 * .55 - y / 42 * .45 + (bayer(x + 64, y + 64) - .5) * .28;
    rect(k, cx + x, cy + y, 1, 1, d > .8 && lit > .35 ? light : lit < -.42 ? shade : fur);
  }
  if (dark) return c;
  for (const [x, len, w] of [[0, 17, 5], [-11, 12, 4], [11, 12, 4]]) for (let i = 0; i < len; i++) rect(k, cx + x - (w >> 1) + (i > len * .6 ? 1 : 0), cy - 41 + Math.abs(x) * .15 + i, i > len * .6 ? w - 2 : w, 1, shade);
  for (const s of [-1, 1]) for (const y of [4, 13]) for (let i = 0; i < 13; i++) rect(k, cx + s * (60 - i) - (y > 10 ? s * 3 : 0), cy + y + i * .2, 1, i > 8 ? 2 : 4, shade);
  for (const s of [-1, 1]) { disc(k, cx + s * 11, cy + 17, 14, '#fbeedd', .8); disc(k, cx + s * 40, cy + 12, 7, '#f0966a', .5); }
  triangle(k, cx, cy - 6, cy + 6, cx - 5, cx + 5, '#fbeedd');
  rect(k, cx - 5, cy + 6, 11, 3, '#e8707a'); rect(k, cx - 3, cy + 9, 7, 2, '#e8707a'); rect(k, cx - 3, cy + 6, 4, 1, '#ffb0ae'); rect(k, cx, cy + 11, 1, 5, shade);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) rect(k, cx + s * (i + 1), cy + 16 + Math.round(Math.sin((i + 1) / 7 * Math.PI) * 2), 1, 1, shade);
  for (const s of [-1, 1]) for (const y of [13, 18, 23]) for (let i = 0; i < 26; i++) rect(k, cx + s * (24 + i), cy + y + (y - 18) * i * .035, 1, 1, '#fff6e6');
  return c;
}
let kittenLit, kittenDark;
function giantKitten(g, x, y, { power, open, look: [lx, ly] }) {
  kittenLit ||= makeKitten(false); kittenDark ||= makeKitten(true);
  const px = Math.round(x - KITTEN.cx), py = Math.round(y - KITTEN.cy);
  g.drawImage(kittenDark, px, py);
  g.globalAlpha = power; g.drawImage(kittenLit, px, py); g.globalAlpha = 1;
  for (const s of [-1, 1]) {
    const ex = Math.round(x + s * 27), ey = Math.round(y - 8), ry = Math.round(12 * open);
    if (ry < 2) { if (power > .3) for (let i = -9; i <= 9; i++) rect(g, ex + i, ey + 2 - Math.round((1 - (i / 9) ** 2) * 4), 1, 2, '#4a2430'); continue; }
    glow(g, ex, ey, 26, '#ffb93c', (1 - power) * .5);
    if (power > .3) disc(g, ex, ey, 14, '#4a2430', (ry + 1) / 14);
    disc(g, ex, ey, 12, '#e79a2c', ry / 12);
    disc(g, ex, ey + (ry > 6 ? 1 : 0), 10, '#ffd75a', Math.max(1, ry - 2) / 10);
    const pw = power > .3 ? 6 : 2, ph = Math.max(1, ry - 3);
    for (let j = -ph; j <= ph; j++) { const hw = Math.round(pw * Math.sqrt(1 - (j / (ph + 1)) ** 2)); rect(g, ex + lx * 3 - hw, ey + ly * 2 + j, hw * 2 + 1, 1, '#1c1226'); }
    if (ry > 7) { rect(g, ex + lx * 3 + 1, ey + ly * 2 - 6, 3, 3, '#fffdf0'); rect(g, ex + lx * 3 - 3, ey + ly * 2 + 3, 2, 2, '#fffdf0'); }
  }
}
function giantPaw(g, x, y, grow) {
  const r = Math.round(9 * grow);
  if (r < 1) return;
  disc(g, x, y + 1, 14, '#7a3d28', (r + 1) / 14); disc(g, x, y, 13, '#dd8542', r / 13);
  disc(g, x, y + r * .35, 11, '#fbeedd', r * .6 / 11);
  for (const i of [-4, 4]) rect(g, x + i, y + r * .3, 1, r * .65, '#b9632f');
}
function aurora(g, W, top, height, time, level) {
  g.save(); g.globalCompositeOperation = 'lighter';
  [['#2fd69a', 0, 1], ['#3fa9e0', 2.4, .8]].forEach(([c, seed, strength], r) => {
    g.fillStyle = c;
    for (let x = -24; x < W + 24; x += 2) {                       // a little past the edges, for the sky can sway
      const base = top + height * (.62 + r * .12) + Math.sin(x * .022 + time * .5 + seed) * height * .14 + Math.sin(x * .061 - time * .35 + seed) * height * .06;
      const ray = strength * (.55 + .45 * Math.sin(x * .16 + time * 1.3 + Math.sin(x * .05) * 3));
      const len = height * (.4 + .2 * Math.sin(x * .04 + time * .3 + seed));
      for (let i = 0; i < 6; i++) { g.globalAlpha = level * ray * .5 * (1 - i / 6) ** 1.6; g.fillRect(x, Math.round(base - len * (i + 1) / 6), 2, Math.ceil(len / 6)); }
    }
  });
  g.restore();
}
function speech(g, s, x, y) {                          // x is the tail; the bubble stays on screen
  const w = textWidth(s) + 10, limit = W - w - 3;
  x = Math.round(Math.max(3, Math.min(limit, x - 6))); y = Math.round(Math.max(3, y));
  rect(g, x - 1, y, w + 2, 15, WOOD.line); rect(g, x, y - 1, w, 17, WOOD.line); rect(g, x, y, w, 15, '#fffaf0');
  rect(g, x + 6, y + 15, 6, 2, '#fffaf0'); rect(g, x + 6, y + 17, 3, 2, '#fffaf0');
  text(g, s, x + 5, y + 4, '#a8323f');
}

/* ---------- villagers and animals: x is the middle of the feet, b the ground ---------- */
function person(g, x, b, look, { step = 0, flip, armsUp, carry = '', wave } = {}) {       // someone seen from further away
  x = Math.round(x); b = Math.round(b); rect(g, x - 4, b, 9, 1, SNOW.deep);
  const pose = armsUp ? 'cheer' : wave ? 'wave' : step ? 'walk' : 'idle';
  figure(g, x, b, look, { yaw: flip ? Math.PI - .5 : .5, size: .66, pose, k: pose === 'walk' ? step * 2 : step % 2, carry });
  if (carry === 'pole') glow(g, x + (flip ? -3 : 3), b - 19, 8, '#ff9a3c', .5);
}
function cakeSmall(g, x, y) {
  rect(g, x - 5, y + 2, 11, 1, '#dcebf5'); rect(g, x - 4, y - 2, 9, 4, '#e8a0a8'); rect(g, x - 4, y - 3, 9, 2, '#fffaf0');
  rect(g, x - 2, y - 1, 1, 1, '#fffaf0'); rect(g, x + 2, y - 1, 1, 1, '#fffaf0');
  for (const i of [-2, 0, 2]) { rect(g, x + i, y - 5, 1, 2, '#67d6ff'); rect(g, x + i, y - 6, 1, 1, '#ffd86b'); }
}
const LOOKS = {
  ranger: { coat: '#4f6b3a', light: '#6b8a4c', skin: '#b97a52', scarf: '#e08a45', hat: '#6b4632', trim: '#e0ad72', bag: '#844c30' },
  miner: { coat: '#4a6f8c', light: '#6590ad', skin: '#7a4a34', scarf: '#8ff0e0', hat: '#ffc75c', trim: '#fff3c4', bag: '#844c30' },
  marlow: { coat: { c: '#26345e', t: '#ffd86b' }, light: '#3f5590', skin: '#8a5638', scarf: '#d2433f', beard: '#eceff5', hair: '#dfe5f0', hat: { shape: 'peak', c: '#26345e', t: '#ffd86b' } },
  posy: { coat: '#4a5a6c', light: '#66788c', skin: '#e0a57c', scarf: '#d2433f', apron: '#8a5a3c', hair: '#c2553d', hat: { shape: 'peak', c: '#5b3a4a', t: '#c98a52' } },
  quill: { coat: '#6b5a3c', light: '#8f7a52', skin: '#f0c4a0', scarf: '#4fa36b', hair: '#dfe5f0', bag: '#844c30', hat: { shape: 'flaps', c: '#8a5638', t: '#f7e6c8' } },
  hattie: { coat: '#c98a2f', light: '#e8b04a', skin: '#c98d62', scarf: '#2c5088', hair: '#5b3128', hat: { shape: 'peak', c: '#2f6e50', t: '#ffd86b' } },
  tuck: { child: true, coat: '#d8708f', light: '#ff9ab8', skin: '#7a4a34', scarf: '#ffd86b', hat: { shape: 'peak', c: '#3f86a8', t: '#ffd86b' }, extra: { shape: 'glasses', c: '#2b3558' } },
  player: { coat: '#c2553d', light: '#e07a4f', skin: '#e0a57c', scarf: '#ffd86b', hat: '#3f9a6a' },
  lamplighter: { coat: '#2f6350', light: '#417f64', skin: '#e8b48c', scarf: '#d2433f', hair: '#c9d3e4', beard: '#eceff5', hat: 'top' },
  baker: { coat: '#c9626c', light: '#e07f83', skin: '#a86c48', scarf: '#f7efe2', apron: '#fffaf0', hat: 'chef' },
  postie: { coat: '#2f5f96', light: '#417bb5', skin: '#c98d62', scarf: '#ffc75c', bag: '#844c30', hat: '#d2433f', trim: '#26314f' },
  granny: { coat: '#6f3a58', light: '#8b4c6b', skin: '#f0c4a0', scarf: '#8ff08a', hair: '#dfe5f0', hat: 'bun' },
  kidA: { child: true, coat: '#f0b03c', light: '#ffd06a', skin: '#8a5638', scarf: '#d2433f', hat: '#3f86a8' },
  kidB: { child: true, coat: '#38a08c', light: '#55bda4', skin: '#f0c4a0', scarf: '#ffd86b', hat: '#e8483f' },
  singerA: { coat: '#93343f', light: '#b2474c', skin: '#c98d62', scarf: '#f7efe2', hat: '#26314f' },
  singerB: { coat: '#e9dcc4', light: '#fff3dc', skin: '#7a4a34', scarf: '#d2433f', hat: '#93343f' },
};
const FOURLEGS = { cat: { f: '#e08a45', w: '#fbeedd', r: '#3f9a6a', k: '#22182c', n: '#e8707a' }, dog: { f: '#8a5a3c', w: '#fbeedd', r: '#d2433f', k: '#1c1226', n: '#1c1226' }, fox: { f: '#e0703a', w: '#fff3e2', r: '#e0703a', k: '#1c1226', n: '#1c1226' } };
function fourLegs(g, kind, x, b, { flip, step = 0, wag }) {
  const tail = kind === 'fox' ? ['.......f.f.', 'w......fff.', 'wff....fkf.', '.fffffffwwn', '..ffffffw..', '..fffwff...'] : [wag ? 'f......ff..' : '.......ff..', wag ? '.f.....fkf.' : 'f......fkf.', '.f.....fwwn', '.ffffffrr..', '.fwfffff...', '.ffwwff....'];
  sprite(g, [...tail, ['..f.f.f.f..', '.f..f..f.f.', '..ff...ff..', '.f..f..f.f.'][step]], FOURLEGS[kind], x - 5, b - 6, flip);
}
function rabbit(g, x, b, flip, air) {
  sprite(g, air ? ['.f.f..', '..ff..', '.fffk.', 'wffff.', 'f...f.'] : ['...f.f', '...ff.', '.ffffk', 'wfffff', '.ff.ff'], { f: '#9a8a90', w: '#ffffff', k: '#1c1226' }, x - 3, b - 4, flip);
}
function robin(g, x, y, flip, flap) {
  if (flap === undefined) sprite(g, ['..bb.', '.bbko', 'bbrr.', '.brr.', '..l..'], { b: '#6b4a48', r: '#e8483f', k: '#1c1226', o: '#ffc75c', l: '#3a2430' }, x - 2, y - 4, flip);
  else sprite(g, flap ? ['.b...b.', '..bbb..', '.bbbbko', '...rr..'] : ['.......', '..bb...', '.bbbbko', '.bbrr..', '.b.b...'], { b: '#6b4a48', r: '#e8483f', k: '#1c1226', o: '#ffc75c' }, x - 3, y - 3, flip);
}
const note = (g, x, y, c) => sprite(g, ['.nn', '.n.', '.n.', 'nn.', 'nn.'], { n: c }, x, y);

/* ---------- the woods ---------- */
function campfire(g, x, b, time) {
  disc(g, x, b, 9, '#4a4f6e', .4); disc(g, x, b, 6, '#2e1a24', .4);
  for (const i of [-1, 0, 1]) rect(g, x - 5 + i, b - 2 + i, 11, 1, i ? WOOD.mid : WOOD.light);
  const lick = Math.round(Math.sin(time * 9) * 1.5), sway = Math.round(Math.sin(time * 5));
  triangle(g, x + sway, b - 13 - lick, b - 1, x - 4, x + 4, '#ff7a35'); triangle(g, x, b - 9 + lick, b - 1, x - 3, x + 3, '#ffc75c'); rect(g, x - 1, b - 4, 3, 3, '#fff3c4');
  for (let i = 0; i < 4; i++) { const p = (time * .5 + i / 4) % 1; g.globalAlpha = 1 - p; rect(g, x + Math.sin(p * 7 + i * 2) * 5, b - 12 - p * 24, 1, 1, '#ffd86b'); g.globalAlpha = 1; }
  glow(g, x, b - 6, 30, '#ff9a3c', .45 + Math.sin(time * 7) * .04); glow(g, x, b + 2, 46, '#d9772e', .35, .4);
}
function logSeat(g, x, b) { disc(g, x, b, 8, SNOW.shade, .2); rect(g, x - 8, b - 5, 17, 5, WOOD.line); rect(g, x - 7, b - 5, 15, 4, WOOD.mid); rect(g, x - 7, b - 6, 15, 2, SNOW.hi); disc(g, x + 7, b - 3, 2, '#e0ad72'); rect(g, x + 7, b - 3, 1, 1, WOOD.mid); }
function rock(g, x, b) { disc(g, x, b - 3, 8, WOOD.line, .7); disc(g, x, b - 3, 7, STONE.mid, .65); disc(g, x + 2, b - 4, 4, STONE.light, .6); disc(g, x + 1, b - 7, 5, SNOW.hi, .4); }
function sledArt(g, x, b) {                              // x = middle, b = under the runners
  rect(g, x - 8, b, 17, 1, '#ffc75c'); for (const i of [-5, 5]) rect(g, x + i, b - 2, 1, 2, '#ffc75c');
  rect(g, x - 9, b - 5, 19, 4, WOOD.line); rect(g, x - 8, b - 4, 17, 2, '#d2433f'); rect(g, x - 8, b - 4, 17, 1, '#e8635a');
}
const CAT_HEAD = { a: '#e08a45', b: '#b86434', w: '#fbeedd', p: '#e8707a', k: '#22182c' };
const catHead = (g, x, y) => sprite(g, CAT.slice(0, 5), CAT_HEAD, x, y);

/* ---------- the caves ---------- */
const GEM_HUES = [{ dark: '#2f6fae', mid: '#4fa8e0', light: '#a5e3ff' }, { dark: '#a8437f', mid: '#e36fae', light: '#ffc4e2' }, { dark: '#b8742c', mid: '#f0b03c', light: '#fff0a8' }];
const GEM_ASLEEP = { dark: '#3d3a63', mid: '#565284', light: '#7f7aae' };
const gemTones = c => [blend(c.dark, '#1c1836', .3), c.dark, c.mid, c.light], shardArt = new Map();
function shards(g, x, b, list, c) {                      // a clump of solid crystals: [dx, height, width] for each
  const key = c.mid + list.join();
  if (!shardArt.has(key)) {
    const half = Math.max(...list.map(([dx, , w]) => Math.abs(dx) + w)) + 2, top = Math.max(...list.map(([, h]) => h)) + 3;
    shardArt.set(key, { half, top, art: Solid.paint([], { yaw: Math.PI / 2, half, top, low: 5, rise: .3, ink: '#1c1836', faces: list.flatMap(([dx, h, w], i) => Solid.crystal(-dx, i % 2 ? 1.5 : -1, w * .56, h, gemTones(c), dx * -.22, 0)) }) });
  }
  const { half, top, art } = shardArt.get(key); g.drawImage(art, Math.round(x) - half, Math.round(b) - top);
}
const GREAT = [[-13, 15, 6], [12, 18, 7], [-7, 26, 8], [6, 30, 8], [0, 38, 10], [-3, 12, 6], [8, 10, 5]];
function greatCrystal(g, x, b, hue, level, time) {
  disc(g, x, b, 20, '#2a2648', .25); shards(g, x, b - 1, GREAT, GEM_ASLEEP);
  if (level <= 0) return;
  const was = g.globalAlpha; g.globalAlpha = was * level; shards(g, x, b - 1, GREAT, hue); g.globalAlpha = was;
  glow(g, x, b - 16, 34, hue.mid, level * (.4 + (settings.calm ? 0 : Math.sin(time * 2 + x) * .06)));
  if (!settings.calm) for (let i = 0; i < 4; i++) { const p = (time * .35 + i / 4) % 1; g.globalAlpha = was * level * (1 - p); rect(g, x + Math.sin(i * 2.4 + x) * 16, b - 8 - p * 34, 1, 1, hue.light); g.globalAlpha = was; }
}
function stalagmite(g, x, b, h) { disc(g, x, b, 6, '#2a2648', .3); triangle(g, x, b - h, b, x - 5, x + 5, '#1c1836'); triangle(g, x, b - h + 2, b - 1, x - 4, x + 4, '#575188'); triangle(g, x + 1, b - h + 3, b - 1, x + 1, x + 4, '#837db8'); }
function lantern(g, x, b) { rect(g, x - 2, b - 7, 5, 7, WOOD.line); rect(g, x - 1, b - 6, 3, 5, '#ffc75c'); rect(g, x, b - 5, 1, 3, '#fff3c4'); rect(g, x - 1, b - 9, 3, 1, WOOD.line); }
function mineCart(g, x, b) {
  for (let i = -20; i <= 20; i += 6) rect(g, x + i, b + 1, 3, 3, WOOD.dark); rect(g, x - 22, b + 1, 45, 1, '#9a96b8'); rect(g, x - 22, b + 4, 45, 1, '#9a96b8');
  shards(g, x, b - 10, [[-7, 6, 4], [0, 8, 5], [6, 5, 4]], GEM_HUES[0]); shards(g, x, b - 10, [[-3, 5, 3], [9, 4, 3]], GEM_HUES[1]);
  rect(g, x - 13, b - 12, 27, 10, WOOD.line); rect(g, x - 12, b - 11, 25, 8, '#6d7694'); rect(g, x - 12, b - 11, 25, 2, '#8b93ab'); rect(g, x - 12, b - 6, 25, 1, '#525a7a');
  for (const i of [-8, 8]) { disc(g, x + i, b - 1, 3, WOOD.line); rect(g, x + i, b - 1, 1, 1, '#8b93ab'); }
}
function sleepingBear(g, x, b, time) {
  const breath = Math.round(Math.sin(time * 1.4) * .6 + .4);
  disc(g, x, b, 15, '#2a2648', .25); disc(g, x + 2, b - 6 - breath, 11, WOOD.line, .7); disc(g, x + 2, b - 6 - breath, 10, '#8a5a3c', .68); disc(g, x + 4, b - 9 - breath, 6, '#a8734c', .5);
  for (const dx of [-13, -7]) { rect(g, x + dx, b - 11, 3, 3, WOOD.line); rect(g, x + dx + 1, b - 10, 1, 1, '#c98a52'); }
  disc(g, x - 9, b - 5, 6, WOOD.line, .8); disc(g, x - 9, b - 5, 5, '#8a5a3c', .8); rect(g, x - 13, b - 4, 5, 3, '#c98a52'); rect(g, x - 13, b - 4, 2, 1, '#1c1226'); rect(g, x - 10, b - 6, 2, 1, '#1c1226'); rect(g, x - 6, b - 6, 2, 1, '#1c1226');
  const p = time * .4 % 1; g.globalAlpha = 1 - p * .8; sprite(g, ['zzz', '.z.', 'zzz'], { z: '#dcebf5' }, Math.round(x - 14 - p * 4), Math.round(b - 16 - p * 9)); g.globalAlpha = 1;
}
// Darkness with holes of light in it. holes: [x, y, radius, strength, size = 1].
const holeCache = new Map();
let gloom;
function darkness(g, color, alpha, holes) {
  const width = W, height = H;
  gloom ||= document.createElement('canvas');
  if (gloom.width !== width || gloom.height !== height) { gloom.width = width; gloom.height = height; }
  const d = gloom.getContext('2d');
  d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, width, height);
  d.globalAlpha = alpha; d.fillStyle = color; d.fillRect(0, 0, width, height); d.globalCompositeOperation = 'destination-out';
  for (const [x, y, r, strength, size = 1] of holes) {
    if (strength <= 0 || x < -r || y < -r || x > width + r || y > height + r) continue;
    if (!holeCache.has(r)) {
      const c = document.createElement('canvas'); c.width = c.height = r * 2 + 1;
      const cg = c.getContext('2d');
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const v = Math.min(1, Math.max(0, 1 - Math.hypot(i, j * 1.25) / r) * 1.9) * 5; cg.globalAlpha = Math.min(1, (Math.floor(v) + (v % 1 > bayer(i + r, j + r) ? 1 : 0)) / 5); cg.fillRect(i + r, j + r, 1, 1); }
      holeCache.set(r, c);
    }
    d.globalAlpha = strength; const n = Math.round((r * 2 + 1) * size); d.drawImage(holeCache.get(r), Math.round(x - n / 2), Math.round(y - n / 2), n, n);
  }
  g.drawImage(gloom, 0, 0);
}

/* ---------- art for the bigger surprises ---------- */
function santaSleigh(g, x, y, time) {                   // x, y = middle of the sleigh floor; flies right
  const bob = i => Math.round(Math.sin(time * 6 + i) * 1.5);
  rect(g, x + 14, y - 5, 100, 1, WOOD.dark);
  for (let i = 0; i < 4; i++) deer(g, x + 36 + i * 24, y + 3 + bob(i), { yaw: .2, pose: 'run', k: Math.floor(time * 12 + i * 2) % 8, nose: i === 3, harness: true });
  glow(g, x + 115, y - 6, 9, '#ff4b3e', .6);
  y += bob(5);
  disc(g, x - 9, y - 13, 9, '#6b4632'); disc(g, x - 8, y - 14, 7, '#8a5a3c'); rect(g, x - 12, y - 24, 6, 3, '#6b4632');   // sack
  rect(g, x - 16, y - 20, 5, 5, '#3f86a8'); rect(g, x - 14, y - 20, 1, 5, '#ffd86b');
  rect(g, x, y - 15, 10, 10, '#d2433f'); rect(g, x, y - 8, 10, 2, '#26314f'); rect(g, x + 4, y - 8, 2, 2, '#ffd86b');
  rect(g, x + 2, y - 21, 7, 6, '#f0c4a0'); rect(g, x + 2, y - 17, 8, 5, '#ffffff'); rect(g, x + 7, y - 20, 1, 1, '#22182c'); rect(g, x + 9, y - 19, 1, 1, '#e8707a');
  rect(g, x + 1, y - 23, 9, 2, '#ffffff'); rect(g, x + 2, y - 26, 6, 3, '#d2433f'); rect(g, x - 1, y - 27, 4, 2, '#d2433f'); rect(g, x - 3, y - 26, 2, 2, '#ffffff');
  const wave = Math.sin(time * 9) > 0 ? 2 : 0; rect(g, x + 9, y - 18 - wave, 3, 6 + wave, '#d2433f'); rect(g, x + 9, y - 20 - wave, 3, 2, '#ffffff');
  rect(g, x - 20, y - 8, 36, 7, '#a8323f'); rect(g, x - 18, y - 1, 32, 2, '#7d2438'); rect(g, x - 22, y - 13, 4, 9, '#a8323f'); rect(g, x + 14, y - 11, 3, 6, '#a8323f');
  rect(g, x - 20, y - 8, 36, 1, '#ffc75c'); rect(g, x - 24, y - 14, 5, 2, '#ffc75c');
  rect(g, x - 20, y + 4, 38, 1, '#ffc75c'); rect(g, x + 18, y + 1, 1, 3, '#ffc75c'); for (const i of [-12, 8]) rect(g, x + i, y + 1, 1, 3, '#ffc75c');
}
function parachuteGift(g, x, y, c, open) {
  if (open) { for (let i = 0; i < 5; i++) rect(g, x - 6 + i, y - 14 - i, 13 - i * 2, 1, i % 2 ? '#f7efe2' : c); for (let i = 0; i < 6; i++) { rect(g, x - 5 + i * .7, y - 13 + i, 1, 1, '#dcebf5'); rect(g, x + 5 - i * .7, y - 13 + i, 1, 1, '#dcebf5'); } }
  rect(g, x - 4, y - 7, 8, 7, c); rect(g, x - 1, y - 7, 2, 7, '#ffd86b'); rect(g, x - 4, y - 5, 8, 1, '#ffd86b'); rect(g, x - 2, y - 8, 4, 1, '#ffd86b');
}
function giantCake(g, x, b, bites, candles, time) {     // three tiers, eaten from the right
  const tiers = [[29, 15, '#e8929c', '#c9626c'], [21, 13, '#f3d9a4', '#d9ae6c'], [13, 11, '#e8929c', '#c9626c']];
  g.save();
  if (bites) { g.beginPath(); g.rect(x - 40, b - 90, 72 - bites * 18, 100); for (let j = 0; j < 9; j++) g.rect(x + 32 - bites * 18, b - 50 + j * 7, 4, 4); g.clip(); }
  rect(g, x - 34, b - 3, 69, 3, '#b4cee6'); rect(g, x - 34, b - 3, 69, 1, '#ffffff');
  let y = b - 3;
  tiers.forEach(([half, h, c, shade], n) => {
    rect(g, x - half - 1, y - h, half * 2 + 3, h, WOOD.line); rect(g, x - half, y - h, half * 2 + 1, h, c); rect(g, x - half, y - h, half * .5, h, shade); rect(g, x - half, y - 4, half * 2 + 1, 1, '#fffaf0');
    for (let i = -half; i <= half; i++) rect(g, x + i, y - h - 1, 1, 4 + Math.round(Math.abs(Math.sin((i + n) * .55)) * 4), '#fffaf0');
    for (let i = -half + 3; i < half; i += 7) { rect(g, x + i, y - h - 3, 3, 3, '#d2433f'); rect(g, x + i + 1, y - h - 4, 1, 1, '#4fa36b'); }
    y -= h;
  });
  for (const i of [-8, 0, 8]) {
    rect(g, x + i, y - 9, 2, 8, i ? '#67d6ff' : '#ffd86b');
    if (candles) { rect(g, x + i, y - 12 - (Math.sin(time * 8 + i) > 0 ? 1 : 0), 2, 3, '#ff9a3c'); rect(g, x + i, y - 10, 2, 1, '#fff0a8'); glow(g, x + i + 1, y - 11, 12, '#ff9a3c', .5); }
  }
  g.restore();
}
function balloons(g, x, y) {
  [[-17, 4, '#e8483f'], [17, 3, '#3fa9e0'], [-7, -7, '#ffc75c'], [8, -8, '#4fa36b'], [0, 5, '#e8707a']].forEach(([dx, dy, c]) => {
    for (let i = 0; i < 20; i++) rect(g, x + dx * (1 - i / 20), y + dy + 9 + (22 - dy) * i / 20, 1, 1, '#dcebf5');
    disc(g, x + dx, y + dy, 8, WOOD.line, 1.12); disc(g, x + dx, y + dy, 7, c, 1.12); rect(g, x + dx + 2, y + dy - 4, 2, 3, '#fffaf0');
  });
}
function room(g, W, H, table) {                         // the cosy room outside the snow globe
  rect(g, 0, 0, W, H, '#2c1a2b');
  for (let x = 0; x < W; x += 14) { rect(g, x, 0, 7, table, '#331e2e'); for (let y = 6; y < table; y += 18) rect(g, x + 9, y + (x % 28 ? 9 : 0), 3, 3, '#43283a'); }
  glow(g, 0, table - 6, 110, '#c9561f', .5); glow(g, W, 0, 80, '#8a4a2a', .35);
  rect(g, 0, table, W, H - table, WOOD.mid); rect(g, 0, table, W, 2, WOOD.hi);
  for (let y = table + 7; y < H; y += 9) { rect(g, 0, y, W, 1, WOOD.dark); for (let x = (y * 7) % 40; x < W; x += 61) rect(g, x, y + 4, 22, 1, '#73412d'); }
}

'use strict';
// Materials for the 3D house: every surface is painted here, pixel by pixel, with a height map that becomes its bumps.
// One tile is 256 pixels and covers 2.56 metres, so a pixel is one centimetre of the house.
const Skins = (() => {
  const N = 256, names = [], painters = [], swatches = [];
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  // Three sheets of cloudy noise that repeat without a seam: broad, middling and fine.
  const clouds = [4, 16, 64].map((cells, k) => {
    const out = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0, a = .5;
      for (let c = cells, o = 0; o < 3 && c <= N; o++, c *= 2, a /= 2) {
        const u = x / N * c, w = y / N * c, i = Math.floor(u), j = Math.floor(w), fu = step(0, 1, u - i), fw = step(0, 1, w - j), h = (p, q) => hash((p + c) % c + k * 97 + o * 31, (q + c) % c + 7);
        v += a * ((h(i, j) * (1 - fu) + h(i + 1, j) * fu) * (1 - fw) + (h(i, j + 1) * (1 - fu) + h(i + 1, j + 1) * fu) * fw);
      }
      out[y * N + x] = v / .875;
    }
    return out;
  });
  const cloud = (k, x, y) => clouds[k][(y & 255) * N + (x & 255)];

  // A painter gets a pixel and fills in o: colour r g b, height h (0-1), gloss s and cut-out a.
  const add = (name, paint) => { names.push(name); painters.push(paint); };
  const tint = (o, [r, g, b], k) => { o.r = r * k; o.g = g * k; o.b = b * k; };
  const blend = (o, [r, g, b], t) => { o.r += (r - o.r) * t; o.g += (g - o.g) * t; o.b += (b - o.b) * t; };

  function wood(light, dark, wide, gloss) {              // boards along y
    const L = hex(light), D = hex(dark);
    return (x, y, o) => {
      const n = Math.floor(x / wide), u = x - n * wide, cut = Math.floor(hash(n, 5) * N), yy = (y + cut) & 255, half = yy >> 7, v = yy & 127, own = hash(n * 2 + half, 9);
      const grain = Math.sin((u + cloud(0, x + n * 40, (y >> 2) + n * 71) * 26 + cloud(2, x * 2, y >> 3) * 3) * .9) * .5 + .5, knot = Math.hypot(u - wide * .5, (v - 30 - own * 60) * .45), ring = own > .55 && knot < 8 ? Math.sin(knot * 1.7) * .5 + .5 : 0;
      tint(o, L, .72 + own * .38); blend(o, D, clamp(grain * .5 + ring * .7 + cloud(2, x, y) * .22 - .1));
      const gap = u < 1 || v < 1, rim = u < 2 || u > wide - 2 || v < 2 || v > 125; o.h = gap ? 0 : rim ? .72 : .84 + grain * .1 - ring * .1; o.s = gap ? 0 : gloss * (.6 + own * .4) * (1 - cloud(1, x, y) * .5);
      if (gap) tint(o, D, .35); if ((v === 4 || v === 123) && (u === 4 || u === wide - 5)) { tint(o, [40, 34, 34], 1); o.h = .7; }
    };
  }
  function paper(base, stripe, motif, second) {           // striped wallpaper with a printed sprig, a little stained
    const A = hex(base), B = hex(stripe), C = hex(motif), D = hex(second), SPRIG = ['.....a.....', '....aaa....', '..a.aaa.a..', '.aaa.a.aaa.', '..aaabaaa..', 'a..abbba..a', 'aa.bbbbb.aa', 'a..abbba..a', '..aaabaaa..', '.aaa.a.aaa.', '..a.aaa.a..', '....aaa....', '.....a.....'];
    return (x, y, o) => {
      const s = x % 64, band = s < 32, stain = step(.52, .8, cloud(0, x + 31, y)), weave = ((x ^ y) & 1) * .03;
      tint(o, band ? A : B, .95 + weave + cloud(2, x, y) * .12); o.h = .5 + cloud(2, x, y) * .1; o.s = band ? .12 : .05;
      if (s === 0 || s === 32 || s === 2 || s === 30) { blend(o, D, .75); o.h += .12; o.s = .3; }
      const cy = (y + (x >> 6 & 1 ? 32 : 0)) & 63, m = SPRIG[cy - 25]?.[s - 11]; if (m && m !== '.') { tint(o, m === 'a' ? C : D, .95); o.h = .75; o.s = .35; }
      const cy2 = (y + 32 + (x >> 6 & 1 ? 32 : 0)) & 63, m2 = Math.abs(s - 48) + Math.abs(cy2 - 32); if (m2 < 4) { tint(o, m2 < 2 ? C : D, .9); o.h = .7; }
      blend(o, [38, 26, 20], stain * .5); if (cloud(1, x, y * 2) > .78) { o.h -= .25; blend(o, [120, 104, 84], .35); }
    };
  }
  const wrap = (base, mark, bow, kind) => { const A = hex(base), B = hex(mark), C = hex(bow); return (x, y, o) => {
    const crease = cloud(1, x, y); tint(o, A, .85 + crease * .3); o.h = .45 + crease * .2; o.s = .45;
    if (kind === 0 && Math.hypot(x % 32 - 16, (y + (x >> 5 & 1) * 16) % 32 - 16) < 5.5) tint(o, B, .95);
    if (kind === 1 && (x + y) % 40 < 13) tint(o, B, .95);
    if (kind === 2) { const u = Math.abs(x % 36 - 18), v = Math.abs((y + (Math.floor(x / 36) & 1) * 18) % 36 - 18); if ((u < 1.5 && v < 8) || (v < 1.5 && u < 8) || (u === v && u < 6)) tint(o, B, 1); }
    if (Math.abs(x - 128) < 17 || Math.abs(y - 128) < 17) { const e = Math.min(Math.abs(Math.abs(x - 128) - 17), Math.abs(Math.abs(y - 128) - 17)); tint(o, C, .85 + ((x + y) & 3) * .05); o.h = .85; o.s = .7; if (e < 2) tint(o, C, .55); }
  }; };

  add('swatch', (x, y, o) => { const c = swatches[(y >> 4) * 16 + (x >> 4)]; if (c) tint(o, c, 1); else tint(o, [255, 0, 255], 1); o.h = .5; o.s = .5; });
  add('floor', wood('#8a5a3a', '#43261d', 32, .55));
  add('dark', wood('#5b3526', '#27130f', 64, .5));
  add('pale', wood('#b98a58', '#7a4f30', 64, .3));
  add('green', paper('#2c4a3d', '#355748', '#7fa07a', '#b99a55'));
  add('red', paper('#5a2229', '#692a30', '#a8584e', '#c09a58'));
  add('blue', paper('#2b3a5e', '#33466e', '#8aa0c8', '#c8b98a'));
  add('ochre', paper('#6a5432', '#77603a', '#3f5a48', '#b0503c'));
  add('panel', (x, y, o) => {                            // wainscot: square panels with a bevel
    const u = x & 63, v = y % 90, e = Math.min(u, 63 - u, v, 89 - v), grain = cloud(2, x * 3, y >> 2);
    tint(o, [74, 42, 32], .8 + grain * .5); o.h = e < 9 ? .8 : e < 13 ? .8 - (e - 9) * .12 : e < 18 ? .35 + (e - 13) * .08 : .75; o.s = .45; if (e < 1 || e === 13) tint(o, [24, 12, 12], 1); if (e === 9 || e === 18) blend(o, [150, 96, 66], .5);
  });
  add('plaster', (x, y, o) => { const c = cloud(1, x, y), crack = Math.abs(cloud(0, x + 90, y + 20) - .5) < .0055 * step(.5, .75, cloud(1, x + 40, y + 130)); tint(o, [116, 104, 100], .8 + c * .35); blend(o, [66, 50, 44], step(.55, .85, cloud(0, x, y)) * .7); o.h = .6 + c * .2; o.s = .04; if (crack) { tint(o, [62, 52, 52], 1); o.h = .4; } });
  add('brick', (x, y, o) => {
    const row = Math.floor(y / 16), xx = (x + (row & 1) * 16) & 255, n = xx >> 5, u = xx & 31, v = y & 15, own = hash(n, row), c = cloud(2, x, y), edge = Math.min(u, v, 31 - u, 15 - v) + (c - .5) * 2.4;
    if (edge < 1.2) { tint(o, [70, 62, 62], .7 + c * .4); o.h = .15 + c * .1; o.s = 0; } else { tint(o, own > .8 ? [92, 48, 44] : [128, 62, 48], .7 + own * .35 + (c - .5) * .5); o.h = .62 + own * .2 + c * .16 + Math.min(edge, 3) * .03; o.s = .08; }
    blend(o, [16, 13, 16], step(.45, .8, cloud(0, x, y)) * .75);
  });
  add('tiles', (x, y, o) => { const n = (x >> 5) + (y >> 5), u = x & 31, v = y & 31, e = Math.min(u, v, 31 - u, 31 - v), own = hash(x >> 5, y >> 5), c = cloud(1, x, y); if (e < 1) { tint(o, [36, 32, 36], 1); o.h = .1; o.s = 0; } else { tint(o, n & 1 ? [168, 156, 138] : [44, 58, 62], .75 + own * .22 + c * .14); o.h = .8 + own * .05 - (e < 2 ? .15 : 0); o.s = .8 - c * .5; } if (own > .9 && Math.abs(u - v + (c - .5) * 14) < 1) { o.h = .3; blend(o, [20, 16, 18], .7); } });
  add('rug', (x, y, o) => {                              // fits the whole rug: borders, and a big star of diamonds
    const e = Math.min(x, y, 255 - x, 255 - y), u = Math.abs(x - 128), v = Math.abs(y - 128), d = u + v, w = ((x + y * 2) & 3) * .06;
    let c = [112, 28, 34]; if (e < 5) c = (x + y) % 6 < 3 ? [196, 170, 120] : [60, 20, 26]; else if (e < 11) c = [30, 44, 58]; else if (e < 25) c = (Math.abs((x + y) % 24 - 12) < 5) ? [198, 160, 84] : [82, 22, 30]; else if (e < 28) c = [198, 160, 84];
    else if (d < 88 && d > 80 || d < 44 && d > 38) c = [198, 160, 84]; else if (d < 38) c = d % 12 < 6 ? [30, 60, 62] : [160, 60, 48]; else if (d < 80) c = (x % 14 < 7) === (y % 14 < 7) ? [84, 22, 32] : [38, 50, 62]; else if (Math.hypot(u % 26 - 13, v % 26 - 13) < 4) c = [190, 120, 66];
    tint(o, c, .72 + w + cloud(2, x, y) * .35); blend(o, [30, 20, 20], step(.6, .85, cloud(0, x, y)) * .5); o.h = .4 + ((x & 1) ^ (y & 1)) * .22 + cloud(2, x, y) * .2; o.s = .02;
  });
  add('window', (x, y, o) => {                           // a frosted window with the moon behind it
    const bar = Math.abs(x - 128) < 5 || Math.abs(y - 118) < 5, frame = Math.min(x, y, 255 - x, 255 - y) < 14, u = Math.abs(x - 128) % 128, v = y > 118 ? 255 - y : 118 - y, corner = Math.min(118 - u + 0, 999), frost = clamp(1.25 - Math.min(corner, v - 10) / 34 + (cloud(1, x, y) - .5) * 1.4);
    if (frame || bar) { tint(o, [92, 60, 46], .8 + cloud(2, x, y >> 2) * .4); o.h = .9; o.s = .3; o.dull = true; return; }
    tint(o, [38, 66, 120], .55 + (1 - y / 255) * .5); if (Math.hypot(x - 178, y - 62) < 21) tint(o, [235, 236, 214], 1); else blend(o, [150, 180, 220], clamp(1 - Math.hypot(x - 178, y - 62) / 90) * .5);
    if (y > 196 + Math.sin(x * .05) * 10) tint(o, [120, 150, 196], .8); if (hash(x >> 1, y >> 1) > .994) tint(o, [240, 244, 255], 1);
    const fern = Math.sin(x * .5 + Math.sin(y * .33) * 3) * Math.sin(y * .42 + Math.sin(x * .21) * 4); blend(o, [196, 220, 246], frost * (.55 + fern * .3)); o.h = .3 + frost * fern * .3; o.s = .9;
  });
  add('cloth', (x, y, o) => { const k = ((x & 3) < 2) === ((y & 3) < 2), c = cloud(0, x, y), f = cloud(1, x, y); tint(o, [138, 22, 26], .62 + (k ? .12 : 0) + f * .4); blend(o, [28, 10, 14], step(.42, .8, c) * .85); o.h = .4 + (k ? .2 : 0) + f * .4; o.s = .03; });
  add('fur', (x, y, o) => { const c = cloud(2, x + cloud(1, x, y) * 20 | 0, y >> 1), d = cloud(0, x, y); tint(o, [206, 196, 180], .5 + c * .65); blend(o, [86, 58, 44], step(.4, .75, d) * .8); o.h = c; o.s = 0; });
  add('skin', (x, y, o) => { const c = cloud(1, x, y), f = cloud(2, x, y), crack = Math.abs(cloud(1, x + 60, y + 90) - .5) < .02; tint(o, [128, 122, 112], .6 + c * .5); blend(o, [74, 40, 48], step(.5, .8, cloud(0, x, y)) * .6); o.h = .5 + f * .4; o.s = .35; if (crack) { tint(o, [36, 22, 28], 1); o.h = .2; } });
  add('leather', (x, y, o) => { const c = cloud(2, x, y), d = cloud(1, x, y); tint(o, [34, 28, 32], .7 + d * .7); o.h = .5 + c * .5; o.s = .5 * d + .15; });
  add('iron', (x, y, o) => { const c = cloud(2, x, y), r = cloud(0, x, y); tint(o, [52, 52, 60], .7 + c * .5); blend(o, [96, 52, 32], step(.5, .75, r) * .55); o.h = .6 + c * .3; o.s = .55; });
  add('gold', (x, y, o) => { const c = cloud(1, x, y); tint(o, [226, 164, 58], .72 + c * .45); o.h = .6 + cloud(2, x, y) * .1; o.s = 1; });
  add('needles', (x, y, o) => {                          // a fir branch, cut out: the stem runs along y
    const u = Math.abs(x - 128), lean = y + u * .75, comb = (lean % 8), wide = 112 * Math.sin(clamp((y + 14) / 270) * Math.PI) ** .7 * (.82 + hash(Math.floor(lean / 8), x < 128 ? 1 : 2) * .3), on = u < 4 || (u < wide && comb < 3.4 - u / 60 + hash(x, y >> 2));
    o.a = on ? 1 : 0; const c = hash(Math.floor(lean / 8), 3); tint(o, u < 4 ? [70, 46, 34] : [30, 84, 60], .55 + c * .5 + u / 300); if (c > .72 && u > wide * .45) tint(o, [176, 200, 222], .8 + hash(x, y) * .2); o.h = comb < 2 ? .8 : .5; o.s = .1;
  });
  add('wrapA', wrap('#a02a34', '#f0e2c8', '#d9a441', 0)); add('wrapB', wrap('#2a6a50', '#e4d6b4', '#a8323f', 1)); add('wrapC', wrap('#2f4a86', '#cfe0f4', '#d8d8e4', 2));
  const SPINES = ['#7a2a2c', '#2c4a3d', '#2b3a5e', '#6a5432', '#4a2a4e', '#8a5a34', '#39424a', '#a08a5a'].map(hex);
  add('books', (x, y, o) => {                            // two shelves of spines
    const row = y >> 7, v = y & 127, key = (x >> 3) + row * 40, n = Math.floor((x + hash(x >> 5, row) * 6) / 11), u = (x + hash(x >> 5, row) * 6) % 11, tall = 82 + hash(n, row + 3) * 32, lean = hash(n, row) > .93;
    if (v > 117) { tint(o, [70, 40, 30], .8 + cloud(2, x >> 1, y) * .4); o.h = .95; o.s = .4; return; }
    if (117 - v > tall || lean) { tint(o, [14, 9, 12], 1); o.h = 0; o.s = 0; return; }
    const c = SPINES[Math.floor(hash(n, row + 9) * 8)]; tint(o, c, .7 + hash(n, 4) * .4 + Math.sin(u / 11 * Math.PI) * .25); o.h = .45 + Math.sin(u / 11 * Math.PI) * .4; o.s = .25; const t = 117 - v; void key;
    if (Math.abs(t - 14) < 1.5 || Math.abs(t - tall + 12) < 1.5 || (hash(n, 6) > .5 && Math.abs(t - tall * .6) < 7 && u > 3 && u < 8)) { tint(o, [206, 166, 84], .9); o.s = .8; }
  });
  add('quilt', (x, y, o) => { const n = hash(x >> 6, y >> 6), u = x & 63, v = y & 63, e = Math.min(u, v, 63 - u, 63 - v), c = [[96, 44, 52], [58, 74, 104], [150, 126, 92], [58, 86, 74]][Math.floor(n * 4)]; tint(o, c, .8 + cloud(1, x, y) * .35); if (n > .5 ? (u + v) % 16 < 5 : Math.hypot(u % 16 - 8, v % 16 - 8) < 3) blend(o, [222, 208, 180], .6); o.h = clamp(e / 12) * .7 + cloud(1, x, y) * .3; if (e < 2 && ((u + v) & 3) < 2) tint(o, [226, 214, 190], .9); o.s = 0; });
  add('linen', (x, y, o) => { const c = cloud(1, x, y); tint(o, [188, 182, 178], .72 + c * .36); o.h = c; o.s = 0; });
  add('sack', (x, y, o) => { const a = (x >> 1) & 1, b = (y >> 1) & 1, c = cloud(1, x, y); tint(o, [112, 84, 56], .5 + (a ^ b ? .22 : 0) + c * .4); blend(o, [40, 12, 16], step(.55, .75, cloud(0, x + 50, y)) * .75); o.h = (a ^ b ? .3 : 0) + c * .6; o.s = 0; });
  add('clock', (x, y, o) => {                            // Roman ticks, both hands almost at twelve
    const u = x - 128, v = y - 128, r = Math.hypot(u, v), a = (Math.atan2(u, -v) + Math.PI * 2) % (Math.PI * 2), h = a / Math.PI * 6, near = Math.abs(h - Math.round(h)) * r * .52; tint(o, [216, 198, 160], .8 + cloud(1, x, y) * .25); o.h = .4; o.s = .3;
    if (r > 122) { tint(o, [190, 140, 58], 1); o.h = 1; o.s = 1; } else if (r > 88 && r < 110 && near < (Math.round(h) % 3 ? 3 : 6)) tint(o, [36, 22, 28], 1); else if (r > 113 && r < 116) tint(o, [36, 22, 28], 1);
    const hand = (angle, long, w) => { const c = Math.cos(angle), s = Math.sin(angle), along = u * s - v * c, off = Math.abs(u * c + v * s); return along > -12 && along < long && off < w * (1 - along / long * .7); }; if (hand(-.03, 58, 7) || hand(-.09, 86, 5)) { tint(o, [26, 16, 22], 1); o.h = .9; }
  });
  add('snow', (x, y, o) => { const c = cloud(1, x, y); tint(o, [150, 178, 214], .75 + c * .35); o.h = c; o.s = .3; });
  // Portraits are the villagers themselves. When things go wrong in the house, so do the portraits.
  const portrait = (look, wrong) => { let d; return (x, y, o) => {
    if (!d) { const c = sketch(32, 32), p = c.getContext('2d', { willReadFrequently: true }); rect(p, 0, 0, 32, 32, wrong ? '#1a0c10' : '#4a5a4e'); p.setTransform(1.6, 0, 0, 1.6, 0, 0); p.imageSmoothingEnabled = false; figure(p, 10, 27, LOOKS[look], {}); d = p.getImageData(0, 0, 32, 32).data; }
    const melt = wrong ? Math.round(Math.sin(x * .09) * 7 + cloud(1, x, 0) * 26 * clamp((y - 80) / 120)) : 0, i = (clamp((y - melt) >> 3, 0, 31) * 32 + (x >> 3)) * 4, stroke = cloud(2, x, y * 2); tint(o, [d[i], d[i + 1], d[i + 2]], wrong ? .42 + stroke * .2 : .7 + stroke * .35);
    if (wrong) for (const e of [104, 152]) { const r = Math.hypot(x - e, (y - 104) * .8); if (r < 17) tint(o, [6, 2, 4], 1); if (r < 4) tint(o, [255, 210, 120], 1); }
    const e = Math.min(x, y, 255 - x, 255 - y); o.h = .4 + stroke * .2; o.s = .35; if (e < 22) { tint(o, [168, 118, 50], .6 + (e < 4 || e > 18 ? .3 : 0) + cloud(2, x, y) * .3); o.h = .7 + Math.sin(e / 22 * Math.PI) * .3; o.s = .7; }
  }; };
  const SITTERS = ['granny', 'postie', 'lamplighter'];
  SITTERS.forEach((l, i) => { add('face' + i, portrait(l, false)); add('odd' + i, portrait(l, true)); });

  /* ---------- the station and its trains (glass.js draws these; the house above does without) ---------- */
  const HOUSE = names.length;
  add('powder', (x, y, o) => { const c = cloud(1, x, y), f = cloud(2, x, y); tint(o, [206, 220, 240], .8 + c * .24); if (hash(x, y) > .992) tint(o, [255, 255, 255], 1); o.h = c * .7 + f * .3; o.s = .35; });
  add('ballast', (x, y, o) => { let best = 9, own = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = (x >> 3) + i, v = (y >> 3) + j, a = hash(u & 31, v & 31), d = Math.hypot((u + .2 + a * .6) * 8 - x, (v + .2 + hash(v & 31, u & 31) * .6) * 8 - y); if (d < best) { best = d; own = a; } } const snow = step(.42, .62, cloud(1, x, y)); tint(o, [88, 88, 104], .55 + own * .6 - best * .05); blend(o, [190, 206, 230], snow * (best < 4 ? .75 : .3)); o.h = clamp(1 - best / 6); o.s = .15; });
  add('paving', (x, y, o) => { const row = y >> 6, xx = (x + (row & 1) * 32) & 255, u = xx & 63, v = y & 63, e = Math.min(u, v, 63 - u, 63 - v), own = hash(xx >> 6, row + 40), c = cloud(2, x, y); tint(o, [126, 122, 134], e < 1 ? .35 : .72 + own * .22 + (c - .5) * .25); blend(o, [200, 214, 236], step(.6, .8, cloud(0, x, y)) * .55); o.h = e < 1 ? 0 : e < 3 ? .6 : .75 + c * .12; o.s = .25; });
  add('ice', (x, y, o) => { const c = cloud(0, x, y), crack = Math.abs(cloud(0, x + 90, y + 30) - .5) < .008; tint(o, [92, 140, 178], .6 + c * .5); if (crack) tint(o, [214, 236, 250], 1); o.h = .5 + cloud(1, x, y) * .1; o.s = .95; });
  add('marble', (x, y, o) => { const n = (x >> 6) + (y >> 6), u = x & 63, v = y & 63, e = Math.min(u, v, 63 - u, 63 - v), d = Math.abs(u - 32) + Math.abs(v - 32), vein = Math.abs(cloud(0, x + n * 40, y) - .5) < .012; tint(o, d < 13 ? [122, 44, 48] : n & 1 ? [206, 194, 172] : [64, 82, 88], .85 + cloud(1, x, y) * .2); if (vein) blend(o, [240, 232, 214], .4); if (e < 1) tint(o, [40, 34, 38], 1); o.h = e < 1 ? .2 : .8; o.s = .95; });
  add('velvet', (x, y, o) => { const u = (x + (y >> 5 & 1) * 16) % 32 - 16, v = y % 32 - 16, d = Math.abs(u) + Math.abs(v), b = Math.hypot(u, v); tint(o, [142, 34, 44], .62 + clamp(b / 20) * .5 + cloud(2, x, y) * .16); o.h = clamp(b / 14) - (Math.abs(d - 16) < 1 ? .25 : 0); o.s = .22; if (b < 2.4) { tint(o, [214, 160, 74], 1); o.h = .9; o.s = .9; } });
  add('inlay', (x, y, o) => {                              // polished coach panels with a line of brass and a star
    const u = x & 127, v = y & 127, e = Math.min(u, v, 127 - u, 127 - v), g = Math.sin((x + cloud(0, x, y >> 2) * 30) * .55) * .5 + .5, a = Math.abs(u - 64), b = Math.abs(v - 64); tint(o, [118, 62, 38], .72 + g * .16 + cloud(2, x, y >> 3) * .2); o.h = e < 5 ? .85 : e < 9 ? .45 : .7; o.s = .75; if (e === 12 || e === 13) { tint(o, [220, 168, 78], 1); o.s = 1; } if (a * b < 34 && a + b < 26) { tint(o, a + b < 9 ? [232, 190, 104] : [54, 30, 26], 1); o.s = .9; }
  });
  add('runner', (x, y, o) => { const u = x & 127, e = Math.min(u, 127 - u), w = ((x + y * 2) & 3) * .05, d = Math.abs(u - 64) + Math.abs((y & 63) - 32); let c = [30, 58, 72]; if (e < 5) c = [200, 160, 88]; else if (e < 11) c = [118, 30, 38]; else if (d < 9) c = [200, 160, 88]; else if (d < 20) c = [118, 30, 38]; else if (d > 26 && d < 29) c = [200, 160, 88]; tint(o, c, .75 + w + cloud(2, x, y) * .3); o.h = .5 + ((x ^ y) & 1) * .2; o.s = .03; });
  add('emboss', (x, y, o) => { const u = (x & 63) - 32, v = (y & 63) - 32, r = Math.hypot(u, v), p = Math.sin(Math.atan2(v, u) * 8) * 4; const on = Math.abs(r - 20 - p) < 2 || r < 6; tint(o, [214, 200, 172], .8 + cloud(1, x, y) * .16); o.h = on ? .95 : .55; o.s = .3; if (Math.max(Math.abs(u), Math.abs(v)) > 30) { tint(o, [196, 150, 78], .9); o.h = .9; o.s = .8; } });
  add('nightpane', (x, y, o) => {                          // arched station glass, lit from inside
    const u = x & 63, v = y & 63, bar = u < 3 || v < 3; tint(o, bar ? [54, 40, 44] : [255, 196, 112], bar ? 1 : .72 + cloud(1, x, y) * .36); o.h = bar ? 1 : .4; o.s = .6;
  });
  const drawn = paint => { let d; return (x, y, o) => { if (!d) { const c = sketch(N, N), p = c.getContext('2d', { willReadFrequently: true }); paint(p); d = p.getImageData(0, 0, N, N).data; } const i = (y * N + x) * 4; tint(o, [d[i], d[i + 1], d[i + 2]], 1); o.a = d[i + 3] > 120 ? 1 : 0; o.h = .5; o.s = .25; }; };
  const big = (p, s, cx, y, k, c, back) => { p.save(); p.translate(Math.round(cx - textWidth(s) * k / 2), y); p.scale(k, k); if (back) text(p, s, 1, 1, back); text(p, s, 0, 0, c); p.restore(); };
  // Eight signs on one sheet, each 256 by 32. SIGNS[i] is the i-th from the top.
  const SIGNS = ['SNOWBELL STATION', 'TICKETS', 'NORTH POLE EXPRESS', 'PLATFORM 9 AND A BIT', 'TEA ROOM', 'MIND THE GAP', 'DINING CAR', 'LOST LUGGAGE'];
  add('signs', drawn(p => SIGNS.forEach((s, i) => { const y = i * 32; px(p, 0, y, 256, 32, '#d8a24a'); px(p, 3, y + 3, 250, 26, i % 2 ? '#7a2430' : '#1f3a5e'); px(p, 3, y + 3, 250, 2, 'rgba(255,255,255,.25)'); big(p, s, 128, y + 9, 2, '#fff3dc', '#120c1c'); })));
  add('times', drawn(p => {                                // the departures board
    px(p, 0, 0, 256, 256, '#6b4632'); px(p, 8, 8, 240, 240, '#12101c'); big(p, 'DEPARTURES', 128, 16, 2, '#ffd86b'); [['23:55', 'NORTH POLE', 'HERE'], ['00:10', 'CAVES', 'ON TIME'], ['00:25', 'WOODS', 'LATE'], ['00:40', 'LAKE', 'THIN ICE'], ['01:00', 'BED', 'SOON'], ['07:00', 'BREAKFAST', 'HOPE SO']].forEach(([a, b, c], i) => { const y = 48 + i * 32; px(p, 14, y - 6, 228, 26, '#1c1828'); for (const [s, x, k] of [[a, 20, '#8ff0e0'], [b, 74, '#fff3dc'], [c, 186, i ? '#ffb45a' : '#7dff9a']]) text(p, s, x, y + 3, k); });
  }));
  const poster = (sky, hillc, words, art) => drawn(p => { px(p, 0, 0, 256, 256, '#e8d8b4'); px(p, 14, 14, 228, 228, sky); disc(p, 128, 250, 120, hillc, .55); art(p); px(p, 14, 206, 228, 36, '#e8d8b4'); big(p, words, 128, 214, 2, '#a8323f'); });
  add('posterA', poster('#1c3a6a', '#dce8f8', 'VISIT WINTER', p => { disc(p, 186, 60, 20, '#fff3c4'); for (const [x, h] of [[60, 90], [96, 66], [190, 80]]) pine(p, x, 200, h, PINE_NEAR, SNOW.hi); }));
  add('posterB', poster('#7a2a3c', '#f7efe2', 'HOT COCOA', p => { disc(p, 128, 128, 52, '#1f3a5e'); px(p, 92, 100, 72, 70, '#fff3dc'); px(p, 92, 100, 72, 10, '#6b3a28'); for (const x of [110, 130, 148]) disc(p, x, 100, 9, '#ffffff'); }));
  add('ledger', (x, y, o) => { const r = y % 24, n = hash(x >> 4, y / 24 | 0); tint(o, [226, 212, 178], .85 + cloud(1, x, y) * .15); if (r > 9 && r < 14 && n > .25 && x > 16 && x < 240) tint(o, [70, 60, 80], 1); o.h = .5; o.s = .1; });

  const id = name => { const i = names.indexOf(name); if (i < 0) throw Error('No such material: ' + name); return i; };
  // A flat colour, for toys and other small things: a place on the swatch sheet instead of a sheet of its own.
  function flat(colour) {
    const c = hex(colour), key = c.join(); let i = swatches.findIndex(s => s.join() === key); if (i < 0) i = swatches.push(c) - 1;
    return { layer: 0, uv: [((i & 15) + .5) / 16, ((i >> 4) + .5) / 16] };
  }
  function build(use = names.slice(0, HOUSE).map((_, i) => i)) {      // every sheet as [colour + cut-out] and [bumps + gloss]
    const size = N * N * 4, colour = new Uint8Array(size * use.length), bumps = new Uint8Array(size * use.length), high = new Float32Array(N * N);
    use.forEach((l, page) => {
      const paint = painters[l], at = page * size, o = {};
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, p = at + i * 4; o.r = o.g = o.b = 0; o.h = .5; o.s = 0; o.a = 1; paint(x, y, o); high[i] = o.h; colour[p] = clamp(o.r, 0, 255); colour[p + 1] = clamp(o.g, 0, 255); colour[p + 2] = clamp(o.b, 0, 255); colour[p + 3] = o.a * 255; bumps[p + 3] = clamp(o.s) * 255; }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const p = at + (y * N + x) * 4, h = (i, j) => high[(j & 255) * N + (i & 255)], dx = (h(x - 1, y) - h(x + 1, y)) * 1.5, dy = (h(x, y - 1) - h(x, y + 1)) * 1.5, n = l ? 1 / Math.hypot(dx, dy, 1) : 1;
        bumps[p] = (l ? dx * n * .5 + .5 : .5) * 255; bumps[p + 1] = (l ? dy * n * .5 + .5 : .5) * 255; bumps[p + 2] = (n * .5 + .5) * 255;
      }
    });
    return { size: N, layers: use.length, colour, bumps };
  }
  return { build, id, flat, SIGNS };
})();

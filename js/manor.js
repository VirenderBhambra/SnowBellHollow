'use strict';
// The house at midnight, in metres: x runs east, z south and y up. Everything in it is built here from boxes, turned shapes and
// limbs into plain lists of triangles; lantern.js lights and draws them, dread.js has the rules.
const M4 = {
  one: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; },
  move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  size: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  chain: (...m) => m.reduce(M4.mul),
  at: (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12]),
};

const Manor = (() => {
  const TILE = 2.56, HIGH = 2.7, THICK = .09;
  // Rooms: [x0, z0, x1, z1], wallpaper, floor, the colour and place of its lamp.
  const ROOMS = {
    living: { box: [0, 0, 8, 7], paper: 'green', floor: 'floor', lamp: [.75, .62, 3.6], hue: [1, .43, .14], power: 5.2, reach: 9.5, fire: true },
    kitchen: { box: [0, 7, 8, 14], paper: 'ochre', floor: 'tiles', lamp: [4, 1.95, 10.5], hue: [1, .68, .34], power: 2.7, reach: 7 },
    hall: { box: [8, 0, 11, 14], paper: 'red', floor: 'floor', lamp: [9.5, 2.25, 8.4], hue: [1, .6, .28], power: 2.1, reach: 8 },
    study: { box: [11, 0, 18, 5], paper: 'green', floor: 'dark', lamp: [14.45, 1.22, 2.25], hue: [.62, 1, .55], power: 1.9, reach: 6.5 },
    nursery: { box: [11, 5, 18, 9.5], paper: 'blue', floor: 'floor', lamp: [17.1, 1.2, 8.7], hue: [1, .5, .72], power: 2.1, reach: 7 },
    bedroom: { box: [11, 9.5, 18, 14], paper: 'blue', floor: 'floor', lamp: [15.35, .98, 13.45], hue: [1, .66, .3], power: 2.3, reach: 7 },
  };
  // Walls: along x ('x', z, from, to) or along z ('z', x, from, to). Gaps are doors [middle, half width]; panes are windows.
  const WALLS = [
    { run: 'x', at: 0, from: 0, to: 18, panes: [1.7, 3.9, 9.5, 12.5] }, { run: 'x', at: 14, from: 0, to: 18, panes: [2, 5.6, 13.2, 16.6] }, { run: 'z', at: 0, from: 0, to: 14, panes: [8.4] }, { run: 'z', at: 18, from: 0, to: 14, panes: [2.5, 7.2, 11.6] },
    { run: 'x', at: 7, from: 0, to: 8, doors: [3] }, { run: 'z', at: 8, from: 0, to: 14, doors: [4.6, 10.5] }, { run: 'z', at: 11, from: 0, to: 14, doors: [2.5, 7, 12] }, { run: 'x', at: 5, from: 11, to: 18, doors: [16] }, { run: 'x', at: 9.5, from: 11, to: 18, doors: [12.6] },
  ];
  const DOOR = .56, LINTEL = 2.12;
  const roomAt = (x, z) => Object.keys(ROOMS).find(r => { const [a, b, c, d] = ROOMS[r].box; return x >= a && x <= c && z >= b && z <= d; }) || 'hall';

  /* ---------- making triangles ---------- */
  const STRIDE = 11;                                     // place 3, normal 3, picture 2, material, glow, bone
  function maker() {
    const v = [], idx = []; let m = M4.one(), bone = 0; const stack = [];
    const mats = new Map(), matOf = s => { if (!mats.has(s)) mats.set(s, s[0] === '#' ? Skins.flat(s) : { layer: Skins.id(s) }); return mats.get(s); };
    const spin = ([x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[i + 4] * y + m[i + 8] * z);
    function vert(p, n, u, w, mat, glow) { const q = M4.at(m, p), k = spin(n), l = Math.hypot(...k) || 1, t = mat.uv || [u, w]; v.push(q[0], q[1], q[2], k[0] / l, k[1] / l, k[2] / l, t[0], t[1], mat.layer, glow, bone); return v.length / STRIDE - 1; }
    const o = {
      put(x, y, z, turn, paint) { stack.push(m); m = M4.chain(m, M4.move(x, y, z), M4.ry(turn || 0)); paint(); m = stack.pop(); return o; },
      with(matrix, paint) { stack.push(m); m = M4.mul(m, matrix); paint(); m = stack.pop(); return o; },
      bone(n, paint) { const was = bone; bone = n; paint(); bone = was; return o; },
      quad(a, b, c, d, name, { glow = 0, uv = [[0, 0], [1, 0], [1, 1], [0, 1]] } = {}) {
        const mat = matOf(name), e = b.map((q, i) => q - a[i]), f = d.map((q, i) => q - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], i = [a, b, c, d].map((p, k) => vert(p, n, ...uv[k], mat, glow));
        idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
      },
      // fit: the picture covers each side once. Otherwise pictures run on in metres. shift moves the pattern, so twins differ.
      box(x0, y0, z0, x1, y1, z1, name, { glow = 0, fit = false, shift = 0, skip = '', turn = false } = {}) {
        const S = 1 / TILE, side = (key, a, b, c, d, u0, w0, u1, w1) => { if (skip.includes(key)) return; let uv = fit ? [[0, 1], [1, 1], [1, 0], [0, 0]] : [[u0 * S + shift, -w0 * S], [u1 * S + shift, -w0 * S], [u1 * S + shift, -w1 * S], [u0 * S + shift, -w1 * S]]; if (turn && !fit) uv = uv.map(([u, w]) => [w, u]); o.quad(a, b, c, d, name, { glow, uv }); };
        side('s', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], x0, y0, x1, y1); side('n', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], x1, y0, x0, y1);
        side('e', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], z1, y0, z0, y1); side('w', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], z0, y0, z1, y1);
        side('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], x0, z1, x1, z0); side('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], x0, z0, x1, z1);
      },
      // A shape turned on a lathe: rings of [radius, height], lowest first.
      lathe(rings, name, { seg = 12, glow = 0, wave = 0, waves = 5, squash = 1 } = {}) {
        const mat = matOf(name), big = Math.max(...rings.map(r => r[0])), wide = big * Math.PI / TILE, turn = k => { const f = k / seg; return seg % 2 ? f * Math.max(1, Math.round(wide * 4)) / 2 : (f < .5 ? f : 1 - f) * 2 * wide; }; let was = null;
        rings.forEach(([r, y], i) => {
          const [ra, ya] = rings[Math.max(0, i - 1)], [rb, yb] = rings[Math.min(rings.length - 1, i + 1)], dr = rb - ra, dy = yb - ya, row = [];
          for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.sin(a), s = Math.cos(a), w = r * (1 + wave * Math.sin(a * waves) * (1 - i / rings.length)); row.push(vert([c * w, y, s * w * squash], [c * dy, -dr, s * dy], turn(k), -y / TILE, mat, glow)); }
          if (was) for (let k = 0; k < seg; k++) idx.push(was[k], was[k + 1], row[k + 1], was[k], row[k + 1], row[k]);
          was = row;
        });
      },
      ball(x, y, z, r, name, { sx = 1, sy = 1, sz = 1, seg = 10, glow = 0 } = {}) { const n = Math.max(4, seg >> 1), rings = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; }); o.with(M4.mul(M4.move(x, y, z), M4.size(sx, sy, sz)), () => o.lathe(rings, name, { seg, glow })); },
      // A limb from a to b, thick at one end and thin at the other.
      limb(a, b, r0, r1, name, { seg = 7, glow = 0, cap = false } = {}) {
        const d = b.map((q, i) => q - a[i]), l = Math.hypot(...d) || 1e-6, y = d.map(q => q / l), ref = Math.abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x0 = [ref[1] * y[2] - ref[2] * y[1], ref[2] * y[0] - ref[0] * y[2], ref[0] * y[1] - ref[1] * y[0]], n = Math.hypot(...x0), x = x0.map(q => q / n), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
        o.with([...x, 0, ...y, 0, ...z, 0, ...a, 1], () => o.lathe(cap ? [[0, -r0 * .6], [r0 * .8, -r0 * .3], [r0, 0], [r1, l], [r1 * .8, l + r1 * .4], [0, l + r1 * .7]] : [[r0, 0], [r1, l]], name, { seg, glow }));
      },
      done: () => ({ v: new Float32Array(v), idx: new Uint32Array(idx) }),
    };
    return o;
  }

  /* ---------- what stands in the way ---------- */
  let solids = [];                                       // [x0, z0, x1, z1, height]
  const solid = (x0, z0, x1, z1, h = HIGH) => solids.push([x0, z0, x1, z1, h]);

  /* ---------- the house ---------- */
  function shell(o) {
    for (const r of Object.values(ROOMS)) { const [a, b, c, d] = r.box; o.quad([a, 0, b], [c, 0, b], [c, 0, d], [a, 0, d], r.floor, { uv: [[a, b], [c, b], [c, d], [a, d]].map(p => p.map(q => q / TILE)) }); o.quad([a, HIGH, b], [a, HIGH, d], [c, HIGH, d], [c, HIGH, b], 'plaster', { uv: [[a, b], [a, d], [c, d], [c, b]].map(p => p.map(q => q / TILE)) }); }
    for (const w of WALLS) {
      const alongX = w.run === 'x', cuts = (w.doors || []).slice().sort((a, b) => a - b), faces = [-1, 1];
      // one piece of wall, s to t along its run, y0 to y1, sticking out by p on one side
      const slab = (s, t, y0, y1, p, side, name, opt) => { const a = w.at + (side < 0 ? -THICK - p : 0), b = w.at + (side > 0 ? THICK + p : 0); if (alongX) o.box(s, y0, a, t, y1, b, name, opt); else o.box(a, y0, s, b, y1, t, name, opt); };
      const spans = []; let from = w.from; for (const c of cuts) { spans.push([from, c - DOOR]); from = c + DOOR; } spans.push([from, w.to]);
      for (const side of faces) {
        const inside = (s) => alongX ? [s, w.at + side * .3] : [w.at + side * .3, s], look = s => { const [x, z] = inside(s); return x < 0 || z < 0 || x > 18 || z > 14 ? null : ROOMS[roomAt(x, z)]; };
        const pieces = spans.flatMap(([s, t]) => { const at = [s, 5, 7, 8, 9.5, 11, t].filter(q => q >= s && q <= t).sort((a, b) => a - b); return at.slice(1).map((q, i) => [at[i], q]).filter(([a, b]) => b - a > .01); });
        for (const [s, t] of pieces) {
          const room = look((s + t) / 2); if (!room) continue;
          slab(s, t, .85, HIGH, 0, side, room.paper); slab(s, t, 0, .85, .025, side, 'panel'); slab(s, t, .84, .9, .05, side, 'dark', { turn: true }); slab(s, t, 0, .14, .045, side, 'dark', { turn: true }); slab(s, t, HIGH - .09, HIGH, .06, side, 'dark', { turn: true }); slab(s, t, HIGH - .14, HIGH - .09, .03, side, 'dark', { turn: true });
        }
        for (const c of cuts) {
          const room = look(c); if (!room) continue;
          slab(c - DOOR, c + DOOR, LINTEL, HIGH, 0, side, room.paper); slab(c - DOOR - .12, c + DOOR + .12, LINTEL - .02, LINTEL + .13, .06, side, 'dark', { turn: true }); slab(c - DOOR - .16, c + DOOR + .16, LINTEL + .13, LINTEL + .17, .09, side, 'dark', { turn: true });
          for (const e of [-1, 1]) slab(c + e * DOOR - (e < 0 ? .12 : -.0), c + e * DOOR + (e < 0 ? .0 : .12), 0, LINTEL, .05, side, 'dark');
        }
        for (const c of w.panes || []) {
          const room = look(c); if (!room) continue; const p = THICK * side, d = side * .02, [u0, u1] = [c - .55, c + .55], face = w.at + p + d;
          if (alongX) { const f = side < 0 ? [[u1, .95, face], [u0, .95, face], [u0, 2.2, face], [u1, 2.2, face]] : [[u0, .95, face], [u1, .95, face], [u1, 2.2, face], [u0, 2.2, face]]; o.quad(...f, 'window', { glow: .5, uv: [[0, 1], [1, 1], [1, 0], [0, 0]] }); }
          else { const f = side > 0 ? [[face, .95, u1], [face, .95, u0], [face, 2.2, u0], [face, 2.2, u1]] : [[face, .95, u0], [face, .95, u1], [face, 2.2, u1], [face, 2.2, u0]]; o.quad(...f, 'window', { glow: .5, uv: [[0, 1], [1, 1], [1, 0], [0, 0]] }); }
          slab(c - .68, c + .68, .88, .95, .16, side, 'dark', { turn: true }); slab(c - .66, c + .66, 2.2, 2.3, .07, side, 'dark', { turn: true });
          for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const at = c + e * (.52 + i * .065); slab(at - .04, at + .04, .3 + (i & 1) * .03, 2.36, .05 + (i & 1) * .035, side, 'cloth', { shift: i * .13 }); }
          slab(c - .9, c + .9, 2.36, 2.4, .11, side, 'gold', { turn: true });
        }
      }
      for (const [s, t] of spans) alongX ? solid(s, w.at - THICK, t, w.at + THICK) : solid(w.at - THICK, s, w.at + THICK, t);
    }
  }
  const chair = (o, x, z, turn, cloth) => { o.put(x, 0, z, turn, () => { for (const [a, b] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) o.limb([a * 1.08, 0, b * 1.08], [a, .45, b], .017, .024, 'dark'); o.box(-.22, .44, -.22, .22, .48, .22, 'dark'); if (cloth) o.box(-.2, .48, -.2, .2, .52, .2, 'cloth'); for (const e of [-.19, 0, .19]) o.limb([e, .46, -.2], [e * 1.05, 1.02, -.27], .02, .016, 'dark'); o.box(-.24, .9, -.29, .24, 1.03, -.255, 'dark'); o.box(-.22, .68, -.255, .22, .73, -.23, 'dark'); }); solid(x - .2, z - .2, x + .2, z + .2, .5); };
  const candle = (o, x, y, z, h = .16) => { o.put(x, y, z, 0, () => { o.lathe([[.055, 0], [.055, .012], [.02, .025], [.02, .05], [.034, .055], [.034, .062]], 'gold', { seg: 10 }); o.lathe([[.016, .06], [.017, .06 + h], [.004, .064 + h]], 'linen', { seg: 8 }); o.lathe([[0, .066 + h], [.011, .08 + h], [.008, .1 + h], [0, .125 + h]], '#ffd27a', { seg: 6, glow: 3 }); }); };
  const gift = (o, x, z, w, h, d, name, turn, y = 0) => o.put(x, y, z, turn, () => { o.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, name, { fit: true }); for (const a of [0, 1.05, 2.1, 3.14, 4.2, 5.2]) o.limb([0, h, 0], [Math.sin(a) * .07, h + .05, Math.cos(a) * .07], .006, .024, name === 'wrapB' ? 'cloth' : 'gold', { seg: 5, cap: true }); });
  const wreath = (o, x, y, z, turn, r = .24) => o.put(x, y, z, turn, () => { for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = a + 1.1; o.quad([c * r - .1, s * r - .1, .03], [c * r + .1, s * r - .1, .06], [c * r + .1, s * r + .1, .05], [c * r - .1, s * r + .1, .02], 'needles', { uv: [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, w]) => [(u - .5) * Math.cos(t) - (w - .5) * Math.sin(t) + .5, (u - .5) * Math.sin(t) + (w - .5) * Math.cos(t) + .5]) }); if (i % 3 === 0) o.ball(c * r, s * r, .08, .019, '#c8323c', { seg: 7 }); } o.box(-.07, -r - .06, .06, .07, -r + .05, .1, 'cloth'); for (const e of [-1, 1]) o.limb([e * .02, -r, .08], [e * .1, -r - .2, .07], .015, .035, 'cloth', { seg: 5 }); });
  const picture = (o, x, y, z, turn, face, w = .5, h = .62) => o.put(x, y, z, turn, () => { o.quad([-w / 2, -h / 2, .035], [w / 2, -h / 2, .035], [w / 2, h / 2, .035], [-w / 2, h / 2, .035], face, { uv: [[0, 1], [1, 1], [1, 0], [0, 0]] }); o.box(-w / 2 - .02, -h / 2 - .02, 0, w / 2 + .02, h / 2 + .02, .03, 'gold'); });
  function lampShade(o, x, y, z, colour, stand) { o.put(x, y, z, 0, () => { o.lathe([[.09, 0], [.09, .02], [.025, .05], [.045, .12], [.02, .2], [.015, stand]], 'gold'); o.lathe([[.17, stand - .06], [.1, stand + .14]], colour, { glow: 1.5, seg: 16 }); }); }

  function living(o) {
    // the fireplace: a brick chimney with a mantel, and room inside for somebody large
    o.box(0, 0, 2.5, .62, HIGH, 3.02, 'brick'); o.box(0, 0, 4.18, .62, HIGH, 4.7, 'brick'); o.box(0, 1.12, 3.02, .62, HIGH, 4.18, 'brick'); o.box(0, 0, 3.02, .1, 1.12, 4.18, 'brick'); o.box(.1, 0, 3.02, 1, .05, 4.18, 'brick'); o.box(.55, 1.24, 2.4, .86, 1.32, 4.8, 'dark', { turn: true }); o.box(.6, 1.16, 2.5, .78, 1.24, 4.7, 'dark', { turn: true });
    for (let i = 0; i < 3; i++) o.limb([.2 + i * .14, .12, 3.25], [.24 + i * .1, .14, 3.95], .055, .05, 'dark', { cap: true }); o.limb([.3, .24, 3.35], [.34, .22, 3.9], .05, .045, 'dark', { cap: true }); for (let i = 0; i < 9; i++) o.ball(.2 + (i * 37 % 10) / 25, .09, 3.25 + i * .08, .035, '#ff6a20', { seg: 6, glow: 2.2 }); for (let i = 0; i < 7; i++) o.limb([.55, .05, 3.15 + i * .15], [.55, .34, 3.15 + i * .15], .008, .008, 'iron', { seg: 5 }); o.limb([.55, .33, 3.1], [.55, .33, 4.1], .012, .012, 'iron');
    for (let i = 0; i < 4; i++) { const z = 2.72 + i * .6; o.put(.88, .74, z, Math.PI / 2, () => { o.limb([0, .42, 0], [0, .16, 0], .062, .07, i % 2 ? 'cloth' : 'wrapB'); o.limb([0, .14, 0], [.13, .08, 0], .068, .05, i % 2 ? 'cloth' : 'wrapB', { cap: true }); o.lathe([[.075, .4], [.082, .43], [.082, .48], [.07, .5]], 'fur'); }); }
    candle(o, .7, 1.32, 2.62); candle(o, .7, 1.32, 2.8, .1); candle(o, .7, 1.32, 4.6, .13); picture(o, .63, 1.98, 3.6, Math.PI / 2, 'face0', .7, .84); o.put(.7, 1.32, 3.6, Math.PI / 2, () => { o.box(-.11, 0, -.05, .11, .26, .05, 'dark'); o.quad([-.085, .06, .055], [.085, .06, .055], [.085, .23, .055], [-.085, .23, .055], 'clock', { uv: [[0, 1], [1, 1], [1, 0], [0, 0]] }); });
    solid(0, 2.5, .72, 4.7);
    o.quad([1.35, .012, 2.3], [3.95, .012, 2.3], [3.95, .012, 5], [1.35, .012, 5], 'rug');
    // sofa, armchair, a low table with a mug and biscuits for him
    o.box(4.15, .12, 2.55, 5.05, .42, 4.65, 'cloth'); o.box(4.85, .3, 2.55, 5.12, .95, 4.65, 'cloth', { shift: .3 }); for (const z of [2.42, 4.56]) { o.box(4.12, .1, z, 5.1, .62, z + .22, 'cloth', { shift: z }); o.limb([4.12, .64, z + .11], [5.1, .64, z + .11], .12, .12, 'cloth', { cap: true }); } for (const z of [2.68, 3.62]) o.box(4.14, .42, z, 4.84, .54, z + .9, 'quilt', { shift: z }); for (const [x, z] of [[4.2, 2.5], [5.02, 2.5], [4.2, 4.7], [5.02, 4.7]]) o.limb([x, 0, z], [x, .13, z], .02, .032, 'dark'); solid(4.12, 2.42, 5.14, 4.8, .95);
    o.put(2.5, 0, 3.6, 0, () => { o.box(-.34, .36, -.5, .34, .41, .5, 'dark'); for (const [a, b] of [[-.28, -.44], [.28, -.44], [-.28, .44], [.28, .44]]) o.limb([a, 0, b], [a, .36, b], .02, .03, 'dark'); o.lathe([[.0, .41], [.13, .415], [.15, .43]], 'linen'); for (let i = 0; i < 5; i++) o.ball(Math.sin(i * 1.3) * .07, .435, Math.cos(i * 1.3) * .07, .032, '#a8683a', { sy: .35, seg: 7 }); o.put(.12, .41, .3, 0, () => o.lathe([[.035, 0], [.042, .02], [.04, .1], [.034, .1], [.034, .07], [0, .07]], '#c8d4dc')); }); solid(2.18, 3.12, 2.82, 4.08, .4);
    // the tree: a trunk and a spiral of drooping branches, each one a real cut-out branch
    o.put(6.35, 0, 1.6, 0, () => {
      o.lathe([[.17, 0], [.2, .06], [.22, .3], [.2, .32], [.0, .32]], 'cloth'); o.limb([0, .2, 0], [0, 2.3, 0], .06, .012, 'dark');
      for (let i = 0; i < 150; i++) { const t = i / 150, y = .5 + t * 1.86, a = i * 2.39996, r = (1 - t) ** .85 * .98 + .08, w = .13 + (1 - t) * .16, c = Math.cos(a), s = Math.sin(a), droop = .16 + (1 - t) * .14, tip = [c * r, y - droop, s * r]; for (const roll of [0, 1]) { const px = roll ? 0 : -s * w, pz = roll ? 0 : c * w, py = roll ? w * .75 : 0; o.quad([px, y + py, pz], [-px, y - py, -pz], [tip[0] - px, tip[1] - py, tip[2] - pz], [tip[0] + px, tip[1] + py, tip[2] + pz], 'needles', { uv: [[0, 1], [1, 1], [1, 0], [0, 0]] }); } if (i % 3 === 0 && t < .93) { const b = ['#d2333f', '#e8b04a', '#3f6fc0', '#dfe6ee'][i / 3 % 4]; o.ball(c * r * .93, y - droop - .06, s * r * .93, .042 - t * .012, b, { seg: 9 }); o.limb([c * r * .93, y - droop - .02, s * r * .93], [c * r * .93, y - droop + .02, s * r * .93], .008, .004, 'gold', { seg: 5 }); } if (i % 2) o.ball(c * r * .8, y - droop * .7 + .02, s * r * .8, .014, ['#ffcf6a', '#ff5a4a', '#5ac8ff', '#7dff8a'][(i >> 1) % 4], { seg: 6, glow: 2.6 }); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; o.limb([0, 2.44, 0], [Math.sin(a) * .15, 2.44 + Math.cos(a) * .15, 0], .045, .002, '#ffe08a', { seg: 5, glow: 1.7 }); }
    }); solid(5.95, 1.2, 6.75, 2, 2);
    for (const [x, z, w, h, d, m, t] of [[5.45, 1.75, .4, .3, .34, 'wrapA', .3], [5.75, 2.35, .3, .42, .3, 'wrapB', -.2], [6.45, 2.5, .5, .2, .36, 'wrapC', .1], [7.05, 2.25, .34, .34, .34, 'wrapA', .7], [7.2, 1.5, .3, .56, .3, 'wrapC', .2], [5.52, 1.2, .28, .24, .28, 'wrapB', .9]]) gift(o, x, z, w, h, d, m, t); gift(o, 6.4, 2.5, .26, .18, .22, 'wrapB', .5, .2);
    o.put(1.5, 0, 6.2, 2.4, () => { o.box(-.38, .14, -.36, .38, .42, .34, 'quilt'); o.box(-.42, .2, -.46, .42, 1.12, -.28, 'quilt', { shift: .4 }); for (const e of [-1, 1]) o.box(e * .38 - .07, .14, -.4, e * .38 + .07, .62, .36, 'quilt', { shift: .2 }); }); solid(1.05, 5.75, 1.95, 6.65, 1.1);
    picture(o, 7.9, 1.6, 6.1, -Math.PI / 2, 'face1'); picture(o, 5.9, 1.65, 6.9, Math.PI, 'face2'); swag(o, .7, 1.3, 2.4, .7, 1.3, 4.8);
  }
  function swag(o, x0, y0, z0, x1, y1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .13); for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t - Math.sin((t * 3 % 1) * Math.PI) * .13, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, lx = (z1 - z0) / n / .13 * .1, lz = (x1 - x0) / n / .13 * .1; o.quad([x - lz, y - .1, z - lx], [x + lz, y - .1, z + lx], [x + lz + .05, y + .08, z + lx + .02], [x - lz + .05, y + .08, z - lx + .02], 'needles'); if (i % 4 === 1) o.ball(x + .06, y - .02, z + .02, .02, ['#ffcf6a', '#ff5a4a', '#5ac8ff'][i % 3], { seg: 6, glow: 2.2 }); } }
  function kitchen(o) {
    o.box(2.9, .7, 9.85, 5.1, .75, 11.15, 'pale'); for (const [x, z] of [[3, 9.95], [5, 9.95], [3, 11.05], [5, 11.05]]) o.limb([x, 0, z], [x, .7, z], .03, .05, 'pale'); o.quad([3.55, .752, 9.84], [4.45, .752, 9.84], [4.45, .752, 11.16], [3.55, .752, 11.16], 'linen'); solid(2.9, 9.85, 5.1, 11.15, .75);
    for (const [x, z, t] of [[3.4, 9.5, 0], [4.6, 9.5, .2], [3.4, 11.5, Math.PI], [4.75, 11.65, Math.PI + .4]]) chair(o, x, z, t, true); for (const [x, z] of [[3.4, 10.15], [4.6, 10.15], [3.4, 10.85], [4.6, 10.85]]) { o.put(x, .752, z, 0, () => { o.lathe([[0, .004], [.08, .006], [.12, .02]], '#c8d4dc', { seg: 16 }); }); o.box(x + .15, .753, z - .08, x + .165, .757, z + .08, 'iron'); }
    o.put(4, .752, 10.5, 0, () => { o.lathe([[.17, 0], [.2, .012]], 'gold', { seg: 16 }); o.ball(0, .09, 0, .11, '#9a5a30', { sy: .75, sx: 1.25 }); for (const e of [-1, 1]) o.limb([.06, .08, e * .08], [.17, .12, e * .1], .04, .018, '#9a5a30', { cap: true }); }); candle(o, 3.72, .752, 10.42, .2); candle(o, 4.32, .752, 10.6, .15);
    // the hanging lamp
    o.limb([4, 2.7, 10.5], [4, 2.25, 10.5], .008, .008, 'iron'); o.put(4, 2.02, 10.5, 0, () => { o.lathe([[.24, 0], [.2, .08], [.06, .2], [.02, .24]], 'iron', { seg: 16 }); o.ball(0, .02, 0, .055, '#ffd27a', { glow: 2.6 }); });
    // counter, sink, stove, shelves of plates and jars
    o.box(.1, 0, 7.4, .72, .86, 7.75, 'pale'); o.box(.1, 0, 9.1, .72, .86, 12.4, 'pale'); o.box(.08, .86, 9.05, .78, .92, 12.45, 'dark'); for (let i = 0; i < 6; i++) { const z = 9.15 + i * .54; o.box(.72, .1, z, .745, .8, z + .48, 'panel', { fit: false, shift: i * .13 }); o.ball(.76, .62, z + .42, .02, 'gold', { seg: 6 }); } solid(.08, 9.05, .8, 12.45, .92);
    o.put(.42, 0, 13.1, 0, () => { o.box(-.32, .08, -.42, .36, .88, .42, 'iron'); o.box(-.34, .88, -.44, .4, .93, .44, 'iron'); o.box(.36, .2, -.3, .385, .6, .3, 'leather'); for (let i = 0; i < 4; i++) o.box(.385, .3, -.22 + i * .13, .392, .5, -.17 + i * .13, '#ff7a2a', { glow: 1.5 }); o.limb([-.1, .9, 0], [-.1, 2.7, 0], .08, .08, 'iron', { seg: 10 }); o.put(.12, .93, .15, 0, () => { o.lathe([[.12, 0], [.14, .03], [.14, .16], [.1, .19], [.02, .2], [.02, .23]], 'iron', { seg: 14 }); }); }); solid(.08, 12.65, .86, 13.56, .95);
    for (const y of [1.35, 1.75]) { o.box(.1, y, 9.6, .34, y + .03, 12, 'dark', { turn: true }); for (let i = 0; i < 9; i++) { const z = 9.75 + i * .26; if ((i + (y > 1.5 ? 1 : 0)) % 3) o.put(.22, y + .03, z, 0, () => o.lathe([[.05, 0], [.055, .02], [.055, .13], [.04, .15], [.045, .16], [.045, .19], [0, .19]], ['#7a2a2c', '#b98a4a', '#3f6a58', '#c8d4dc'][i % 4])); else o.with(M4.chain(M4.move(.2, y + .14, z), M4.rz(-1.4)), () => o.lathe([[0, 0], [.07, .005], [.11, .025]], '#c8d4dc', { seg: 14 })); } }
    o.box(6.9, 0, 12.9, 7.8, 1.95, 13.85, 'dark'); o.box(6.86, 1.95, 12.86, 7.84, 2.02, 13.88, 'dark'); for (const x of [6.95, 7.37]) o.box(x, .12, 12.87, x + .39, 1.85, 12.9, 'panel'); solid(6.88, 12.86, 7.84, 13.9, 2); picture(o, 6.4, 1.6, 7.1, 0, 'face1'); wreath(o, 7.9, 1.7, 12, -Math.PI / 2);
    for (let i = 0; i < 6; i++) o.limb([5.2 + i * .14, 2.7, 13.8], [5.2 + i * .14, 2.35, 13.75], .03, .012, i % 2 ? '#c9a25a' : '#7a4a5a', { cap: true });
  }
  function hall(o) {
    o.quad([8.75, .012, .8], [10.25, .012, .8], [10.25, .012, 13.3], [8.75, .012, 13.3], 'rug', { uv: [[0, 0], [1, 0], [1, 4], [0, 4]] });
    // the front door, bolted, with a wreath
    o.box(8.98, 0, 13.82, 10.02, 2.1, 13.9, 'panel'); o.box(8.86, 0, 13.8, 8.98, 2.22, 13.92, 'dark'); o.box(10.02, 0, 13.8, 10.14, 2.22, 13.92, 'dark'); o.box(8.86, 2.1, 13.8, 10.14, 2.22, 13.92, 'dark', { turn: true }); o.box(9.05, 1.05, 13.76, 9.5, 1.12, 13.82, 'iron'); o.ball(9.9, 1, 13.79, .035, 'gold'); wreath(o, 9.5, 1.6, 13.81, Math.PI, .22);
    // the long clock
    o.put(8.34, 0, 7.3, Math.PI / 2, () => { o.box(-.27, 0, -.2, .27, .42, .18, 'dark'); o.box(-.2, .42, -.17, .2, 1.52, .14, 'dark'); o.box(-.14, .5, .14, .14, 1.44, .145, 'leather'); o.box(-.26, 1.52, -.2, .26, 2.05, .18, 'dark'); o.box(-.3, 2.05, -.22, .3, 2.1, .2, 'dark'); o.lathe([[.03, 2.1], [.05, 2.15], [.01, 2.25]], 'gold'); o.quad([-.2, 1.58, .185], [.2, 1.58, .185], [.2, 1.98, .185], [-.2, 1.98, .185], 'clock', { uv: [[0, 1], [1, 1], [1, 0], [0, 0]] }); }); solid(8.09, 7.03, 8.56, 7.57, 2.1);
    o.limb([9.5, 2.7, 8.4], [9.5, 2.45, 8.4], .01, .01, 'iron'); o.put(9.5, 2.22, 8.4, 0, () => { o.lathe([[.03, 0], [.1, .04], [.11, .16], [.05, .24]], '#ffbe6a', { glow: 1.8 }); for (const a of [0, 1.57, 3.14, 4.71]) o.limb([Math.sin(a) * .11, .02, Math.cos(a) * .11], [Math.sin(a) * .1, .24, Math.cos(a) * .1], .008, .008, 'iron', { seg: 5 }); });
    o.put(10.55, 0, 13.3, 0, () => { o.lathe([[.18, 0], [.16, .03], [.03, .06], [.025, 1.75], [.04, 1.8]], 'dark'); for (const a of [.4, 2, 3.6, 5.2]) o.limb([0, 1.65, 0], [Math.sin(a) * .2, 1.78, Math.cos(a) * .2], .015, .012, 'dark', { cap: true }); o.limb([-.12, 1.7, .08], [-.17, .7, .12], .09, .19, 'leather', { cap: true }); o.limb([.14, 1.7, -.06], [.2, .95, -.08], .08, .15, 'wrapC', { cap: true }); }); solid(10.35, 13.1, 10.8, 13.55, 1.7);
    o.box(10.55, .68, 4.2, 10.88, .73, 5.5, 'dark'); for (const z of [4.28, 5.42]) for (const x of [10.6, 10.83]) o.limb([x, 0, z], [x, .68, z], .015, .025, 'dark'); solid(10.53, 4.18, 10.9, 5.52, .73); candle(o, 10.72, .73, 4.5, .18); candle(o, 10.72, .73, 5.25, .1); o.put(10.74, .73, 4.88, 0, () => { o.lathe([[.05, 0], [.075, .06], [.04, .16], [.055, .2]], '#3f6fc0', { seg: 12 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; o.limb([0, .18, 0], [Math.sin(a) * .12, .42 + (i & 1) * .08, Math.cos(a) * .12], .005, .004, 'dark', { seg: 4 }); o.ball(Math.sin(a) * .12, .42 + (i & 1) * .08, Math.cos(a) * .12, .016, '#c8323c', { seg: 6 }); } });
    const row = ['face0', 'face1', 'face2']; [[8.1, 2.1, 1], [8.1, 8.9, 1], [8.1, 12.4, 1], [10.9, 5.9, -1], [10.9, 9.4, -1], [10.9, .95, -1]].forEach(([x, z, s], i) => picture(o, x, 1.62, z, s * Math.PI / 2, row[i % 3], .46, .58));
  }
  function study(o) {
    const shelf = (x0, z0, x1, z1, skip) => { o.box(x0, 0, z0, x1, 2.4, z1, 'dark', { skip }); solid(x0, z0, x1, z1, 2.4); };
    shelf(17.55, .2, 17.92, 1.7, ''); shelf(17.55, 3.3, 17.92, 4.8, ''); shelf(13.6, .1, 17.4, .4, '');
    const spines = (a, b, y) => o.quad(a, b, [b[0], y + 1.05, b[2]], [a[0], y + 1.05, a[2]], 'books', { uv: [[0, 1], [1, 1], [1, 0], [0, 0]] });
    for (const y of [.12, 1.24]) { for (const [z0, z1] of [[.26, .95], [.97, 1.65], [3.36, 4.05], [4.07, 4.74]]) spines([17.545, y, z0], [17.545, y, z1], y); for (let i = 0; i < 5; i++) spines([13.68 + i * .74, y, .405], [13.68 + i * .74 + .72, y, .405], y); }
    o.box(13.6, .72, 1.9, 15.4, .78, 2.8, 'dark', { turn: true }); for (const x of [13.65, 14.95]) { o.box(x, 0, 1.95, x + .4, .72, 2.75, 'dark'); for (const y of [.1, .3, .5]) { o.box(x + .04, y, 2.75, x + .36, y + .17, 2.77, 'panel'); o.ball(x + .2, y + .09, 2.785, .014, 'gold', { seg: 6 }); } } solid(13.6, 1.9, 15.4, 2.8, .78); lampShade(o, 14.45, .78, 2.25, '#4aa06a', .36);
    for (const [x, z, t] of [[13.95, 2.3, .2], [14.1, 2.45, -.3], [14.95, 2.2, .5]]) o.put(x, .782, z, t, () => o.quad([-.12, .002, -.16], [.12, .002, -.16], [.12, .002, .16], [-.12, .002, .16], 'linen')); for (let i = 0; i < 5; i++) o.put(15.15, .78 + i * .045, 2.5, i * .5, () => o.box(-.1, 0, -.13, .1, .042, .13, ['#7a2a2c', '#2c4a3d', '#a08a5a'][i % 3]));
    chair(o, 14.5, 1.45, 0, true); o.quad([12, .012, 1.2], [16.9, .012, 1.2], [16.9, .012, 4.2], [12, .012, 4.2], 'rug');
    o.put(11.75, 0, 4.3, .8, () => { for (const a of [0, 2.1, 4.2]) o.limb([Math.sin(a) * .24, 0, Math.cos(a) * .24], [0, .5, 0], .02, .03, 'dark'); o.lathe([[.33, .74], [.35, .76], [.33, .79]], 'dark', { seg: 18 }); o.ball(0, .82, 0, .28, '#3f6a88', { seg: 18 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, b = Math.sin(i * 1.7) * .9; o.ball(Math.sin(a) * Math.cos(b) * .225, .82 + Math.sin(b) * .225, Math.cos(a) * Math.cos(b) * .225, .075, '#8a9a5a', { seg: 7 }); } }); solid(11.45, 4, 12.05, 4.6, 1);
    o.put(12, 0, .75, .7, () => { o.box(-.36, .14, -.34, .36, .42, .32, 'leather'); o.box(-.38, .2, -.44, .38, 1.15, -.28, 'leather'); for (const e of [-1, 1]) o.box(e * .36 - .06, .14, -.4, e * .36 + .06, .62, .34, 'leather'); }); solid(11.6, .35, 12.45, 1.2, 1.1); picture(o, 13.4, 1.7, 4.9, Math.PI, 'face0', .8, .95); picture(o, 11.1, 1.65, 3.9, Math.PI / 2, 'face2');
  }
  function nursery(o) {
    o.put(14.2, 0, 7.2, 0, () => { o.quad([-1.4, .012, -1.1], [1.4, .012, -1.1], [1.4, .012, 1.1], [-1.4, .012, 1.1], 'quilt', { uv: [[0, 0], [2, 0], [2, 1.6], [0, 1.6]] }); });
    // toy shelf along the north wall
    o.box(11.4, 0, 5.12, 15, .06, 5.5, 'pale'); for (const y of [.5, .95, 1.4]) o.box(11.4, y, 5.12, 15, y + .035, 5.48, 'pale', { turn: true }); for (const x of [11.4, 13.18, 14.96]) o.box(x, 0, 5.12, x + .04, 1.44, 5.5, 'pale'); solid(11.4, 5.1, 15, 5.5, 1.44);
    const PAINT = ['#c8323c', '#e8b04a', '#3f6fc0', '#4a9a62', '#e8dcc4', '#a45aa0']; for (let i = 0; i < 27; i++) { const y = [.06, .535, .985][i % 3], x = 11.62 + Math.floor(i / 3) * .37 + (i % 3) * .04, c = PAINT[i * 5 % 6], d = PAINT[(i * 5 + 2) % 6]; o.put(x, y, 5.32, (i * 7 % 5) * .3 - .6, () => { const k = i * 3 % 4; if (k === 0) { o.box(-.07, 0, -.07, .07, .14, .07, c); o.box(-.05, .14, -.05, .06, .25, .05, d); } else if (k === 1) { o.ball(0, .09, 0, .09, c); o.ball(0, .22, 0, .06, c); for (const e of [-1, 1]) { o.ball(e * .045, .275, 0, .022, c); o.ball(e * .022, .235, .052, .009, '#120a10', { seg: 5 }); } o.ball(0, .205, .055, .02, d, { seg: 6 }); } else if (k === 2) { o.lathe([[.0, 0], [.08, .05], [.1, .1], [.03, .16], [.012, .24]], c); o.lathe([[.101, .085], [.101, .11]], d); } else { o.box(-.11, .05, -.05, .11, .11, .05, c); o.box(-.1, .11, -.045, -.01, .2, .045, d); o.lathe([[.02, .1], [.03, .19]], 'iron'); for (const e of [-.07, .07]) for (const f of [-.055, .055]) o.ball(e, .04, f, .035, '#2a2230', { sz: .4, seg: 8 }); } }); }
    // rocking horse
    o.put(16.4, 0, 6.6, -2.2, () => { for (const e of [-.14, .14]) { let was = null; for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * 1.5, p = [e, .68 - Math.cos(a) * .66, Math.sin(a) * .72]; if (was) o.limb(was, p, .022, .022, 'cloth', { seg: 6 }); was = p; } for (const z of [-.24, .24]) o.limb([e, .06, z * 1.3], [e * .7, .55, z], .025, .045, 'linen'); } o.limb([0, .62, -.28], [0, .64, .26], .15, .14, 'linen', { cap: true, seg: 10 }); o.limb([0, .68, .22], [0, 1, .42], .1, .065, 'linen', { cap: true }); o.limb([0, 1.02, .4], [0, .92, .62], .075, .05, 'linen', { cap: true }); for (const e of [-1, 1]) { o.ball(e * .062, 1.02, .49, .014, '#0a0608', { seg: 6 }); o.limb([e * .04, 1.07, .38], [e * .05, 1.17, .36], .022, .004, 'linen'); } for (let i = 0; i < 9; i++) o.limb([0, 1.08 - i * .045, .34 - i * .022], [.07, 1.02 - i * .05, .26 - i * .02], .024, .004, 'leather', { seg: 5 }); o.box(-.16, .7, -.12, .16, .8, .14, 'cloth'); o.limb([0, .64, -.3], [0, .3, -.46], .05, .012, 'leather'); }); solid(16, 6.2, 16.8, 7, 1);
    o.box(16.85, 0, 8.45, 17.35, .82, 8.95, 'pale'); solid(16.85, 8.45, 17.35, 8.95, .82); lampShade(o, 17.1, .82, 8.7, '#e88aa8', .36);
    // a train going nowhere, blocks, a ball
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; o.put(14.2 + Math.cos(a) * .8, .013, 7.2 + Math.sin(a) * .8, -a, () => o.box(-.1, 0, -.02, .1, .012, .02, 'dark')); } for (const r of [.75, .85]) { let was = null; for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI * 2, p = [14.2 + Math.cos(a) * r, .03, 7.2 + Math.sin(a) * r]; if (was) o.limb(was, p, .007, .007, 'iron', { seg: 4 }); was = p; } } for (let i = 0; i < 4; i++) { const a = 1.2 + i * .33; o.put(14.2 + Math.cos(a) * .8, .03, 7.2 + Math.sin(a) * .8, -a, () => { o.box(-.06, .03, -.11, .06, .13, .11, PAINT[i]); if (!i) { o.box(-.055, .13, -.1, .055, .22, 0, 'iron'); o.lathe([[.02, .13], [.032, .23]], 'gold'); } for (const e of [-1, 1]) for (const f of [-.07, .07]) o.ball(e * .06, .03, f, .028, 'iron', { sx: .4, seg: 8 }); }); }
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .15 + i * .045; o.put(12.4 + Math.cos(a) * r, i === 4 || i === 1 ? .13 : 0, 8.6 + Math.sin(a) * r * .7, a, () => o.box(-.065, 0, -.065, .065, .13, .065, PAINT[i % 6])); } o.ball(15.6, .16, 8.9, .16, '#c8323c', { seg: 14 }); o.lathe([[0, 0]], 'linen'); wreath(o, 17.9, 1.6, 5.6, -Math.PI / 2); picture(o, 14.8, 1.6, 9.4, Math.PI, 'face1'); swag(o, 11.2, 2.25, 5.16, 15.2, 2.25, 5.16);
  }
  function bedroom(o) {
    o.put(16.7, 0, 12.6, 0, () => { o.box(-.62, .18, -.95, .62, .42, 1.15, 'dark'); o.box(-.58, .42, -.92, .58, .6, 1.1, 'linen'); o.box(-.64, .4, -.96, .64, .66, .5, 'quilt'); o.box(-.6, .62, -.94, .3, .7, .1, 'quilt', { shift: .3 }); o.ball(0, .66, .84, .2, 'linen', { sx: 2.1, sy: .5 }); o.box(-.68, 0, 1.12, .68, 1.2, 1.2, 'dark'); o.box(-.68, 0, -1.04, .68, .74, -.96, 'dark'); for (const x of [-.66, .66]) for (const z of [-1, 1.16]) { o.limb([x, 0, z], [x, z > 0 ? 1.3 : .84, z], .04, .035, 'dark'); o.ball(x, z > 0 ? 1.34 : .88, z, .05, 'gold', { seg: 8 }); } }); solid(16.05, 11.6, 17.36, 13.8, .7);
    o.box(15.1, 0, 13.2, 15.6, .58, 13.7, 'dark'); o.box(15.14, .2, 13.18, 15.56, .5, 13.2, 'panel'); solid(15.1, 13.2, 15.6, 13.7, .58); lampShade(o, 15.35, .58, 13.45, '#ffc27a', .38);
    o.box(11.15, 0, 12.95, 12.35, 2.05, 13.85, 'dark'); for (const x of [11.2, 11.77]) o.box(x, .12, 12.92, x + .53, 1.95, 12.95, 'panel'); o.box(11.1, 2.05, 12.88, 12.4, 2.12, 13.88, 'dark'); for (const x of [11.7, 11.82]) o.ball(x, 1, 12.9, .02, 'gold', { seg: 6 }); solid(11.1, 12.9, 12.4, 13.88, 2.1);
    o.quad([13.4, .012, 10.4], [15.9, .012, 10.4], [15.9, .012, 12.7], [13.4, .012, 12.7], 'rug'); o.put(17.2, 0, 10, Math.PI, () => { o.box(-.5, 0, -.24, .5, .4, .24, 'pale'); o.box(-.53, .4, -.27, .53, .48, .27, 'dark'); for (const x of [-.35, .35]) o.box(x - .04, 0, .24, x + .04, .46, .25, 'iron'); }); solid(16.66, 9.7, 17.75, 10.28, .48); chair(o, 13.6, 13.4, Math.PI - .5, false); picture(o, 14.4, 1.6, 9.6, 0, 'face2'); picture(o, 11.1, 1.6, 10.6, Math.PI / 2, 'face0');
    // your slippers, side by side
    for (const e of [0, .14]) o.put(15.75, 0, 12.2 + e, -Math.PI / 2, () => { o.ball(0, .03, 0, .05, 'cloth', { sz: 2, sy: .5 }); o.ball(0, .05, .06, .045, 'fur', { sy: .7, seg: 7 }); });
  }
  function house() { solids = []; const o = maker(); shell(o); living(o); kitchen(o); hall(o); study(o); nursery(o); bedroom(o); return o.done(); }

  /* ---------- him ---------- */
  // Bones: 0 hips, 1 chest, 2 head, 3 jaw, 4-6 one arm, 7-9 the other, 10-11 and 12-13 legs, 14 sack, 15-16 the tail of the hat. Matrices come from pose().
  function beast() {
    const o = maker(), R = (n, k = 0) => noise(n * 7.3, k * 3.1 + 5);
    o.bone(0, () => { o.lathe([[.36, -.62], [.33, -.45], [.25, -.1], [.21, .12]], 'cloth', { seg: 18, wave: .16, waves: 7, squash: .8 }); o.lathe([[.4, -.66], [.41, -.6], [.36, -.53]], 'fur', { seg: 18, wave: .16, waves: 7, squash: .8 }); o.lathe([[.225, .04], [.23, .12]], 'leather', { seg: 14, squash: .8 }); o.box(-.055, .03, .17, .055, .135, .195, 'gold'); for (let i = 0; i < 12; i++) { const a = i * .52; o.limb([Math.sin(a) * .36, -.6, Math.cos(a) * .29], [Math.sin(a) * (.36 + R(i) * .06), -.78 - R(i, 1) * .14, Math.cos(a) * .29], .035, .003, i % 3 ? 'cloth' : 'fur', { seg: 4 }); } });
    o.bone(1, () => { o.lathe([[.2, -.05], [.24, .15], [.29, .4], [.27, .58], [.12, .7], [.07, .76]], 'cloth', { seg: 16, squash: .78 }); o.lathe([[.17, .56], [.2, .6], [.17, .7], [.1, .73]], 'fur', { seg: 14, squash: .9 }); o.box(-.045, .02, .17, .045, .56, .235, 'fur'); for (let i = 0; i < 3; i++) o.ball(0, .12 + i * .16, .245, .022, 'gold', { seg: 7 }); for (let i = 0; i < 6; i++) o.ball(0, .1 + i * .1, -.2 - Math.sin(i / 5 * Math.PI) * .05, .035, 'cloth', { seg: 6 }); for (const e of [-1, 1]) o.ball(e * .27, .56, 0, .11, 'cloth', { sy: .85 }); });
    o.bone(2, () => {                                    // the head: a long skull, a beard like roots, and antlers that have come through the hat
      o.lathe([[.0, -.13], [.075, -.12], [.105, -.03], [.12, .07], [.13, .15], [.11, .23], [0, .27]], 'skin', { seg: 14, squash: 1.12 }); o.limb([0, -.2, -.05], [0, -.05, -.02], .06, .07, 'skin');
      for (const e of [-1, 1]) { o.ball(e * .052, .075, .108, .036, '#050204', { sz: .7 }); o.ball(e * .052, .072, .126, .011, '#ffb84a', { seg: 7, glow: 7 }); o.limb([e * .1, .125, .1], [e * .012, .098, .14], .014, .02, 'fur', { cap: true, seg: 6 }); o.limb([e * .115, .0, .07], [e * .06, -.015, .125], .02, .012, 'skin', { cap: true }); }
      o.limb([0, .06, .13], [0, .0, .175], .014, .027, 'skin', { cap: true }); for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 2; o.limb([Math.sin(a) * .078, -.043, .052 + Math.cos(a) * .082], [Math.sin(a) * .076, -.082 - (i % 3 === 1 ? .012 : 0), .05 + Math.cos(a) * .084], .0085, .003, '#d8cba8', { seg: 5 }); }
      for (const e of [-1, 1]) for (let i = 0; i < 5; i++) o.limb([e * (.02 + i * .008), -.018, .145 - i * .003], [e * (.1 + i * .012), -.07 - i * .022, .1 - i * .01], .014, .003, 'fur', { seg: 4 });
      o.lathe([[.135, .15], [.15, .17], [.15, .215], [.13, .235]], 'fur', { seg: 16, squash: 1.1 }); o.lathe([[.128, .21], [.118, .3], [.07, .38], [.045, .41]], 'cloth', { seg: 14, squash: 1.1 });
      for (const e of [-1, 1]) { const beam = [[.07, .25, -.01], [.17, .4, -.05], [.27, .56, -.02], [.29, .72, .07], [.24, .85, .13]].map(([x, y, z]) => [x * e, y, z]); for (let i = 0; i < 4; i++) o.limb(beam[i], beam[i + 1], .026 - i * .005, .021 - i * .005, 'dark', { cap: true, seg: 6 }); for (const [i, t] of [[1, [.12, .54, .1]], [2, [.4, .66, -.06]], [2, [.2, .72, -.1]], [3, [.38, .84, .1]]]) o.limb(beam[i], [t[0] * e, t[1], t[2]], .016, .002, 'dark', { seg: 5 }); }
      o.limb([.29, .6, -.01], [.29, .52, .0], .003, .003, 'gold', { seg: 4 }); o.ball(.29, .5, 0, .026, 'gold', { seg: 8 });
    });
    o.bone(3, () => { o.lathe([[.0, -.075], [.05, -.07], [.082, -.03], [.088, .0]], 'skin', { seg: 12, squash: 1.1 }); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 1.8; o.limb([Math.sin(a) * .072, -.01, .01 + Math.cos(a) * .078], [Math.sin(a) * .07, .034 + (i % 2) * .01, .012 + Math.cos(a) * .08], .008, .0028, '#d8cba8', { seg: 5 }); } for (let i = 0; i < 38; i++) { const a = (R(i) - .5) * 2.9, l = .2 + R(i, 2) * .32 * Math.cos(a * .5), x = Math.sin(a) * .085, z = Math.cos(a) * .085; const mid = [x * 1.25, -.05 - l * .45, z * 1.1 + .03 * R(i, 3)], end = [x * (.7 + R(i, 4) * .7), -.06 - l, z * .8 + (R(i, 5) - .4) * .1]; o.limb([x, -.025, z], mid, .021, .017, 'fur', { seg: 5 }); o.limb(mid, end, .017, .002, 'fur', { seg: 5 }); } });
    for (const [n, e] of [[4, -1], [7, 1]]) {
      o.bone(n, () => o.limb([0, .02, 0], [0, -.52, 0], .085, .062, 'cloth', { cap: true, seg: 9 })); o.bone(n + 1, () => { o.limb([0, 0, 0], [0, -.42, 0], .062, .068, 'cloth', { cap: true, seg: 9 }); o.lathe([[.06, -.5], [.092, -.485], [.095, -.41], [.07, -.39]], 'fur', { seg: 12 }); });
      o.bone(n + 2, () => { o.ball(0, -.05, 0, .05, 'skin', { sx: 1.1, sy: 1.3, sz: .6 }); for (let f = 0; f < 4; f++) { const x = (f - 1.5) * .029, l = .13 + (f === 1 || f === 2 ? .035 : 0), k = [x * 1.25, -.1 - l * .55, .03], q = [x * 1.4, -.1 - l * 1.15, .005]; o.limb([x, -.08, 0], k, .014, .012, 'skin', { cap: true, seg: 5 }); o.limb(k, q, .012, .009, 'skin', { cap: true, seg: 5 }); o.limb(q, [q[0], q[1] - .07, q[2] - .03], .009, .001, '#1a1216', { seg: 4 }); } o.limb([-e * .045, -.03, .01], [-e * .1, -.11, .045], .015, .011, 'skin', { cap: true, seg: 5 }); o.limb([-e * .1, -.11, .045], [-e * .1, -.19, .03], .01, .001, '#1a1216', { seg: 4 }); });
    }
    for (const n of [10, 12]) { o.bone(n, () => o.limb([0, 0, 0], [0, -.52, 0], .1, .075, 'cloth', { cap: true, seg: 9 })); o.bone(n + 1, () => { o.limb([0, 0, 0], [0, -.2, 0], .075, .07, 'cloth', { seg: 9 }); o.lathe([[.088, -.24], [.1, -.22], [.1, -.16], [.08, -.14]], 'fur', { seg: 12 }); o.limb([0, -.2, 0], [0, -.5, 0], .07, .062, 'leather', { cap: true, seg: 9 }); o.ball(0, -.515, .06, .07, 'leather', { sz: 2, sy: .75 }); o.box(-.06, -.57, -.07, .06, -.545, .17, 'iron'); }); }
    o.bone(14, () => { o.ball(0, -.32, 0, .33, 'sack', { sy: 1.2, seg: 16 }); o.ball(.12, -.5, .1, .2, 'sack', { seg: 10 }); o.ball(-.16, -.4, .06, .19, 'sack', { seg: 10 }); o.ball(.02, -.16, .2, .15, 'sack', { seg: 9 }); o.limb([0, 0, 0], [0, .16, .02], .12, .04, 'sack'); o.limb([0, .14, .02], [.03, .3, .05], .045, .1, 'sack'); o.lathe([[.052, .12], [.06, .15], [.052, .18]], 'leather'); });
    o.bone(15, () => o.limb([0, 0, 0], [0, .17, -.05], .05, .038, 'cloth', { cap: true, seg: 8 })); o.bone(16, () => { o.limb([0, 0, 0], [0, .16, -.03], .038, .02, 'cloth', { cap: true, seg: 8 }); o.ball(0, .2, -.04, .05, 'fur'); });
    return o.done();
  }
  // How he holds himself. stride: where he is in a step; walk, lean, crouch, reach, jaw: 0 to 1; look, tilt: turns of his head.
  function pose({ x, z, yaw, stride = 0, walk = 0, lean = 0, crouch = 0, reach = 0, jaw = 0, look = 0, tilt = 0, breath = 0, twitch = 0, y = 0 }) {
    const { move, rx, ry, rz, chain } = M4, s = Math.sin(stride), bob = Math.abs(Math.cos(stride)) * .035 * walk, root = chain(move(x, y, z), ry(yaw));
    const hips = chain(root, move(0, 1.07 - crouch * .62 + bob - lean * .16, 0), rx(lean * .22 + crouch * .3), rz(s * .05 * walk)), chest = chain(hips, move(0, .1, 0), rx(.24 + lean * .55 + crouch * .75 + breath * .02), ry(-s * .14 * walk), rz(-s * .06 * walk)), head = chain(chest, move(0, .75, .07), rx(-.16 - lean * .3 - crouch * .6), ry(look), rz(tilt + twitch));
    const arm = (e, sw) => { const a = chain(chest, move(.29 * e, .55, 0), rz(e * (.13 + crouch * .4 - reach * .1)), rx(-.24 - sw * .4 * walk - reach * 1.25 - lean * .35 - crouch * .5)), f = chain(a, move(0, -.52, 0), rx(-.32 - reach * .2 - crouch * .7 - Math.max(0, sw) * .3 * walk - lean * .3)); return [a, f, chain(f, move(0, -.5, 0), rx(.2 - reach * .9 + breath * .05), rz(twitch * e))]; };
    const leg = (e, sw) => { const t = chain(hips, move(.11 * e, -.06, 0), rx(-sw * .42 * walk - crouch * 1.45 - lean * .22)), k = Math.max(0, -Math.cos(stride + (e > 0 ? 0 : Math.PI))) * .7 * walk + crouch * 2 + lean * .1; return [t, chain(t, move(0, -.52, 0), rx(k))]; };
    const tail = chain(head, move(0, .4, -.02), rx(-.5 - walk * .1), rz(.35 + s * .12 * walk));
    return [hips, chest, head, chain(head, move(0, -.045, .045), rx(.06 + jaw * .75)), ...arm(-1, s), ...arm(1, -s), ...leg(-1, s), ...leg(1, -s), chain(chest, move(.16, .52, -.36), rx(-.3 + breath * .03), rz(s * .07 * walk + twitch * .3)), tail, chain(tail, move(0, .17, -.05), rx(-.7), rz(.4 + s * .15 * walk))];
  }

  /* ---------- small things ---------- */
  function nut() {                                       // a nutcracker as tall as you are
    const o = maker(); for (const e of [-1, 1]) { o.put(e * .1, 0, 0, 0, () => { o.box(-.07, 0, -.08, .07, .07, .14, '#1a1418'); o.lathe([[.07, .05], [.075, .3], [.06, .34]], '#1a1418'); o.lathe([[.065, .33], [.075, .58]], '#d8cba8'); }); }
    o.box(-.22, 0, -.18, .22, .03, .2, 'dark'); o.lathe([[.2, .56], [.19, .75], [.2, .98], [.13, 1.02]], 'cloth', { seg: 14, squash: .8 }); o.lathe([[.205, .7], [.205, .76]], '#1a1418', { seg: 14, squash: .8 }); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) o.ball(e * .06, .8 + i * .055, .152, .014, 'gold', { seg: 6 }); for (const e of [-1, 1]) { o.limb([e * .21, .98, 0], [e * .27, .74, .03], .05, .042, 'cloth', { cap: true }); o.limb([e * .27, .74, .03], [e * .24, .55, .1], .042, .038, 'cloth', { cap: true }); o.ball(e * .235, .52, .11, .042, '#d8a888'); o.put(e * .2, .97, 0, 0, () => o.lathe([[.08, .0], [.07, .04], [0, .05]], 'gold')); }
    o.lathe([[.11, 1.01], [.125, 1.08], [.125, 1.28], [.11, 1.31]], '#d8a888', { seg: 14 }); o.lathe([[.128, 1.29], [.15, 1.31], [.15, 1.52], [.155, 1.55], [.13, 1.56], [0, 1.56]], '#1a1418', { seg: 14 }); o.lathe([[.152, 1.31], [.152, 1.345]], 'gold', { seg: 14 }); o.ball(0, 1.44, .15, .035, 'gold', { sz: .5 });
    for (const e of [-1, 1]) { o.ball(e * .046, 1.225, .112, .03, '#f4f0e4', { sz: .5 }); o.ball(e * .046, 1.222, .127, .013, '#120a10', { sz: .5, seg: 7 }); o.limb([e * .02, 1.172, .135], [e * .1, 1.19, .115], .016, .004, '#1a1418', { cap: true }); } o.ball(0, 1.19, .135, .02, '#c8807a'); o.box(-.06, 1.13, .1, .06, 1.158, .14, '#f4f0e4'); for (let i = 1; i < 6; i++) o.box(-.06 + i * .02 - .001, 1.13, .139, -.06 + i * .02 + .001, 1.158, .141, '#120a10'); o.box(-.062, 1.05, .09, .062, 1.1, .135, '#d8a888'); o.box(-.06, 1.098, .09, .06, 1.124, .138, '#f4f0e4'); for (let i = 0; i < 9; i++) o.limb([-.06 + i * .015, 1.05, .11], [-.05 + i * .0125, .93 - (i % 2) * .02, .15], .014, .003, 'linen', { seg: 4 });
    return o.done();
  }
  function bell() { const o = maker(); o.lathe([[0, -.115], [.06, -.105], [.1, -.06], [.115, -.004]], 'gold', { seg: 18, glow: .35 }); o.lathe([[.12, -.012], [.127, 0], [.12, .012]], 'gold', { seg: 18, glow: .35 }); o.lathe([[.115, .004], [.1, .06], [.06, .105], [.02, .115]], 'gold', { seg: 18, glow: .35 }); o.box(-.075, -.1165, -.008, .075, -.09, .008, '#120a10'); o.box(-.008, -.1165, -.075, .008, -.09, .075, '#120a10'); o.lathe([[.02, .11], [.034, .135], [.02, .16]], 'gold'); for (const e of [-1, 1]) { o.limb([0, .13, 0], [e * .12, .2, 0], .012, .034, 'cloth', { cap: true, seg: 6 }); o.limb([0, .13, .01], [e * .07, .02, .11], .012, .02, 'cloth', { cap: true, seg: 6 }); } return o.done(); }
  function flames() { const o = maker(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .02 + (i % 3) * .07; o.put(Math.cos(a) * r * .8, 0, Math.sin(a) * r * 2.8, a, () => { o.lathe([[0, 0], [.06, .07], [.045, .2], [.012, .34 + (i % 4) * .06], [0, .42 + (i % 4) * .06]], i % 3 ? '#ff7a22' : '#ffc85a', { seg: 6, glow: i % 3 ? 1.8 : 2.6 }); }); } return o.done(); }
  function hand() {                                      // your own mitten and the lantern you carry, seen from your eyes
    const o = maker(); o.limb([.1, -.34, .3], [.012, -.07, .02], .062, .046, 'wrapC', { cap: true, seg: 10 }); o.lathe([[.05, -.09], [.06, -.07], [.056, -.035]], 'fur', { seg: 12 }); o.ball(0, -.005, 0, .05, 'cloth', { sy: .8, sz: 1.1 }); for (let i = 0; i < 4; i++) o.limb([-.03 + i * .02, .02, -.03], [-.03 + i * .02, -.01, -.06], .015, .014, 'cloth', { cap: true, seg: 6 });
    o.limb([-.045, -.05, -.03], [.045, -.05, -.03], .006, .006, 'iron', { seg: 5 }); for (const e of [-1, 1]) o.limb([e * .045, -.05, -.03], [e * .055, -.15, -.03], .005, .005, 'iron', { seg: 5 }); o.put(0, -.33, -.03, 0, () => { o.lathe([[.065, 0], [.07, .012], [.05, .025]], 'iron'); o.lathe([[.05, .15], [.068, .16], [.04, .185], [.02, .2]], 'iron'); for (const a of [.78, 2.35, 3.92, 5.5]) o.limb([Math.sin(a) * .055, .02, Math.cos(a) * .055], [Math.sin(a) * .055, .155, Math.cos(a) * .055], .005, .005, 'iron', { seg: 4 }); o.lathe([[.018, .02], [.018, .06]], 'linen', { seg: 8 }); o.lathe([[0, .062], [.015, .08], [.01, .105], [0, .13]], '#ffd27a', { seg: 7, glow: 3.4 }); });
    return o.done();
  }
  return { maker, house, beast, pose, nut, bell, flames, hand, ROOMS, roomAt, HIGH, STRIDE, get solids() { return solids; } };
})();

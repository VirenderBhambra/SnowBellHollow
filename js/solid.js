'use strict';
// Solid models. A model is a list of round parts, [from, to, thickness at each end, colour, pattern]; it can be turned to any
// heading, is lit by the moon from the upper right and only then made into pixels, with a dark edge around it.
// In a model x is across, y is up and z points the way it is looking. Heading 0 looks right, a quarter turn looks at you.
const Solid = (() => {
  const LIGHT = [.52, .68, .52], ramps = new Map();
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), pack = ([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), NIGHT = [30, 18, 58], DUSK = [58, 30, 70], WARM = [255, 246, 224];
  function ramp(c) {                                     // one colour becomes four: deep shade, shade, itself and moonlit; or give all four
    const key = String(c);
    if (!ramps.has(key)) { const v = Array.isArray(c) ? null : rgb(c); ramps.set(key, v ? [mix(v, NIGHT, .52), mix(v, DUSK, .28), v, mix(v, WARM, .36)].map(pack) : c.map(h => pack(rgb(h)))); }
    return ramps.get(key);
  }
  // faces are flat sides, [corners, colour]: crystals, mirrors and boxes are made of them.
  // marks are flat dots on the surface, [at, width, height, colour]: eyes stay crisp that way.
  function paint(parts, shot, fine = 1) {
    let { yaw, size = 1, half, top, low, rise = .4, ink = '#2a1a26', marks = [], faces = [] } = shot;
    const w = (half * 2 + 1) * fine, h = (top + low) * fine; size *= fine; half = (half + .5) * fine - .5; top = (top + .5) * fine - .5;
    const flat = Math.sqrt(1 - rise * rise), ca = Math.cos(yaw), sa = Math.sin(yaw), deep = new Float32Array(w * h).fill(-1e9), out = new Uint32Array(w * h);
    for (const [a, b, r0, r1, colour, pattern] of parts) {
      const base = ramp(colour), long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * size, n = Math.ceil(long / Math.max(.6, Math.min(r0, r1) * size * .16));
      for (let i = 0; i <= n; i++) {
        const t = n ? i / n : 0, cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t, cz = a[2] + (b[2] - a[2]) * t, x = cx * size, y = cy * size, z = cz * size, r = Math.max(.5, (r0 + (r1 - r0) * t) * size), k = r / size;
        const near = z * sa + x * ca, sx = half + z * ca - x * sa, sy = top - y * flat + near * rise, d = near * flat + y * rise;
        for (let j = Math.max(0, Math.floor(sy - r)); j <= Math.min(h - 1, Math.ceil(sy + r)); j++) for (let q = Math.max(0, Math.floor(sx - r)); q <= Math.min(w - 1, Math.ceil(sx + r)); q++) {
          const u = (q - sx) / r, v = (j - sy) / r, m = 1 - u * u - v * v, o = j * w + q;
          if (m < 0) continue;
          const f = Math.sqrt(m), at = d + f * r;
          if (at <= deep[o]) continue;
          let tones = base;
          if (pattern) {                                 // where on the model is this pixel? The pattern gives another colour, or null for a hole
            const e = f * flat + v * rise, c = pattern(cx + (e * ca - u * sa) * k, cy + (f * rise - v * flat) * k, cz + (e * sa + u * ca) * k);
            if (c === null) continue; if (c) tones = ramp(c);
          }
          const lit = u * LIGHT[0] - v * LIGHT[1] + f * LIGHT[2];
          deep[o] = at; out[o] = tones[lit > .86 ? 3 : lit > .42 ? 2 : lit > -.05 ? 1 : 0];
        }
      }
    }
    for (const [corners, colour] of faces) {
      const tones = ramp(colour), p = corners.map(([x, y, z]) => { const near = (z * sa + x * ca) * size, up = y * size; return [half + (z * ca - x * sa) * size, top - up * flat + near * rise, near * flat + up * rise]; }), [a] = p;
      for (let t = 1; t + 1 < p.length; t++) {
        const b = p[t], c = p[t + 1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], area = ux * vy - vx * uy;
        if (Math.abs(area) < 1e-6) continue;
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = area; const n = Math.hypot(nx, ny, nz) * Math.sign(nz);              // both sides show; the light falls on the one you see
        const lit = (nx * LIGHT[0] - ny * LIGHT[1] + nz * LIGHT[2]) / n, tone = tones[lit > .84 ? 3 : lit > .5 ? 2 : lit > .12 ? 1 : 0];
        for (let j = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); j <= Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); j++) for (let q = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); q <= Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); q++) {
          const px = q - a[0], py = j - a[1], s = (px * vy - vx * py) / area, r = (ux * py - px * uy) / area;
          if (s < -.001 || r < -.001 || s + r > 1.001) continue;
          const o = j * w + q, at = a[2] + uz * s + vz * r; if (at > deep[o]) { deep[o] = at; out[o] = tone; }
        }
      }
    }
    for (const [[x, y, z], mw, mh, colour] of marks) {
      const near = (z * sa + x * ca) * size, sx = Math.round(half + (z * ca - x * sa) * size - mw * size / 2 + .5), sy = Math.round(top - y * size * flat + near * rise), d = near * flat + y * size * rise, c = ramp(colour)[2];
      for (let j = 0; j < Math.max(1, Math.round(mh * size)); j++) for (let i = 0; i < Math.max(1, Math.round(mw * size)); i++) { const o = (sy + j) * w + sx + i; if (deep[o] > -1e8 && d > deep[o] - .9 * size) out[o] = c; }
    }
    const edge = ink && pack(rgb(ink)), done = out.slice();
    if (ink) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i; if (!out[o] && ((i && out[o - 1]) || (i < w - 1 && out[o + 1]) || (j && out[o - w]) || (j < h - 1 && out[o + w]))) done[o] = edge; }
    const c = sketch(w, h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(done.buffer), w, h), 0, 0);
    if (fine === 1) c.finer = () => paint(parts, shot, 2);
    return c;
  }
  // A six-sided crystal standing at x, z: r wide, h tall, its tip leaning by lx, lz.
  function crystal(x, z, r, h, colour, lx = 0, lz = 0) {
    const ring = (y, k) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + .3, t = y / h; return [x + Math.sin(a) * r * k + lx * t, y, z + Math.cos(a) * r * k + lz * t]; }), low = ring(0, .8), high = ring(h - r * 1.5, 1), tip = [x + lx, h, z + lz];
    return low.flatMap((p, i) => { const n = (i + 1) % 6; return [[[p, low[n], high[n], high[i]], colour], [[high[i], high[n], tip], colour]]; });
  }
  function box([x0, y0, z0], [x1, y1, z1], colour) {
    const at = (a, b, c) => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0];
    return [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]].map(f => [f.map(c => at(...c)), colour]);
  }
  function drum(r, y0, y1, colour) {                     // a flat round slice
    const ring = y => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), low = ring(y0), high = ring(y1);
    return [[high, colour], ...low.map((p, i) => [[p, low[(i + 1) % 14], high[(i + 1) % 14], high[i]], colour])];
  }
  return { paint, crystal, box, drum };
})();

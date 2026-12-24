'use strict';
// The camera. The world is still laid out flat, in x and y; this file shows it from a low camera behind the player, so the
// ground tilts away, things shrink with distance and buildings are solid boxes with sides and roofs you can see past.
//   s(y)  how big things are on the ground line y (1 where the camera looks)
//   X, Y  where a spot on the ground is on the screen          ground(sx, sy)  the way back, for the pointer
//   h     height above the ground, always drawn straight up and scaled by s
const View = (() => {
  const TILT = .85;                                      // how much the ground is flattened where the camera looks
  let tilt = TILT;
  let fx = 0, fy = 0, far = 1, hx = 0, mid = 0, sky0 = 0;
  const snap = v => Math.round(v * Q) / Q;               // to the real pixels of the screen, finer than the art's own
  const s = y => { const v = 1 / Math.max(.3, 1 + (fy - y) / far); return Math.abs(v - 1) < .012 ? 1 : v; };
  const raw = y => 1 / Math.max(.3, 1 + (fy - y) / far);
  const X = (x, y) => hx + (x - fx) * raw(y);              // places use the true scale; only sizes settle on exactly 1
  const Y = (y, h = 0) => sky0 + (mid - sky0) * raw(y) - h * s(y);
  function ground(sx, sy) { const k = Math.max(.05, (sy - sky0) / (mid - sky0)); return [fx + (sx - hx) / k, fy - far * (1 / k - 1)]; }
  // Where a point of the screen falls on an upright picture whose foot is at y (z = how far behind that foot).
  const local = (sx, sy, y, z = 0) => [fx + (sx - hx) / raw(y - z), y + (sy - Y(y - z)) / s(y - z)];
  function look(x, y, width, height) {
    tilt = TILT; far = H * 1.75; hx = W / 2; mid = Math.round(H * .58); sky0 = mid - tilt * far;
    const side = W / 2 - 80, clamp = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
    fx = clamp(x, side, width - side); fy = clamp(y, 104, height - 52);
    if (World.indoors) {                                 // look up at the far wall, and drift only a little from side to side
      tilt = .62; mid += H * .27; sky0 = mid - tilt * far; fy = clamp(y, 204, 300); fx = width / 2 + (x - width / 2) * Math.max(.3, Math.min(.85, (430 - W) / 220));
    } else if (World.id === 'hollow') {                  // in front of the church you raise your eyes to the spire
      const near = Math.max(0, 1 - Math.hypot((x - 789) / 150, Math.max(0, y - 264) / 90)), ease = near * near * (3 - 2 * near);
      mid += Math.min(H * .28, Math.max(0, 178 - mid)) * ease; sky0 = mid - tilt * far;
    }
  }

  // The start screen sets up its own shot: x, y is the spot looked at, shown at sx, sy.
  function shoot({ x, y, sx, sy, depth, slant }) { fx = x; fy = y; hx = sx; mid = sy; far = depth; tilt = slant; sky0 = mid - tilt * far; }

  /* ---------- the ground: one thin strip per row of the screen, wider in the world the further away it is ---------- */
  const softer = new WeakMap();
  function soft(c) {                                     // half size and smoothed, so distant snow does not sparkle as you walk
    if (!softer.has(c)) { const n = sketch(c.width >> 1, c.height >> 1), p = n.getContext('2d'); p.imageSmoothingEnabled = true; p.drawImage(c, 0, 0, n.width, n.height); softer.set(c, n); }
    return softer.get(c);
  }
  const EDGE = -34;                                      // the last row of trees; past it, mountains and sky
  function drawGround(near = World.ground, ox = 0, oy = 0, edge = World.indoors ? 0 : World.roofed ? -1e9 : EDGE, behind = World.indoors ? h => rect(g, 0, 0, W, h + 1, '#120c1c') : backdrop) {   // ox, oy: where this picture of the ground lies in the world
    const blurred = soft(near), fine = Q > 1 ? finerOf(settle(near)) : near, m0 = fine.width / near.width, { width, height } = near, step = Q > 2 ? 2 / Q : 1 / Q;
    const horizon = Y(edge); let top = 0;
    if (edge > -1e9 && horizon > 0) { top = Math.floor(horizon * Q) / Q; behind?.(horizon); }
    g.imageSmoothingEnabled = true;
    for (let y = top; y < H; y += step) {
      const k = (y + step / 2 - sky0) / (mid - sky0), at = Math.abs(fy - far * (1 / k - 1) - oy), wy = Math.max(0, at < height ? at : 2 * height - 1 - at), left = fx - hx / k - ox, wide = W / k, close = k > .82;
      if (close && g.imageSmoothingEnabled) g.imageSmoothingEnabled = false;
      const [c, m] = close ? [fine, 1 / m0] : [blurred, 2], row = close ? Math.floor(wy * m0) : Math.min(c.height - 1, wy / m);
      const from = Math.max(0, left), to = Math.min(width, left + wide), a = (from - left) * k, b = (to - left) * k;
      if (to > from) g.drawImage(c, from / m, row, (to - from) / m, 1, a, y, b - a, step);
      if (a > 0) g.drawImage(c, 0, row, 1, 1, 0, y, a + 1 / Q, step);                                          // trails and forest run on past the edges
      if (b < W) g.drawImage(c, c.width - 1, row, 1, 1, b - 1 / Q, y, W - b + 1 / Q, step);
    }
    g.imageSmoothingEnabled = false;
  }
  // A flat picture lying at any height: table tops, and floors lower than the one you look at.
  function plane(c, left, top, up = 0) {
    const m = mid - sky0 - up, row = y => sky0 + m * raw(y), step = 1 / Q;
    for (let y = Math.max(0, Math.floor(row(top) * Q) / Q); y < Math.min(H, row(top + c.height)); y += step) {
      const k = (y + step / 2 - sky0) / m, at = Math.floor(fy - far * (1 / k - 1) - top);
      if (at >= 0 && at < c.height) g.drawImage(c, 0, at, c.width, 1, hx + (left - fx) * k, y, c.width * k, step);
    }
  }
  // A wall that runs away from you, along the line x from y0 on. Each column of the picture stands at its own distance.
  function along(c, x, y0, shade) {
    let a = X(x, y0);
    for (let i = 0; i < c.width; i += 2) {
      const y = y0 + i, b = X(x, y + 2), k = raw(y + 1), foot = Y(y + 1), l = Math.min(a, b), w = Math.abs(b - a);
      if (l < W && l + w > 0) g.drawImage(c, i, 0, 2, c.height, l - .5 / Q, foot - c.height * k, w + 1 / Q, c.height * k);
      a = b;
    }
    const p = (y, h) => [X(x, y), Y(y, h)]; g.fillStyle = `rgba(14,8,28,${shade})`; g.beginPath(); for (const q of [p(y0, 0), p(y0 + c.width, 0), p(y0 + c.width, c.height), p(y0, c.height)]) g.lineTo(...q); g.fill();
  }
  const wide = c => c.width / (c.fine || 1), high = c => c.height / (c.fine || 1);      // sheets hold two pixels for each one of the art
  let range;
  function backdrop(horizon) {
    const w = Math.ceil(W) + 160, h = 150;
    if (range?.width !== w) {
      range = sketch(w, h); const p = range.getContext('2d'); sky(p, w, h, h);
      for (let i = 0; i < w / 5; i++) rect(p, noise(i, 1) * w, noise(i, 2) * 90, 1, 1, noise(i, 3) > .7 ? '#fff6d8' : '#8fb0d6');
      for (let i = 0, x = -10; x < w + 40; i++, x += 34 + noise(i, 4) * 34) mountain(p, x, h - 34 - noise(i, 5) * 34, h, .95);
    }
    g.drawImage(range, snap(-80 - (fx - World.WIDTH / 2) * .18), snap(horizon - h + 1));
    if (horizon > h) rect(g, 0, 0, W, horizon - h + 2, '#0b1230');
  }
  function haze() {                                      // cold air: distant things fade a little into the night
    const f = g.createLinearGradient(0, 0, 0, H * .5); f.addColorStop(0, 'rgba(30,52,104,.42)'); f.addColorStop(1, 'rgba(30,52,104,0)');
    g.fillStyle = f; g.fillRect(0, 0, W, H * .5);
  }

  // A whole scene photographed into a picture w by h: the same drawing code, on a bigger screen that is then shrunk.
  function picture(w, h, zoom, paint) {
    const n = Math.max(1, Math.ceil(1 / (Q * zoom))), big = sketch(Math.round(w * Q * n), Math.round(h * Q * n)), was = [W, H, Q, g];
    [W, H, Q, g] = [w / zoom, h / zoom, Q * n * zoom, big.getContext('2d')];
    g.setTransform(Q, 0, 0, Q, 0, 0); g.imageSmoothingEnabled = false;
    try { paint(); } finally { [W, H, Q, g] = was; }
    if (n === 1) return big;
    const c = sketch(Math.round(w * Q), Math.round(h * Q)), p = c.getContext('2d'); p.imageSmoothingEnabled = true; p.imageSmoothingQuality = 'high'; p.drawImage(big, 0, 0, c.width, c.height);
    return c;
  }

  /* ---------- upright pictures ---------- */
  function board(c, left, top, y, { dx = 0, iy = y, z = 0 } = {}) {   // left, top: where the picture sits in the flat world; iy: its own ground line
    const k = s(y - z), foot = Y(y - z), mx = X(left + dx + wide(c) / 2, y - z), a = snap(mx - wide(c) * k / 2), b = snap(mx + wide(c) * k / 2), t = snap(foot + (top - iy) * k), u = snap(foot + (top - iy + high(c)) * k);
    if (b > 0 && a < W && u > 0 && t < H) g.drawImage(c, a, t, b - a, u - t);
  }
  // Moving or glowing things paint themselves flat on a sheet of their own; the sheet is then stood up in the world.
  const sheets = new WeakMap(), FLICKER = 12, ALIVE = 24;
  function sheet(w, h) { const c = sketch(w * 2, h * 2); c.fine = 2; sharpen(c.getContext('2d')).imageSmoothingEnabled = false; return c; }
  // rate: how often a second it is painted again, each at its own moment. It still moves on every frame, and that is what the eye sees.
  function onSheet(id, [left, top, w, h], paint, rate) {
    let c = sheets.get(id);
    if (!c || wide(c) !== w || high(c) !== h) { sheets.set(id, c = sheet(w, h)); c.phase = Math.random(); }
    const beat = rate && Math.floor(now * rate + c.phase);
    if (rate && c.beat === beat) return c;
    c.beat = beat;
    const p = c.getContext('2d'), screenG = g; p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, c.width, c.height); p.setTransform(2, 0, 0, 2, -left * 2, -top * 2); p.imageSmoothingEnabled = false; p.glows = [];
    g = p; try { paint(p); } finally { g = screenG; }
    return c;
  }
  function shine(c, left, top, y, { dx = 0, iy = y } = {}) {          // the light it gives off, laid over the picture
    const k = s(y), foot = Y(y), alpha = g.globalAlpha;
    g.globalCompositeOperation = 'lighter';
    for (const [x, gy, r, color, a, squash] of c.getContext('2d').glows) { g.globalAlpha = a * alpha; const n = (r * 2 + 1) * k; g.drawImage(glowArt(r, color, squash), X(x + left + dx, y) - n / 2, foot + (gy + top - iy) * k - n / 2, n, n); }
    g.globalAlpha = alpha; g.globalCompositeOperation = 'source-over';
  }
  function live(id, box, y, paint, at, rate) { const c = onSheet(id, box, paint, rate); board(c, box[0], box[1], y, at); shine(c, box[0], box[1], y, at); }

  // Someone standing at x, y; the box is the room their picture needs around their feet.
  function stand(id, x, y, [l, t, w, h], paint) { 
    const k = s(y), a = X(x, y), foot = Y(y); if (a + (l + w + 9) * k < 0 || a + (l - 9) * k > W || foot + (t - 9) * k > H || foot + (t + h + 9) * k < 0) return;
    const ix = Math.round(x), iy = Math.round(y); live(id, [ix + l, iy + t, w, h], y, paint, { dx: x - ix, iy }, ALIVE);
  }

  /* ---------- solid things ---------- */
  const solids = new WeakMap();
  function sideOf(c, open) {                                   // the same picture in shade, with only its top edge still catching the moon
    if (!solids.has(c)) {
      const n = sketch(c.width, c.height), p = n.getContext('2d', { willReadFrequently: true }); p.drawImage(c, 0, 0);
      const img = p.getImageData(0, 0, c.width, c.height), d = img.data;
      if (open) d.fill(0, open[0] * c.width * 4, (c.height - open[1]) * c.width * 4);      // stalls: nothing between the roof and the counter
      for (let x = 0; x < c.width; x++) for (let y = 0, seen = 0; y < c.height; y++) { const i = (y * c.width + x) * 4; if (d[i + 3] < 200) { d[i + 3] = 0; continue; } const shade = seen++ < 2 ? .96 : .56; d[i] *= shade; d[i + 1] *= shade; d[i + 2] *= shade + .06; }
      p.putImageData(img, 0, 0); solids.set(c, settle(n));
    }
    return solids.get(c);
  }
  function thick(c, left, top, y, deep, open, step = 1) { const dark = sideOf(c, open); for (let z = deep; z > 0; z -= step) board(dark, left, top, y, { z }); }
  function triangleOf(c, from, to) {                     // stretch a triangle of a picture over a triangle of the screen
    const [[u0, v0], [u1, v1], [u2, v2]] = from, [[x0, y0], [x1, y1], [x2, y2]] = to, d = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
    const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / d, b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / d, e = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / d, f = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / d;
    const mx = (x0 + x1 + x2) / 3, my = (y0 + y1 + y2) / 3;
    g.save(); g.beginPath();
    for (const [x, y] of to) { const n = Math.hypot(x - mx, y - my) || 1; g.lineTo(x + (x - mx) / n * .7, y + (y - my) / n * .7); }            // a hair larger, so neighbours leave no gap
    g.clip(); g.transform(a, b, e, f, x0 - a * u0 - e * v0, y0 - b * u0 - f * v0); g.drawImage(c, 0, 0); g.restore();
  }
  function quad(c, a, b, d, e) { const { width: w, height: h } = c; triangleOf(c, [[0, 0], [w, 0], [w, h]], [a, b, d]); triangleOf(c, [[0, 0], [w, h], [0, h]], [a, d, e]); }
  const turned = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

  // A building: its front is the picture it always had; the walls, roof and light on the side come from its shape.
  const skins = new WeakMap();
  function skin(h) {
    if (!skins.has(h)) {
      const { wall, roof, walls, style, tiles, shutter = '', seed = 1, small } = h.shape, D = h.deep, w = sketch(D, wall), p = w.getContext('2d'), on = sketch(D, wall), r = sketch(D + 6, roof + 3), window = wall < 60 ? { x: (D >> 1) - 4, y: 13, w: 9, h: 11 } : { x: (D >> 1) - 4, y: 16, w: 8, h: 11 };
      if (h.shape.sides) { h.shape.sides(p, on.getContext('2d'), D, wall); snowRoof(r.getContext('2d'), 0, roof, D + 6, roof, tiles, 0, seed + 3); }
      else if (small) smallSides(p, on.getContext('2d'), r.getContext('2d'), h.shape);
      else { planks(p, 0, 0, D, wall, walls, style); pane(p, window, D > 24 && wall < 60 ? shutter : '', false); windowLit(on.getContext('2d'), window, 1); snowRoof(r.getContext('2d'), 0, roof, D + 6, roof, tiles, 0, seed + 3); }
      p.fillStyle = 'rgba(16,14,52,.34)'; p.fillRect(0, 0, D, wall);
      const left = sketch(r.width, r.height), l = left.getContext('2d'); l.drawImage(r, 0, 0); l.globalCompositeOperation = 'source-atop'; l.fillStyle = 'rgba(20,30,84,.42)'; l.fillRect(0, 0, 99, 99);
      for (const c of [w, on, r, left]) settle(c);
      skins.set(h, { wall: w, on, right: r, left });
    }
    return skins.get(h);
  }
  const depth = h => Math.min(h.deep, .65 * h.shape.roof / tilt);      // seen from high up a long roof would climb past its own ridge
  // The front of a house with a pitched roof leans back row by row from the eaves to the ridge.
  function front(h, c, left, top) {
    const { wall, roof, hip } = h.shape, eave = hip ? wall - 3 : 999, lift = roof - tilt * depth(h) / 2;
    const place = up => { const t = Math.max(0, Math.min(1, (up - eave) / roof)), z = t * depth(h) / 2; return [Y(h.base - z, up <= eave ? up : eave + t * lift + Math.max(0, up - eave - roof)), z]; };
    const split = Math.max(0, Math.round(h.base - top - eave));
    const strip = (r, n) => { const [y0, z] = place(h.base - top - r), [y1] = place(h.base - top - r - n), a = snap(X(left, h.base - z)), t = snap(y0), f = c.fine || 1; g.drawImage(c, 0, r * f, c.width, n * f, a, t, snap(X(left + wide(c), h.base - z)) - a, snap(y1) - t); };
    for (let r = 0; r < Math.min(split, high(c)); r++) strip(r, 1);
    if (split < high(c)) strip(split, high(c) - split);
  }
  function house(o, levels, time) {
    const h = o.house, { wall, roof, hip, slope = .42, over: out = hip ? 7 : 5, drop = out * roof / (h.w / 2) } = h.shape || {}, level = o.level(levels), alpha = g.globalAlpha, sides = h.sides = [];
    const box = [o.artX, o.artTop, o.art.width, o.art.height], face = onSheet(o, box, p => { p.drawImage(o.art, box[0], box[1]); if (o.glow) o.glow(level); else homeLit(h, level, time); }, FLICKER);
    if (!h.shape) { thick(o.art, box[0], box[1], h.base, h.deep, h.open || [28, 24]); board(face, box[0], box[1], h.base); }
    else {
      const look = skin(h), D = depth(h), x0 = h.x, x1 = h.x + h.w, P = (x, z, up) => [X(x, h.base - z), Y(h.base - z, up)], half = h.w / 2, cx = h.x + half;
      for (const side of [-1, 1]) {
        const x = side < 0 ? x0 : x1, a = P(x, 0, wall), b = P(x, D, wall), c = P(x, D, 0), d = P(x, 0, 0);
        if ((b[0] - a[0]) * side > .3) { quad(look.wall, a, b, c, d); if (level > 0) { g.globalAlpha = alpha * level; quad(look.on, a, b, c, d); g.globalAlpha = alpha; } sides.push([a, b, c, d]); }
        const tiles = side < 0 ? look.left : look.right, over = side * out;
        if (h.shape.spire) {
          const e0 = P(x, 0, wall), e1 = P(x, D, wall), top = P(cx, D / 2, wall + roof - tilt * D / 2);
          if (turned(e0, top, e1) * side > 0) { triangleOf(tiles, [[0, roof], [D + 6, roof], [(D >> 1) + 3, 0]], [e0, e1, top]); sides.push([e0, e1, top]); }
        } else if (hip) {
          const inset = Math.round(roof * slope), e0 = P(x + over, -1, wall - 4), e1 = P(x + over, D + 2, wall - 4), top = P(x + over - side * inset, D / 2, wall - 3 + roof - tilt * D / 2);
          if (turned(e0, top, e1) * side > 0) { triangleOf(tiles, [[0, roof], [D + 6, roof], [(D >> 1) + 3, 0]], [e0, e1, top]); sides.push([e0, e1, top]); }
        } else {
          const e0 = P(x + over, 0, wall - drop), e1 = P(x + over, D, wall - drop), r0 = P(cx, 0, wall + roof), r1 = P(cx, D, wall + roof);
          if (turned(e0, r0, e1) * side > 0) { quad(tiles, r0, r1, e1, e0); sides.push([r0, r1, e1, e0]); }
        }
      }
      front(h, face, box[0], box[1]);
    }
    shine(face, box[0], box[1], h.base);
    if (h.smoke) smoke(g, X(h.smoke[0], h.base), Y(h.base, h.base - h.smoke[1]), s(h.base) * (h.shape.small ? .6 : 1), level, time, h.x);
  }
  const inside = (poly, x, y) => poly.reduce((hit, [ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length]; return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !hit : hit; }, false);
  const onSide = (h, x, y) => !!h.sides?.some(p => inside(p, x, y));

  function object(o, levels, time) {
    if (o.gone?.()) return;
    if (o.art) settle(o.art);
    if (o.house) return house(o, levels, time);
    if (o.deep && o.art && !(o.train && g.globalAlpha < 1)) thick(o.art, o.artX ?? o.x, o.artTop ?? o.top, o.y, o.deep, o.open, o.train ? 2 : 1);        // a train is large, and every layer repaints it
    if (o.still) board(o.art, o.x, o.top, o.y); else live(o, [o.x, o.top, o.w, o.h], o.y, () => o.draw(levels, time), undefined, FLICKER);
  }
  function sees(o) {                                     // is any of it on the screen?
    const k = s(o.y), a = X(o.x, o.y), foot = Y(o.y), t = foot + (o.top - o.y) * k;
    return a < W && a + o.w * k > 0 && t - (o.house ? 34 : o.deep || 0) < H && foot + (o.top + o.h - o.y) * k > 0 && o.y > EDGE - 8;
  }
  const dot = (x, y, w, h, c, up = 0) => { const k = s(y); g.fillStyle = c; g.fillRect(snap(X(x, y)), snap(Y(y, up)), Math.max(1 / Q, snap(w * k)), Math.max(1 / Q, snap(h * k))); };
  return { along, look, shoot, picture, sheet, stand, house, s, X, Y, ground, local, drawGround, plane, haze, board, live, front, object, sees, onSide, dot, get x() { return fx; }, get y() { return fy; } };
})();

'use strict';
// A corner of the village, built once as the set for a mini-game: night sky, mountains, forest, snow and real houses.
// Call View.shoot first; rear is the ground line where the forest begins.
function villageStage({ rear, homes, lamps = [], props = [], trodden = () => {} }) {
  const far = Math.round(View.Y(rear)), back = sketch(W, H), b = back.getContext('2d'), objects = [];
  sky(b, W, H, far); moon(b, W - 30, Math.max(20, far - 48));
  for (let x = -10; x < W + 40; x += 48) mountain(b, x + noise(x, 4) * 20, far - 48 + Math.round(noise(x, 6) * 20), far, 1.05);
  for (let x = 0; x < W; x += 6) pine(b, x + noise(x) * 4, far + 1, 13 + noise(x, 3) * 8, PINE_FAR);
  const [left] = View.ground(-20, far), [right] = View.ground(W + 20, far), [, front] = View.ground(0, H), x0 = Math.floor(left);
  const floor = sketch(Math.ceil(right) - x0, Math.ceil(front) - rear + 4), f = floor.getContext('2d');
  groundSnow(f, floor.width, floor.height, -6, 420);
  trodden((x, y) => { for (let k = 0; k < 5; k++) { const a = noise(x + k, y), c = noise(y, x + k); rect(f, x - x0 + a * 18 - 9, y - rear + c * 8 - 3, 3 + a * 5, 1, c > .7 ? SNOW.deep : SNOW.shade); } });

  const still = (y, x, top, art, more) => { const o = { y, x, top, w: art.width, h: art.height, art, still: true, ...more }; objects.push(o); return o; };
  const firs = Array.from({ length: 9 }, (_, i) => { const h = 26 + i * 3, c = sketch(31, h + 3); pine(c.getContext('2d'), 15, h, h, PINE_NEAR, SNOW.mid); return c; });
  for (let row = 0; row < 3; row++) for (let x = x0 + row * 5; x < right; x += 15) { const y = rear + 3 + row * 7 + Math.floor(noise(x, 9 + row) * 5), c = firs[Math.floor(noise(x, 5 + row) * 9)]; still(y, Math.round(x + noise(x, row) * 7) - 15, y - c.height + 3, c); }
  const placed = {};
  for (const [id, x, y] of homes) {
    const h = HOMES[id], art = sketch(h.w + 24, h.h + 24), p = art.getContext('2d'); p.translate(12 - x, h.h + 16 - y);
    const house = { ...h.draw(p, x, y), x, y: y - h.h, w: h.w, h: h.h, base: y, deep: Math.min(30, Math.round(h.h * .36)) };
    placed[id] = still(y, x - 12, y - h.h - 16, art, { artX: x - 12, artTop: y - h.h - 16, house, level: () => 1 });
  }
  for (const [x, y] of lamps) { const art = sketch(16, 56), p = art.getContext('2d'); p.translate(8 - x, 54 - y); streetLamp(p, x, y); still(y, x - 8, y - 54, art, { still: false, draw: () => { g.drawImage(art, x - 8, y - 54); streetLit([x, y], 1); } }); }
  for (const [kind, x, y] of props) { const [half, up, , paint] = PROPS[kind], art = sketch(half * 2 + 7, up + 9), p = art.getContext('2d'); p.translate(half + 3 - x, up + 3 - y); paint(p, x, y, 0); still(y, x - half - 3, y - up - 3, art, { deep: DEEP[kind] }); }
  return {
    objects, still, homes: placed, floor, x0,
    shadows() { layShadows(floor, objects, x0, rear); },
    draw(people, time) {                                 // people: [{ y, draw }], sorted in among the houses
      g.drawImage(back, 0, 0); View.drawGround(floor, x0, rear, rear, null);
      [...objects.map(o => ({ y: o.y, draw: () => View.object(o, null, time) })), ...people].sort((p, q) => p.y - q.y).forEach(o => o.draw());
    },
  };
}

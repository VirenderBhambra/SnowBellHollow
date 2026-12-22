'use strict';
// Reindeer are solid: a body of round parts, turned to any heading, lit by the moon and only then made into pixels.
// Inside the model x is across, y is up and z points where the deer is looking.
const deer = (() => {
  const TONES = { coat: ['#4a2a22', '#6f412c', '#97592f', '#bb7f4b'], cream: ['#8d7568', '#bda68e', '#e2cfb0', '#fbf0da'], dark: ['#1f1520', '#2c1d28', '#3c2831', '#5a4048'], horn: ['#4f3a30', '#7c5c42', '#b08a5c', '#dcbb86'], red: ['#6d1c30', '#a32b38', '#d2433f', '#f07a62'], gold: ['#8f5a22', '#d0912f', '#ffd86b', '#fff6cf'], eye: ['#120c16', '#120c16', '#120c16', '#ffffff'], glow: ['#c9303a', '#ff4b3e', '#ff7a5e', '#ffd0b0'], black: ['#22182c', '#2f2236', '#443348', '#6b5870'] };
  const HEADINGS = 24, cache = new Map();
  function parts(pose, k, look, harness, nose) {         // [from, to, thickness at each end, colour]
    const list = [], add = (a, b, r0, r1, c) => list.push([a, b, r0, r1, c]), both = f => { f(-1); f(1); }, turn = k / 8 * Math.PI * 2, run = pose === 'run';
    const bob = pose === 'stand' ? 0 : Math.abs(Math.sin(turn)) * (run ? 1.6 : .7);
    for (const [side, z, lead] of [[-1, 5, 0], [1, 5, run ? .5 : Math.PI], [-1, -5.5, run ? 2.6 : Math.PI], [1, -5.5, run ? 3.1 : 0]]) {
      const a = turn + lead, swing = pose === 'stand' ? 0 : Math.sin(a) * (run ? 5.5 : 3.2), up = pose === 'stand' ? 0 : Math.max(0, Math.cos(a)) * (run ? 3.6 : 2), hip = [side * 2.3, 11 + bob, z], knee = [side * 2.4, 5.8 + up * .7, z + swing * .55 + (z > 0 ? .6 : -.9)], foot = [side * 2.4, 1.1 + up, z + swing];
      add(hip, knee, z > 0 ? 1.9 : 2.5, 1.2, 'coat'); add(knee, foot, 1.1, .9, 'coat'); add(foot, [foot[0], foot[1] - .3, foot[2] + .7], 1.35, 1.2, 'dark');
    }
    add([0, 13.4 + bob, -5], [0, 13.8 + bob, 4.4], 4.2, 4.3, 'coat'); add([0, 12.2 + bob, -3], [0, 12.2 + bob, 4], 3.8, 3.9, 'cream');
    add([0, 13.6 + bob, -8], [0, 13.6 + bob, -8], 2.5, 2.5, 'cream'); add([0, 15.6 + bob, -9], [0, 14.6 + bob, -10.2], 1.4, .8, 'cream');
    const graze = pose === 'graze', c = Math.cos(look), s = Math.sin(look), pin = graze ? [0, 14, 7] : [0, 15.5, 6], to = ([x, y, z]) => {                       // the head turns on the neck, or goes down for a bite
      if (graze) { const a = y - 22, b = z - 9; [y, z] = [7 + a * .45 - b * .8, 12 + a * .8 + b * .45]; }
      return [pin[0] + x * c + (z - pin[2]) * s, y + bob, pin[2] + (z - pin[2]) * c - x * s];
    }, head = (a, b, ...rest) => add(to(a), to(b), ...rest);
    add([0, 13.6 + bob, 5.6], [0, 12.6 + bob, 6.4], 3.7, 2.8, 'cream'); add([0, 14.6 + bob, 6], to([0, 21, 9]), 3.1, 2.3, 'cream'); add([0, 16 + bob, 5], to([0, 21.8, 8.2]), 2.4, 2, 'coat');
    head([0, 22.4, 9.6], [0, 21.6, 13], 2.7, 2, 'coat'); head([0, 21, 13.4], [0, 20.8, 14.6], 1.8, 1.6, 'cream'); head([0, 21.6, 16], [0, 21.6, 16], 1.1, 1.1, nose ? 'glow' : 'black');
    both(d => {
      head([d * 2.2, 22.9, 11.7], [d * 2.2, 22.9, 11.7], .75, .75, 'eye'); head([d * 2, 23.6, 8.8], [d * 5, 24.2, 8], 1.1, .7, 'coat');
      head([d * 1.2, 24.4, 9], [d * 3.8, 28.6, 6.4], .85, .75, 'horn'); head([d * 3.8, 28.6, 6.4], [d * 5, 33.4, 8.8], .75, .55, 'horn');                       // antlers
      head([d * 1.9, 25.6, 8.4], [d * 2.6, 28, 11.6], .7, .5, 'horn'); head([d * 3.8, 28.8, 6.4], [d * 6.2, 31, 5], .65, .5, 'horn'); head([d * 4.4, 31, 7.4], [d * 3.2, 33.4, 10], .6, .5, 'horn');
    });
    if (harness) {
      add([0, 14.2 + bob, -2.2], [0, 14.2 + bob, 1.6], 4.5, 4.5, 'red'); add([0, 14.1 + bob, -3], [0, 14.1 + bob, -3], 4.55, 4.55, 'gold'); add([0, 14.1 + bob, 2.4], [0, 14.1 + bob, 2.4], 4.55, 4.55, 'gold');
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, x = Math.sin(a) * 3.7, l = Math.cos(a), at = [x, 16.4 + bob - l * 1.9, 6.7 + l * 3.1]; add(at, at, 1, 1, 'red'); if (l > .1 && i % 2 === 0) { const b = [x * 1.12, at[1] - 1.5, at[2] + .7]; add(b, b, 1.05, 1.05, 'gold'); } }
    }
    return list;
  }
  function paint(key, { yaw, pose, k, look, harness, nose, size }) {
    const half = Math.ceil(20 * size) + 2, top = Math.ceil(38 * size) + 2;
    const c = Solid.paint(parts(pose, k, look, harness, nose).map(([a, b, r0, r1, tone]) => [a, b, r0, r1, TONES[tone]]), { yaw, size, half, top, low: Math.ceil(7 * size) + 2 });
    const made = { c, half, top }; cache.set(key, made); if (cache.size > 900) cache.delete(cache.keys().next().value);
    return made;
  }
  // yaw: 0 looks right, a quarter turn looks at you. look: how far the head is turned.
  return (p, x, b, { flip, yaw = flip ? Math.PI - .4 : .4, pose = 'stand', k = 0, look = 0, harness = false, nose = false, size = .62 } = {}) => {
    const step = ((Math.round(yaw / (Math.PI * 2) * HEADINGS) % HEADINGS) + HEADINGS) % HEADINGS, key = [step, pose, k, look, harness, nose, size].join();
    const { c, half, top } = cache.get(key) || paint(key, { yaw: step / HEADINGS * Math.PI * 2, pose, k, look, harness, nose, size });
    p.drawImage(c, Math.round(x) - half, Math.round(b) - top);
  };
})();

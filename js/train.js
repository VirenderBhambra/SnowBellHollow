'use strict';
// Everything that runs on rails: the night train, the goods wagons, little Dot, and the furniture of a station.
// Wagons are painted from the side; view.js gives them their depth. x is the middle or the left end, b the top of the rail.
const POSTS = [                                          // where letters go: the same four signs on wagons, sheds and levers
  { name: 'Village', c: ['#6e4218', '#b8791f', '#f0b13c', '#ffe49a'], sign: ['...k...', '..yyy..', '.yhyyy.', '.yhyyy.', '.yyyyy.', 'yyyyyyy', '...k...'], ink: { y: '#e09a1c', h: '#ffe49a', k: '#8f4a1c' } },
  { name: 'Woods', c: ['#173f38', '#25684f', '#3f9a6a', '#8fd6a0'], sign: ['...g...', '..ggg..', '...g...', '..ggg..', '.ggggg.', 'ggggggg', '...t...'], ink: { g: '#2a7a50', t: '#6b4632' } },
  { name: 'Caves', c: ['#1f3f74', '#2f6aa8', '#58a6dc', '#c0ecff'], sign: ['...b...', '..bhb..', '..bhb..', '.bbhbb.', '.bbhbb.', '..bbb..', '...b...'], ink: { b: '#2f7ec0', h: '#8fdcff' } },
  { name: 'Lake', c: ['#5e2350', '#9a3f78', '#d8709f', '#ffc4d8'], sign: ['.......', '..pp..p', '.pppppp', 'pkppppp', '.pppppp', '..pp..p', '.......'], ink: { p: '#c04f86', k: '#3a1830' } },
];
function postSign(p, x, y, i, r = 6) {                   // a round enamel sign; i below 0 is a parcel that will not say where it is going
  disc(p, x, y, r + 1, WOOD.line); disc(p, x, y, r, '#fffaf0');
  if (i < 0) text(p, '?', x - 2, y - 3, '#a8323f'); else sprite(p, POSTS[i].sign, POSTS[i].ink, x - 3, y - 3);
}
// Sleepers and two rails along a line of points, painted on the ground.
function layRails(p, points, gauge) {
  const spots = [];
  for (let i = 1; i < points.length; i++) { const [ax, ay] = points[i - 1], [bx, by] = points[i], n = Math.hypot(bx - ax, by - ay); for (let k = 0; k < n; k += .5) spots.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n, (by - ay) / n, -(bx - ax) / n]); }
  spots.forEach(([x, y], i) => { if (i % 3 === 0) for (let k = -gauge / 2 - 6; k <= gauge / 2 + 6; k += 3) if (noise(x + k, y - k) > .45) { const [, , nx, ny] = spots[i]; rect(p, x + nx * k, y + ny * k, 2, 1, noise(x, k) > .5 ? '#7f8cb4' : '#4a5a8c'); } });
  spots.forEach(([x, y, nx, ny], i) => { if (i % 14 < 5) for (let k = -gauge / 2 - 4; k <= gauge / 2 + 4; k += .5) rect(p, x + nx * k, y + ny * k, 1, 1, i % 14 === 4 ? '#3a2030' : i % 14 === 0 ? '#8a5a3c' : WOOD.dark); });
  for (const s of [-1, 1]) { for (const [x, y, nx, ny] of spots) rect(p, x + nx * s * gauge / 2, y + ny * s * gauge / 2 + 1, 2, 2, '#26315a'); for (const [x, y, nx, ny] of spots) rect(p, x + nx * s * gauge / 2, y + ny * s * gauge / 2, 2, 1, '#c3cfe8'); }
}

const Train = (() => {
  const LENGTH = 300, LEFT = 414, LINE = 196, GONE = -900, COMING = 640;                           // the train stands from LEFT on, its wheels on the line y = LINE
  const LIVERY = { light: '#c84a4a', mid: '#a4303c', dark: '#701f34' }, NAVY = { light: '#40548c', mid: '#2b3a68', dark: '#1c2748' };
  const wheel = (p, x, y, r, turn, c = '#b8404a') => { disc(p, x, y, r, '#151022'); disc(p, x, y, r - 1, '#8b93ab'); disc(p, x, y, r - 2, '#2a2038'); if (r > 4) for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 4, dx = Math.cos(a) * (r - 2), dy = Math.sin(a) * (r - 2); limb(p, x - dx, y - dy, x + dx, y + dy, 1, c); } disc(p, x, y, r > 4 ? 2 : 1, '#ffd86b'); };
  const frost = (p, x, y, w, seed) => { px(p, x, y, w, 3, SNOW.light); px(p, x, y, w, 1, SNOW.hi); for (let i = 0; i < w; i++) { const n = noise(i, seed); if (n > .8) px(p, x + i, y + 3, 1, 2 + (n * 9 | 0) % 3, '#cfe6f4'); else if (n > .45) px(p, x + i, y + 3, 1, 1, SNOW.mid); } };

  /* ---------- the engine, facing left ---------- */
  function engineBody(p, x, b) {
    px(p, x + 4, b - 15, 88, 6, NAVY.dark); px(p, x + 4, b - 15, 88, 1, '#ffd86b');
    for (let j = 0; j < 9; j++) { px(p, x + 1 - (j >> 1), b - 9 + j, 11, 1, j % 3 ? '#c84a4a' : '#ffd86b'); }      // the cowcatcher
    const tones = ['#e8837a', '#f2a096', '#e8737a', '#d05458', '#c04450', '#b03a48', '#a4303c', '#94293a', '#842438', '#701f34', '#5c1a30', '#481630'];
    for (let j = 0; j < 20; j++) { const c = tones[Math.min(11, j * 12 / 20 | 0)]; px(p, x + 10, b - 35 + j, 54, 1, c); }                                             // a round boiler, so its shade runs downwards
    for (let j = 0; j < 20; j++) px(p, x + 6, b - 35 + j, 14, 1, blend(tones[Math.min(11, j * 12 / 20 | 0)], '#1c1a34', .72));
    px(p, x + 5, b - 33, 1, 16, WOOD.line); for (const i of [21, 34, 48]) { px(p, x + i, b - 35, 2, 20, '#d0912f'); px(p, x + i, b - 33, 2, 5, '#fff0a8'); }
    planks(p, x + 62, b - 47, 30, 34, LIVERY, ''); px(p, x + 62, b - 13, 30, 4, LIVERY.dark); px(p, x + 61, b - 47, 1, 38, WOOD.line); px(p, x + 92, b - 47, 1, 38, WOOD.line);
    px(p, x + 65, b - 43, 11, 12, WOOD.line); px(p, x + 79, b - 43, 11, 12, WOOD.line); for (const y of [27, 17]) px(p, x + 64, b - y, 26, 1, '#ffd86b');
    text(p, 'No 7', x + 67, b - 25, '#ffe49a');
    px(p, x + 58, b - 50, 38, 4, NAVY.mid); frost(p, x + 57, b - 53, 40, 5);
    frost(p, x + 24, b - 37, 34, 8);
  }
  function engineTop(p, x, b, time, turn) {               // what is not a slab: chimney, dome, lamp, wheels, light
    const up = 7;
    px(p, x + 12, b - 50 - up, 9, 17, '#151022'); px(p, x + 13, b - 50 - up, 7, 17, NAVY.mid); px(p, x + 17, b - 50 - up, 2, 17, NAVY.light); px(p, x + 9, b - 54 - up, 15, 5, '#151022'); px(p, x + 10, b - 53 - up, 13, 3, NAVY.light); px(p, x + 10, b - 51 - up, 13, 1, '#ffd86b');
    disc(p, x + 41, b - 38 - up, 6, '#7a4a18'); disc(p, x + 41, b - 39 - up, 5, '#d0912f'); disc(p, x + 43, b - 41 - up, 2, '#fff0a8'); px(p, x + 35, b - 38 - up, 13, 3, '#b8791f');
    px(p, x + 53, b - 42 - up, 3, 7, '#d0912f'); px(p, x + 52, b - 43 - up, 5, 2, '#fff0a8');       // the whistle
    wreathArt(p, x + 13, b - 25); px(p, x + 1, b - 33, 5, 7, '#151022'); px(p, x + 2, b - 32, 3, 5, '#fff3c4');
    for (const i of [66, 80]) { px(p, x + i, b - 42, 9, 10, '#ffb84a'); px(p, x + i + 1, b - 41, 7, 5, '#ffe49a'); }
    const swing = Math.sin(turn) * 4, rise = Math.cos(turn) * 3;
    wheel(p, x + 17, b - 4, 4, turn); for (const i of [36, 54, 74]) wheel(p, x + i, b - 7, 8, turn);
    limb(p, x + 36 + swing, b - 7 + rise, x + 74 + swing, b - 7 + rise, 2, '#c3cbe0'); limb(p, x + 14, b - 13, x + 36 + swing, b - 7 + rise, 1, '#e6ecfa');
    glow(p, x + 2, b - 29, 26, '#ffd27a', .5); glow(p, x + 78, b - 37, 16, '#ff9a3c', .4);
    if (p.glows || p === g) smoke(p, x + 16, b - 56 - up, 1.5, 1, time * (running ? 3 : 1), 3);
  }
  const FACES_IN = ['#e0a57c', '#7a4a34', '#f0c4a0', '#c98d62', '#a86c48'], COATS = ['#3f86a8', '#d2433f', '#4fa36b', '#ffc75c', '#8a5a7c'];
  function coach(p, x, b, n) {                            // 78 wide: cream above, red below, six warm windows
    px(p, x, b - 41, 78, 32, WOOD.line); px(p, x + 1, b - 40, 76, 17, '#ecdcc0'); px(p, x + 1, b - 40, 76, 2, '#b9a386'); px(p, x + 1, b - 23, 76, 13, LIVERY.mid); px(p, x + 1, b - 23, 76, 1, '#ffd86b'); px(p, x + 1, b - 13, 76, 1, '#ffd86b'); px(p, x + 1, b - 12, 76, 2, LIVERY.dark);
    for (let i = 6; i < 76; i += 6) px(p, x + i, b - 21, 1, 7, LIVERY.dark);
    for (let i = 0; i < 6; i++) {
      const l = x + 5 + i * 12; px(p, l - 1, b - 37, 10, 12, WOOD.line); px(p, l, b - 36, 8, 10, '#ffb84a'); px(p, l, b - 36, 8, 4, '#ffdf8f');
      const who = (i * 3 + n * 2) % 7; if (who < 5) { px(p, l + 2, b - 32, 4, 4, FACES_IN[who]); px(p, l + 2, b - 34, 4, 2, COATS[(who + 2) % 5]); px(p, l + 1, b - 28, 6, 2, COATS[who]); } else if (who === 5) giftArt(p, l + 1, b - 26, 6, 5, '#d2433f', '#ffd86b');
      px(p, l, b - 36, 1, 10, '#d2433f'); px(p, l + 7, b - 36, 1, 10, '#d2433f');
    }
    px(p, x - 3, b - 45, 84, 5, NAVY.mid); px(p, x - 3, b - 41, 84, 1, NAVY.dark); frost(p, x - 3, b - 47, 84, 11 + n); px(p, x + 4, b - 10, 70, 3, NAVY.dark);
    px(p, x + 26, b - 22, 27, 8, LIVERY.dark); text(p, n ? 'POST' : 'SNOW', x + 28, b - 21, '#ffe49a');
  }
  function tender(p, x, b) { px(p, x, b - 31, 34, 22, WOOD.line); px(p, x + 1, b - 30, 32, 20, LIVERY.mid); px(p, x + 1, b - 30, 32, 2, LIVERY.light); px(p, x + 3, b - 26, 28, 1, '#ffd86b'); px(p, x + 3, b - 14, 28, 1, '#ffd86b'); px(p, x + 2, b - 11, 30, 3, NAVY.dark); sprite(p, POSTS[0].sign, { y: '#ffd86b', h: '#fff6cf', k: '#d0912f' }, x + 14, b - 24); }
  const heap = (p, x, b) => { for (let i = 0; i < 26; i++) { const dx = noise(i, 3) * 28, up = (1 - Math.abs(dx - 14) / 15) * 7; px(p, Math.round(x + 2 + dx), Math.round(b - 38 - noise(i, 4) * up), 4, 3, i % 3 ? '#231c34' : '#41395c'); } giftArt(p, x + 18, b - 41, 9, 7, '#4fa36b', '#ffd86b'); };
  const garlandOn = (p, x, b, w, time) => { for (let i = 0; i < w; i += 7) { const y = b - 43 + Math.round(Math.sin(i / w * Math.PI * 4) ** 2 * 3), c = BULBS[(i / 7) % 4], on = settings.calm || Math.sin(time * 2 + i) > -.75; px(p, x + i, y, 2, 2, on ? c : '#5a4a60'); if (on) glow(p, x + i, y, 5, c, .35); } };

  /* ---------- where it is ---------- */
  let at = 0, mode = 'stand', t = 0, speed = 0, puffed = 0, shut = false, running = false, table = 0, tableTo = 0;
  const gate = on => { if (shut !== on) { shut = on; World.crossing.set(on); if (on) Sound.play('tap'); } };
  return {
    LEFT, LINE, LENGTH, coach, wheel,
    get at() { return Math.round(at); }, get here() { return mode === 'stand'; }, get shut() { return shut; }, get mode() { return mode; }, get table() { return table; },
    reset() { at = 0; mode = 'stand'; t = 0; running = false; table = tableTo; if (shut) gate(false); },
    turnTable() { tableTo += Math.PI / 2; },
    leave() { if (mode === 'stand') { mode = 'ready'; t = 0; } },
    update(dt, clear, roams) {                            // clear: nobody is on the crossing; roams: it comes and goes by itself
      t += dt; const turn = tableTo - table; table = settings.calm ? tableTo : table + Math.sign(turn) * Math.min(Math.abs(turn), dt * 1.3);
      if (mode === 'stand' && roams && t > 40 && !settings.calm) this.leave();
      if (mode === 'ready' && clear) { gate(true); if (t > .9) { mode = 'leave'; t = speed = 0; Sound.play('toot', 1); } }
      if (mode === 'leave') { speed = Math.min(170, speed + dt * 34); at -= speed * dt; if (settings.calm || at < GONE) { at = GONE; mode = 'away'; t = 0; gate(false); } }
      if (mode === 'away' && t > 14) { if (settings.calm) this.reset(); else { mode = 'come'; at = COMING; Sound.play('toot', 0); } }
      if (mode === 'come') { at -= Math.max(5, Math.min(150, at * .75)) * dt; if (at < 1) { at = 0; mode = 'stand'; t = 0; } }
      running = mode === 'leave' || mode === 'come';
      if (running && Math.abs(at - puffed) > 34) { puffed = at; if (at > -600 && at < 400) Sound.play('chuff'); }
    },
    furnish({ objects, canvasOf, lights }) {              // four cars, each its own object so people can stand between them and you
      const car = (dx, w, body, top, deep) => {
        const art = canvasOf(w + 12, 62), p = art.getContext('2d'); p.translate(6, 58); body(p, 0, 0);
        objects.push({ y: LINE, art, deep, flat: true, train: true, w: w + 60, h: 122, top: LINE - 116, artTop: LINE - 58, get x() { return LEFT + dx - 30 + Train.at; }, get artX() { return LEFT + dx - 6 + Train.at; },
          draw(_, time) { const x = LEFT + dx + Train.at; g.globalAlpha *= .4; rect(g, x, LINE - 1, w, 3, '#141c40'); g.globalAlpha /= .4; g.drawImage(art, x - 6, LINE - 58); top(g, x, LINE, time, -Train.at / 8); }, gone: () => mode === 'away' });
      };
      for (const [dx, r, up] of [[4, 44, 16], [176, 58, 24], [259, 58, 24]]) lights.push({ get x() { return LEFT + dx + Train.at; }, y: LINE + 6, up, r, level: () => mode === 'away' ? 0 : 1 });      // its lamp and its windows travel with it
      car(0, 94, engineBody, engineTop, 14);
      car(98, 34, tender, (p, x, b, time, turn) => { heap(p, x, b); for (const i of [9, 25]) wheel(p, x + i, b - 4, 4, turn); }, 15);
      for (const n of [0, 1]) car(137 + n * 83, 78, (p, x, b) => coach(p, x, b, n), (p, x, b, time, turn) => { for (const i of [10, 21, 57, 68]) wheel(p, x + i, b - 4, 4, turn); garlandOn(p, x, b, 78, time); for (const i of [14, 38, 62]) glow(p, x + i, b - 31, 17, '#ff9a3c', .3); }, 17);
    },
  };
})();

/* ---------- Dot, the little plough engine: a solid model, so she can turn on her table ---------- */
const dotFrames = {};
function dotModel(yaw, bridge) {
  const step = ((Math.round(yaw / (Math.PI * 2) * 32) % 32) + 32) % 32, NAVY = ['#141c3a', '#26345e', '#3f5590', '#7f98cc'], TEALS = ['#123f46', '#1f6a70', '#36989a', '#8fe0d8'], REDS = ['#5c1a30', '#96293c', '#d2433f', '#ff9a86'], { box } = Solid;
  return dotFrames[[step, bridge]] ||= (() => {
    const wheels = [-7, 1, 8].flatMap(z => [-1, 1].map(s => [[s * 5, 4, z], [s * 6, 4, z], 3.4, 3.2, REDS])), u = bridge ? 3 : 0, up = ([a, b, ...rest]) => [[a[0], a[1] + u, a[2]], [b[0], b[1] + u, b[2]], ...rest];
    const faces = [...box([-5, 4, -12], [5, 7, 13], NAVY), ...box([-5.4, 7, -13], [5.4, 13, -4], TEALS), ...box([-5.4, 13, -13], [-4, 19, -4], TEALS), ...box([4, 13, -13], [5.4, 19, -4], TEALS), ...box([-5.4, 13, -5], [5.4, 19, -4], ['#d98a2f', '#ffb84a', '#ffdf8f', '#fff6cf']), ...box([-3.6, 14, -13.8], [3.6, 18, -13.2], ['#d98a2f', '#ffb84a', '#ffdf8f', '#fff6cf']), ...box([-6.6, 19, -14], [6.6, 21, -3], ['#86a7d0', '#b4cee6', '#dcebf5', '#ffffff']),
      [[[0, 1, 20], [-8, 1, 12], [-8, 9, 12], [0, 9, 18]], REDS], [[[0, 1, 20], [8, 1, 12], [8, 9, 12], [0, 9, 18]], REDS], [[[0, 9, 18], [-8, 9, 12], [8, 9, 12]], WHITE]].map(([c, t]) => [c.map(([x, y, z]) => [x, y + u, z]), t]);
    const parts = [...wheels, [[0, 11.4, -4], [0, 11.4, 11], 4.6, 4.6, TEALS], [[0, 11.4, 1], [0, 11.4, 2], 4.8, 4.8, GOLD], [[0, 15, 7], [0, 21, 7], 1.6, 1.6, NAVY], [[0, 21, 7], [0, 22, 7], 2.4, 2.6, GOLD], [[0, 15.6, 1], [0, 16.4, 1], 2, 1.8, GOLD], [[0, 12, 12], [0, 12, 13], 1.8, 1.6, ['#ffd86b', '#fff0a8', '#ffffff', '#ffffff']]].map(up);
    if (bridge) faces.push(...box([-7, 0, -27], [7, 2.6, 27], TIMBER), ...box([-5.4, 2.6, -27], [-4.4, 3.4, 27], IRON), ...box([4.4, 2.6, -27], [5.4, 3.4, 27], IRON));
    return Solid.paint(parts, { yaw: step / 32 * Math.PI * 2, size: 1.15, half: 34, top: 40, low: 26, rise: .62, faces });
  })();
}
const drawDot = (p, x, y, yaw, bridge = false) => p.drawImage(dotModel(yaw, bridge), Math.round(x) - 34, Math.round(y) - 40);

/* ---------- station furniture ---------- */
Object.assign(DEEP, { wagon: 17, trolley: 7, buffer: 5, timetable: 3, lost: 9, trunk: 7 });
const suitcase = (p, x, b, w, h, c) => { px(p, x, b - h, w, h, WOOD.line); px(p, x + 1, b - h + 1, w - 2, h - 2, c); px(p, x + 1, b - h + 1, w - 2, 1, 'rgba(255,255,255,.4)'); for (const i of [2, w - 4]) px(p, x + i, b - h + 1, 2, h - 2, 'rgba(40,20,30,.4)'); px(p, x + (w >> 1) - 2, b - h - 1, 4, 1, WOOD.line); px(p, x + (w >> 1) - 1, b - (h >> 1) - 1, 2, 2, '#ffd86b'); };
Object.assign(PROPS, {
  wagon: [28, 38, [-27, 16, 55, 18], (p, x, b, n) => {
    const [dark, mid, light] = POSTS[n % 4].c; px(p, x - 26, b - 30, 53, 22, WOOD.line); px(p, x - 25, b - 29, 51, 20, mid); px(p, x - 25, b - 29, 51, 2, light); for (let i = -20; i < 26; i += 6) { px(p, x + i, b - 27, 1, 18, dark); px(p, x + i + 1, b - 27, 1, 18, light); }
    px(p, x - 9, b - 29, 19, 20, dark); limb(p, x - 8, b - 10, x + 8, b - 27, 1, light); px(p, x - 26, b - 11, 53, 3, '#1c2748'); postSign(p, x, b - 19, n % 4, 6); px(p, x - 28, b - 33, 57, 4, '#2b3a68'); snowLine(p, x - 28, b - 35, 57); px(p, x - 26, b - 36, 53, 1, SNOW.hi);
    for (const i of [-17, 17]) Train.wheel(p, x + i, b - 5, 5, n);
  }, { label: 'Knock', says: ['"Occupied!" says a parcel.', 'Someone inside is singing. In moose.', 'It smells of cheese and secrets.', 'Knock knock. "Who is there?" Good question.'] }],
  trolley: [17, 27, [-16, 6, 33, 7], (p, x, b) => { px(p, x - 16, b - 7, 32, 3, WOOD.line); px(p, x - 15, b - 7, 30, 1, WOOD.light); px(p, x + 14, b - 20, 2, 14, '#8b93ab'); for (const i of [-10, 9]) { disc(p, x + i, b - 3, 3, WOOD.line); disc(p, x + i, b - 3, 1, '#ffd86b'); } suitcase(p, x - 15, b - 7, 15, 9, '#a8434a'); suitcase(p, x + 1, b - 7, 13, 8, '#3f7a86'); suitcase(p, x - 11, b - 16, 18, 7, '#c98a52'); suitcase(p, x - 6, b - 23, 9, 5, '#5f8a4a'); }, { label: 'Listen', says: 'One suitcase is ticking. Alarm clock. Hopefully.' }],
  trunk: [12, 17, [-11, 6, 23, 7], (p, x, b) => { px(p, x - 11, b - 13, 23, 13, WOOD.line); px(p, x - 10, b - 12, 21, 11, '#6b4366'); px(p, x - 10, b - 12, 21, 4, '#8a5a7c'); for (const i of [-8, 6]) px(p, x + i, b - 13, 3, 13, '#d0912f'); px(p, x - 2, b - 9, 5, 4, '#ffd86b'); px(p, x, b - 8, 1, 2, WOOD.line); snowLine(p, x - 11, b - 15, 23); }, { label: 'Peek', says: 'Snoring. Ticket says: "One penguin, first class."' }],
  buffer: [14, 20, [-13, 5, 27, 6], (p, x, b) => { for (const i of [-10, 8]) { px(p, x + i, b - 17, 3, 17, WOOD.dark); px(p, x + i + 2, b - 17, 1, 17, WOOD.light); } for (let i = 0; i < 27; i++) px(p, x - 13 + i, b - 15, 1, 6, (i >> 2) % 2 ? '#d2433f' : '#f7efe2'); px(p, x - 13, b - 9, 27, 1, WOOD.line); disc(p, x, b - 12, 3, WOOD.line); disc(p, x, b - 12, 2, '#ff5f52'); snowLine(p, x - 14, b - 17, 28); }],
  timetable: [19, 39, [-17, 4, 35, 5], (p, x, b) => {
    for (const i of [-16, 14]) px(p, x + i, b - 34, 3, 34, '#26314f'); px(p, x - 19, b - 37, 39, 26, '#0f1530'); px(p, x - 18, b - 36, 37, 24, '#1c2748'); px(p, x - 18, b - 36, 37, 6, '#a4303c'); for (let i = 0; i < 5; i++) px(p, x - 13 + i * 6, b - 34, 4, 2, '#ffe49a');
    for (let r = 0; r < 4; r++) { for (const [i, w] of [[-16, 7], [-6, 10 - r % 2 * 3], [9, 6]]) px(p, x + i, b - 28 + r * 4, w, 2, r === 1 && i > 5 ? '#ff8a6a' : '#ffc75c'); } snowLine(p, x - 20, b - 39, 41);
  }, { label: 'Read', act: 'times' }],
  lost: [17, 24, [-16, 7, 33, 8], (p, x, b) => { crateArt(p, x - 16, b - 10, 33, 10); px(p, x - 12, b - 8, 25, 6, '#fffaf0'); for (let i = 0; i < 6; i++) px(p, x - 10 + i * 4, b - 6, 3, 2, '#a8323f'); limb(p, x - 10, b - 11, x - 13, b - 23, 1, '#8b93ab'); for (let j = 0; j < 6; j++) px(p, x - 14 - (j >> 1), b - 23 + j, 4 + j, 1, '#3f86a8'); for (const [i, c] of [[-5, '#d2433f'], [0, '#4fa36b'], [5, '#ffc75c']]) { px(p, x + i, b - 15, 4, 5, c); px(p, x + i + 4, b - 13, 1, 2, c); px(p, x + i, b - 11, 4, 1, '#fffaf0'); } px(p, x + 10, b - 15, 5, 4, '#f7efe2'); px(p, x + 10, b - 11, 6, 1, '#c3cbe0'); }, { label: 'Rummage', says: 'Forty left mittens. The right ones got away.' }],
  watertower: [20, 68, [-15, 10, 31, 11], (p, x, b) => {
    for (const i of [-14, -5, 4, 12]) { px(p, x + i, b - 34, 3, 34, WOOD.dark); px(p, x + i + 2, b - 34, 1, 34, WOOD.light); } limb(p, x - 13, b - 4, x + 13, b - 30, 1, WOOD.mid); limb(p, x + 13, b - 4, x - 13, b - 30, 1, WOOD.mid);
    px(p, x - 18, b - 36, 37, 3, WOOD.line); px(p, x - 16, b - 58, 33, 23, WOOD.line); for (let i = 0; i < 31; i++) { const t = i / 30; px(p, x - 15 + i, b - 57, 1, 21, i % 5 === 0 ? WOOD.dark : t > .55 && t < .85 ? WOOD.light : t < .2 ? WOOD.dark : WOOD.mid); } for (const y of [53, 42]) px(p, x - 16, b - y, 33, 2, '#8b93ab');
    for (let j = 0; j < 9; j++) px(p, x - 18 + j * 2, b - 58 - j, 37 - j * 4, 1, j > 6 ? SNOW.hi : j % 3 ? SNOW.light : SNOW.hi); px(p, x - 18, b - 58, 37, 2, SNOW.mid); for (const [i, h] of [[-14, 9], [-10, 5], [2, 6], [9, 11], [12, 7]]) { px(p, x + i, b - 34, 2, h, '#9cc9e6'); px(p, x + i, b - 34, 1, h, '#e8f7ff'); }
    px(p, x + 17, b - 40, 10, 2, '#8b93ab'); px(p, x + 25, b - 40, 2, 9, '#8b93ab');
  }, { label: 'Look', says: 'The water froze in 1911. The tea was very late.' }],
  clockpost: [9, 46, [-3, 3, 6, 4], (p, x, b) => { px(p, x - 1, b - 30, 3, 30, '#26314f'); px(p, x + 1, b - 30, 1, 30, '#4a5a8c'); px(p, x - 4, b - 3, 9, 3, '#26314f'); disc(p, x, b - 37, 8, '#26314f'); disc(p, x, b - 37, 6, '#fff3c4'); for (let i = 0; i < 12; i += 3) px(p, Math.round(x + Math.sin(i * .5236) * 5), Math.round(b - 37 - Math.cos(i * .5236) * 5), 1, 1, WOOD.line); limb(p, x, b - 37, x, b - 41, 1, WOOD.line); limb(p, x, b - 37, x - 2, b - 38, 1, '#a8323f'); px(p, x - 5, b - 46, 11, 2, SNOW.hi); px(p, x - 3, b - 47, 7, 1, SNOW.hi); }, { label: 'Look', says: 'Station time: nearly.' }],
  casetree: [24, 74, [-20, 9, 41, 10], (p, x, b) => {     // the Christmas tree of the station: forgotten luggage, stacked with care
    const colours = ['#a8434a', '#3f7a86', '#c98a52', '#5f8a4a', '#8a5a7c', '#4b6aa8']; let y = b, n = 0;
    for (const [wide, h, count] of [[42, 11, 3], [36, 10, 3], [30, 9, 2], [24, 9, 2], [18, 8, 2], [12, 7, 1], [8, 6, 1]]) { let l = x - (wide >> 1); for (let i = 0; i < count; i++) { const w = i === count - 1 ? x + (wide >> 1) - l : Math.round(wide / count + (noise(n, 5) - .5) * 5); suitcase(p, l, y, w, h, colours[n++ % 6]); l += w; } y -= h; px(p, x - (wide >> 1), y, 4 + n % 5, 2, SNOW.hi); }
    sprite(p, ['....s....', '....s....', '...sws...', 'ssswwwsss', '.swwwwws.', '..swwws..', '..ss.ss..', '.ss...ss.'], { s: '#ffc83c', w: '#fff3c4' }, x - 4, y - 9);
  }, { label: 'Admire', says: 'A tree of lost luggage. Someone wants their socks back.', bulbs: ([x, b]) => [[-19, -8], [-9, -13], [3, -8], [14, -14], [-14, -22], [0, -24], [10, -28], [-9, -34], [4, -39], [-5, -46], [3, -52]].map(([i, j]) => [x + i, b + j]) }],
});
HOMES.depot = { w: 124, h: 80, draw(p, x, b) {
  const r = cottage(p, x, b, { w: 124, wallH: 42, roofH: 36, walls: BRICK, style: 'stone', roof: SLATE, door: '#2f6350', shutter: '', dormer: false, seed: 9 }), cx = x + 62;
  for (const i of [33, 79]) { const v = { x: x + i, y: b - 29, w: 12, h: 11 }; pane(p, v, '', true); r.windows.push(v); }
  gable(p, cx, b - 41, 44, 25, CREAM, '', 4); disc(p, cx, b - 51, 9, WOOD.line); disc(p, cx, b - 51, 8, '#d0912f'); disc(p, cx, b - 51, 7, '#33406b');
  const w = textWidth('SNOWBELL'); px(p, cx - (w >> 1) - 4, b - 41, w + 8, 11, WOOD.line); px(p, cx - (w >> 1) - 3, b - 40, w + 6, 9, '#26457a'); text(p, 'SNOWBELL', cx - (w >> 1), b - 39, '#fff3dc');
  return { ...r, clock: [cx, b - 51, 6] };
} };
HOMES.signal = { w: 48, h: 78, draw(p, x, b) {              // tall and mostly window, so the signalman sees every track
  planks(p, x, b - 52, 48, 52, TEAL, 'plank'); planks(p, x, b - 22, 48, 22, BRICK, 'stone'); px(p, x - 1, b - 52, 1, 52, WOOD.line); px(p, x + 48, b - 52, 1, 52, WOOD.line); px(p, x - 3, b - 24, 54, 3, WOOD.line); snowLine(p, x - 3, b - 26, 54);
  snowRoof(p, x - 7, b - 49, 62, 24, { light: '#a35c62', mid: '#80424f', dark: '#5a2f42' }, .42, 6);
  const windows = [0, 1, 2].map(i => ({ x: x + 4 + i * 14, y: b - 44, w: 12, h: 14 })); windows.forEach(v => pane(p, v)); bigDoor(p, x + 13, b, 12, 19, '#2f6350', false);
  for (let i = 0; i < 4; i++) { px(p, x + 28 + i * 4, b - 15, 2, 12, ['#d2433f', '#ffd86b', '#4fa36b', '#67d6ff'][i]); px(p, x + 28 + i * 4, b - 17, 2, 2, '#fffaf0'); } px(p, x + 26, b - 4, 18, 3, WOOD.line);
  return { windows, bulbs: garland(x - 2, b - 47, 52, 2), shape: { wall: 52, roof: 24, hip: true, walls: TEAL, style: 'plank', tiles: { light: '#a35c62', mid: '#80424f', dark: '#5a2f42' }, seed: 6 } };
} };
POSTS.forEach((post, i) => { HOMES['shed' + i] = { w: 60, h: 64, draw(p, x, b) {      // a mail shed: its door is open and its sign tells you whose letters it wants
  const [dark, mid, light] = post.c, walls = { light, mid, dark }, cx = x + 30;
  planks(p, x, b - 36, 60, 36, walls, 'plank'); gable(p, cx, b - 35, 60, 27, walls, 'plank', i + 2); px(p, x - 1, b - 36, 1, 36, WOOD.line); px(p, x + 60, b - 36, 1, 36, WOOD.line);
  px(p, cx - 18, b - 31, 36, 31, WOOD.line); px(p, cx - 16, b - 29, 32, 29, '#2a1626'); px(p, cx - 16, b - 12, 32, 12, '#5e2f24'); px(p, cx - 16, b - 6, 32, 6, '#a85a2c');
  for (const [l, h] of [[-15, 9], [-9, 5], [6, 6], [10, 10]]) giftArt(p, cx + l, b - 3, 6, h, ['#d2433f', '#4fa36b', '#3f86a8', '#ffc75c'][(l + 16) % 4], '#fffaf0'); px(p, cx - 1, b - 28, 2, 4, '#fff3c4');
  for (const s of [-19, 16]) px(p, cx + s, b - 32, 3, 32, '#f7efe2'); px(p, cx - 19, b - 33, 38, 3, '#f7efe2'); postSign(p, cx, b - 44, i, 9);
  return { windows: [], bulbs: garland(x + 2, b - 35, 55, 2), shape: { wall: 35, roof: 27, walls, style: 'plank', tiles: { light: '#6f7aa4', mid: '#525d8a', dark: '#3a4470' }, seed: i } };
} }; });

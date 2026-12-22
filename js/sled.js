'use strict';
// The sled run: an endless ride down the mountain, seen from behind the sled.
// The hill is a ribbon of short strips. Each has a bend and a slope, and is projected onto the screen every frame.
const Sled = (() => {
  const STRIP = 9, VIEW = 62, HALF = 62, DEEP = 78, EYE = 58, BACK = 74;                          // sizes in world units; the eye rides BACK behind the sled
  const HEARTS = 3, JUMP = .74, METRE = 11, START = 99;
  const ZONES = [
    { name: 'Pine Hill', sky: ['#101a42', '#24447a', '#4a7aa8'], snow: ['#a9c4e2', '#9ab7da'], edge: ['#6f91c4', '#6486ba'], fog: [74, 122, 168] },
    { name: 'Lantern Pass', sky: ['#1c1440', '#4a2f6e', '#b0607c'], snow: ['#c4b9df', '#b5a9d4'], edge: ['#8a7bb8', '#7f70ae'], fog: [150, 92, 128] },
    { name: 'Ice Hollow', sky: ['#07122f', '#0f3d5c', '#2f8a94'], snow: ['#a3dbe2', '#90cdd8'], edge: ['#4f9ab0', '#458ea6'], fog: [47, 138, 148] },
  ];
  const held = new Set();
  let run, drag = null, cache = new Map();

  /* ---------- the hill ---------- */
  const ease = (from, to, f) => from + (to - from) * f;
  function addStrip() {                                  // bends and slopes swell and fade, so the ribbon never kinks
    const { strips } = run, n = strips.length + run.first;
    if (n >= run.leg.end) { const long = 26 + Math.floor(Math.random() * 46), calmStart = n < 40; run.leg = { from: n, end: n + long, bend: calmStart ? 0 : (Math.random() * 2 - 1) * Math.min(.62, .3 + n / 2200), slope: calmStart ? -.06 : -.05 + (Math.random() * 2 - 1) * .26 }; }
    const { from, end, bend, slope } = run.leg, swell = Math.sin((n - from) / (end - from) * Math.PI);
    const last = strips[strips.length - 1];
    strips.push({ n, bend: bend * swell, y: (last?.y || 0) + slope * swell * STRIP - .03 * STRIP, items: [], sides: [] });
    dress(strips[strips.length - 1]);
    if (n > 34 && n >= run.nextSet) placeSet(n);
    const waiting = run.queue; run.queue = []; for (const [at, item] of waiting) at <= n ? strips[strips.length - 1].items.push(item) : run.queue.push([at, item]);
  }
  const zoneAt = n => ZONES[Math.floor(n * STRIP / METRE / 450) % ZONES.length];
  function dress(s) {                                    // what stands beside the hill
    const zone = ZONES.indexOf(zoneAt(s.n));
    for (const side of [-1, 1]) {
      if (Math.random() < .62) s.sides.push({ kind: zone === 2 && Math.random() < .5 ? 'shard' : 'pine', u: side * (HALF + 26 + Math.random() * 150), size: Math.floor(Math.random() * 3), hue: Math.floor(Math.random() * 3) });
      if (zone === 1 && s.n % 9 === 0) s.sides.push({ kind: 'lantern', u: side * (HALF + 9) });
      if (zone !== 1 && s.n % 16 === 0) s.sides.push({ kind: 'pole', u: side * (HALF + 7) });
      if (s.n % 97 === 60 && side > 0) s.sides.push({ kind: 'cabin', u: (Math.random() < .5 ? -1 : 1) * (HALF + 62) });
      if (Math.random() < .018) s.sides.push({ kind: 'watcher', u: side * (HALF + 14), look: ['kidA', 'kidB', 'ranger', 'singerA'][Math.floor(Math.random() * 4)] });
    }
    if ((s.n === 30 || s.n > 30 && zoneAt(s.n) !== zoneAt(s.n - 1))) s.arch = zoneAt(s.n).name;
  }
  // Little scenes, each with a clear way through. u is across the hill, from -1 to 1.
  const SETS = [
    put => { const gap = Math.random() * 1.3 - .65; for (const u of [-.8, -.3, .2, .7]) if (Math.abs(u - gap) > .36) put(0, Math.random() < .6 ? 'tree' : 'rock', u); trail(put, gap, 0, 5); },                        // find the gap
    put => { put(0, 'log', 0); for (let i = 0; i < 4; i++) put(i - 1, 'bell', 0, 20 + Math.sin(i) * 6); },                                                                      // jump the fallen trunk
    put => { const u = Math.random() * 1 - .5; put(0, 'ramp', u); for (let i = 0; i < 6; i++) put(4 + i * 2, 'bell', u, 30 + Math.sin(i / 5 * Math.PI) * 22); put(9, 'rock', u); put(9, 'tree', u > 0 ? -.6 : .6); },   // fly
    put => { const s = Math.random() < .5 ? -1 : 1; for (let i = 0; i < 12; i++) put(i * 2, 'bell', Math.sin(i * .5) * .6 * s); put(6, 'rock', -.75 * s); put(17, 'rock', .75 * s); },                                       // swing along the bells
    put => { const s = Math.random() < .5 ? -1 : 1; put(0, 'snowman', -.55 * s); put(0, 'snowman', 0); put(8, 'snowman', .55 * s); put(8, 'snowman', .1 * s); trail(put, .6 * s, -1, 4); trail(put, -.55 * s, 7, 4); },    // bowl through snowmen or weave
    put => { const u = Math.random() * 1.2 - .6; put(0, 'ice', u); for (let i = 0; i < 5; i++) put(3 + i * 2, 'bell', u); },
    put => put(0, 'deer', Math.random() < .5 ? -1 : 1),                                                                                                                 // it trots across
    put => { const u = Math.random() < .5 ? -.62 : .62; put(0, 'drift', -u); put(0, 'drift', -u * .2); put(7, 'log', 0); trail(put, u, -2, 5); },
  ];
  const trail = (put, u, from, count) => { for (let i = 0; i < count; i++) put(from + i * 2, 'bell', u); };
  function placeSet(n) {
    let k; do k = Math.floor(Math.random() * SETS.length); while (k === run.lastSet); run.lastSet = k;
    const put = (d, kind, u, h = 0) => run.queue.push([n + 3 + d, { kind, u: u * (HALF - 9), h, dir: -Math.sign(u) }]);
    SETS[k](put);
    if (++run.sets % 9 === 0) put(22, run.hearts < HEARTS ? 'cocoa' : 'star', Math.random() - .5);
    run.nextSet = n + 28 + Math.max(4, 22 - run.sets * .4) + Math.floor(Math.random() * 6);
  }

  function start(intro = false) {                        // intro: the ride that begins a new game. No hearts to lose, and it ends in the air above the village
    held.clear(); drag = null; cache = new Map();
    run = { strips: [], first: 0, leg: { end: 0 }, queue: [], sets: 0, nextSet: 40, lastSet: -1, d: START, u: 0, vu: 0, lean: 0, h: 0, air: 0, jumped: 0, speed: 60, time: 0, bells: 0, combo: 0, hearts: HEARTS, safe: 0, boost: 0, shield: 0, shake: 0, line: '', lineUntil: 0, done: false, count: intro ? 0 : 3, intro, fell: 0, zone: ZONES[0], flakes: Array.from({ length: 46 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 1.3, z: Math.random() })) };
    while (run.strips.length < VIEW + 16) addStrip();
    if (intro) { run.speed = 170; run.nextSet = 48; speak('Nearly home, cat!'); Sound.play('launch'); } else Sound.play('chime', 0);
  }
  const STORM = 9, CLIFF = 15.5;                         // seconds into the intro
  function story(dt) {
    const t = run.time, line = [[3, 'Wheee!'], [STORM, 'What is that wind?'], [11.5, 'Why no brakes?!'], [13.8, 'HOLD ON!']][run.said || 0]; if (line && t > line[0]) { run.said = (run.said || 0) + 1; speak(line[1]); if (line[0] === STORM) Sound.play('inhale'); }
    if (t > STORM && !settings.calm) run.shake = Math.max(run.shake, (t - STORM) * .06);
    if (!run.fell && t > CLIFF) { run.fell = t; run.air = run.airTime = 2.6; run.top = 78; speak('WAAAAAAH!'); Sound.play('launch'); Sound.play('meow'); }
    if (run.fell && t > run.fell + 1.9) { run.done = true; held.clear(); Game.crash(run.bells); }
  }
  function speak(s) { run.line = s; run.lineUntil = now + 1.2; }
  const metres = () => Math.floor((run.d - START) / METRE);
  function jump(big) {
    if (run.air > 0 || run.done || run.count > 0) return;
    run.air = run.airTime = big ? 1.35 : JUMP; run.top = big ? 62 : 27; Sound.play('pop'); if (big) speak('Wheee!');
  }
  const heightNow = () => run.air > 0 ? Math.sin((1 - run.air / run.airTime) * Math.PI) * run.top : 0;

  function update(dt) {
    if (run.done) return;
    if (run.count > 0) {
      const before = Math.ceil(run.count); run.count -= dt * 1.5;
      if (run.count <= 0) { Sound.play('jingle'); speak('Hold on, cat!'); } else if (Math.ceil(run.count) < before) Sound.play('chime', 0);
      return;
    }
    run.time += dt; run.safe -= dt; run.boost -= dt; run.shield -= dt; run.shake = Math.max(0, run.shake - dt * 3);
    const top = Math.min(400, 175 + run.time * 1.6) * (settings.calm ? .7 : 1) + (run.boost > 0 ? 90 : 0);                              // faster and faster
    run.speed += (top - run.speed) * (1 - Math.exp(-dt * (run.boost > 0 ? 4 : 1.1)));
    let steer = (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
    if (!steer && drag) steer = Math.max(-1, Math.min(1, (drag.want - run.u) / 13));
    const here = strip(run.d), grip = run.air > 0 ? 3.5 : 9;
    run.vu += (steer * 118 - run.vu) * (1 - Math.exp(-dt * grip));
    run.u += (run.vu - here.bend * run.speed * .09 * (run.air > 0 ? 0 : 1)) * dt;                                                      // bends push you outwards
    run.lean += (steer - run.lean) * (1 - Math.exp(-dt * 10));
    if (Math.abs(run.u) > HALF - 4) { run.u = Math.sign(run.u) * (HALF - 4); run.vu *= -.35; run.speed *= 1 - dt * 1.6; if (run.air <= 0 && !settings.calm) spray(3); }
    if (run.intro) { story(dt); if (run.done) return; }
    const before = run.d; run.d += run.speed * dt;
    if (run.air > 0) { run.air -= dt; if (run.air <= 0) { run.air = 0; Sound.play('crunch'); spray(12); run.shake = .4; } }
    else if (!settings.calm && Math.abs(run.vu) > 55) spray(1);
    run.h = heightNow();
    while (run.first * STRIP < run.d - BACK - STRIP * 2) { run.strips.shift(); run.first++; addStrip(); }
    const zone = zoneAt(run.d / STRIP); if (zone !== run.zone) { run.zone = zone; speak(`${zone.name}!`); Sound.play('star'); }
    for (let n = Math.floor((before - 6) / STRIP); n <= Math.floor((run.d + 26) / STRIP); n++) for (const t of run.strips[n - run.first]?.items || []) touch(t, n * STRIP, before);
    for (const s of run.strips) for (const t of s.items) if (t.kind === 'deer' && s.n * STRIP - run.d < 330 && s.n * STRIP > run.d - 20) t.u += t.dir * 34 * dt;
    for (const f of run.flakes) { f.z -= run.speed * dt / 420; if (f.z < .04) { f.z = 1; f.x = Math.random() * 2 - 1; f.y = Math.random() * 1.3; } }
  }
  const WIDTH = { bell: 15, cocoa: 15, star: 15, ramp: 19, ice: 20, tree: 11, rock: 13, snowman: 13, log: 99, deer: 14, drift: 18 }, TALL = { tree: 60, snowman: 24, deer: 26, rock: 12, log: 10, drift: 13 };
  function touch(t, d, before) {
    if (t.gone || d > run.d + 5 || d < before - 5) return;
    const near = Math.abs(t.u - run.u) < WIDTH[t.kind];
    if (!near) return;
    if (t.kind === 'bell') { if (Math.abs(t.h - run.h) > 24) return; t.gone = true; run.bells++; run.combo++; Sound.play('chime', run.combo % 9); twinkle(); return; }
    if (t.kind === 'cocoa') { t.gone = true; run.hearts = Math.min(HEARTS, run.hearts + 1); speak('Cocoa! Yum'); Sound.play('light'); return twinkle(); }
    if (t.kind === 'star') { t.gone = true; run.shield = 5; speak('Star power!'); Sound.play('star'); return twinkle(); }
    if (t.kind === 'ramp') { if (run.air <= 0) jump(true); return; }
    if (t.kind === 'ice') { if (run.air <= 0 && run.boost <= 0) { run.boost = 1.2; Sound.play('launch'); } return; }
    if (run.h > TALL[t.kind] || run.safe > 0) return;
    if (t.kind === 'snowman' && (run.boost > 0 || run.shield > 0)) { t.gone = true; run.bells += 2; speak('Strike! +2'); Sound.play('boom'); return spray(18); }
    if (run.shield > 0) { t.gone = true; Sound.play('boom'); return spray(18); }
    if (t.kind === 'drift') { run.speed *= .55; t.gone = true; run.combo = 0; Sound.play('crunch'); speak('Pfff!'); return spray(20); }
    if (!run.intro) run.hearts--; run.combo = 0; run.safe = 1.6; run.speed = 70; run.boost = 0; run.shake = 1; t.gone = t.kind !== 'log'; Sound.play('boom'); spray(20);
    if (run.hearts > 0) return speak(['Oof!', 'Meow!!', 'My hat!'][Math.floor(Math.random() * 3)]);
    run.done = true; run.record = Game.finishRun(run.bells, metres()); Sound.play('powerdown'); open('sled', 'again');
    document.getElementById('say').textContent = `You rode ${metres()} metres and found ${run.bells} bells`;
  }
  const riderY = () => Math.round(H * (W > H ? .84 : .76));
  const scaleNow = () => riderScale();
  function spray(n) { const s = scaleNow(), [x, y] = [riderX(), riderY() - run.h * s]; for (let i = 0; i < n; i++) sparks.push({ x: x + (Math.random() - .5) * 26 * s, y, vx: (Math.random() - .5) * 110 - run.vu * .4, vy: -15 - Math.random() * 60, drag: 1.5, grav: 190, life: .3 + Math.random() * .3, c: i % 2 ? '#ffffff' : '#cfe3f4', size: 1 + i % 2 }); }
  function twinkle() { const s = scaleNow(); for (let i = 0; i < 6; i++) sparks.push({ x: riderX() + (Math.random() - .5) * 26, y: riderY() - (run.h + 18) * s, vx: (Math.random() - .5) * 70, vy: -20 - Math.random() * 40, drag: 2, grav: 60, life: .5, c: '#ffe27d' }); }

  /* ---------- controls: steer with the keys, or drag; jump with up, space or a swipe ---------- */
  function quit() { Sound.play('select'); sparks.length = 0; held.clear(); if (run.intro) return Game.crash(run.bells); if (!run.done && run.bells) Game.finishEarly(run.bells); open('village'); }
  function key(e) {
    if (e.code === 'Escape') { if (!e.repeat) quit(); return true; }
    if (run.done) return false;
    if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) jump(); return true; }
    if (!/^(Arrow(Left|Right|Down)|KeyA|KeyD)$/.test(e.code)) return false;
    held.add(e.code); drag = null; e.preventDefault();
    return true;
  }
  function listen() {
    canvas.addEventListener('pointerdown', e => { if (screen === 'sled' && !run.done) drag = { x: e.clientX, y: e.clientY, from: run.u, want: run.u, at: now, moved: false }; });
    addEventListener('pointermove', e => {
      if (screen !== 'sled' || !drag) return;
      const dx = (e.clientX - drag.x) / css / scaleNow(), dy = (e.clientY - drag.y) / css;
      if (dy < -16 && now - drag.at < .5) { jump(); drag.y = e.clientY; drag.at = -9; }
      drag.moved ||= Math.abs(dx) > 5; drag.want = Math.max(-HALF, Math.min(HALF, drag.from + dx * 1.25));
    });
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { if (screen === 'sled' && drag && !drag.moved && now - drag.at < .3) jump(); drag = null; });
    addEventListener('keyup', e => held.delete(e.code));
    addEventListener('blur', () => { held.clear(); drag = null; });
  }

  /* ---------- drawing ---------- */
  const lens = () => Math.min(W * 1.02, H * 1.15);
  const riderScale = () => lens() / (BACK + 60);
  const strip = d => run.strips[Math.max(0, Math.min(run.strips.length - 1, Math.floor(d / STRIP) - run.first))];
  let shiftNow = 0;
  const riderX = () => Math.round((W >> 1) + (run.u - shiftNow) * riderScale());
  function art(id, w, h, paint) {                        // painted once, big, then shrunk with distance
    if (!cache.has(id)) { const c = sketch(w, h); paint(c.getContext('2d')); cache.set(id, c); }
    return cache.get(id);
  }
  const PICTURES = {                                     // [width, height, painter]; the ground is the bottom edge. One art pixel is about .55 of a world unit
    pine: t => art('pine' + t.size, 64, 104 + t.size * 14, p => pine(p, 32, 103 + t.size * 14, 98 + t.size * 14, PINE_NEAR, SNOW.light)),
    tree: () => art('tree', 46, 66, p => { pine(p, 23, 65, 60, { dark: '#14464a', mid: '#1f6458', light: '#2f8a6a', trunk: '#5b3128' }, SNOW.hi); outline(p.canvas, '#0f1c33'); }),
    rock: () => art('rock', 48, 28, p => { disc(p, 24, 18, 21, WOOD.line, .72); disc(p, 24, 17, 19, STONE.dark, .7); disc(p, 26, 15, 15, STONE.mid, .66); disc(p, 29, 12, 9, STONE.light, .6); disc(p, 25, 6, 13, SNOW.light, .34); disc(p, 27, 5, 10, SNOW.hi, .3); p.clearRect(0, 27, 48, 1); }),
    log: () => art('log', 226, 24, p => { rect(p, 0, 4, 226, 20, WOOD.line); rect(p, 1, 5, 224, 18, WOOD.dark); rect(p, 1, 7, 224, 8, WOOD.mid); rect(p, 1, 8, 224, 2, WOOD.light); for (let i = 8; i < 220; i += 19) rect(p, i, 12 + i % 5, 9, 1, WOOD.line); for (let i = 0; i < 226; i++) rect(p, i, 4 - noise(i >> 3, 2) * 4, 1, 4, SNOW.hi); for (const i of [60, 170]) { rect(p, i, 0, 6, 10, WOOD.dark); } for (const x of [1, 213]) { disc(p, x + 5, 14, 9, '#e0ad72'); disc(p, x + 5, 14, 5, WOOD.light); disc(p, x + 5, 14, 2, WOOD.mid); } }),
    snowman: () => art('snowman', 42, 60, p => { p.scale(1.4, 1.4); p.imageSmoothingEnabled = false; snowman(p, 15, 41); }),
    deer: t => { const k = Math.floor(now * 12) % 8; return art('deer' + k + t.dir, 52, 52, p => deer(p, 26, 46, { yaw: t.dir < 0 ? Math.PI - .3 : .3, pose: 'run', k, size: 1.1 })); },
    drift: () => art('drift', 66, 26, p => { for (const [x, r] of [[16, 14], [48, 15], [32, 19]]) { disc(p, x, 25, r, SNOW.mid, .9); disc(p, x + 1, 24, r - 3, SNOW.light, .85); disc(p, x + 3, 21, r - 7, SNOW.hi, .7); } p.clearRect(0, 25, 66, 1); }),
    bell: () => { const f = settings.calm ? 0 : Math.floor(now * 7) % 4, w = [18, 14, 8, 14][f]; return art('bell' + f, 22, 22, p => { p.imageSmoothingEnabled = false; const s = sketch(9, 9); bellIcon(s.getContext('2d'), 0, 1); outline(s, '#5b3128'); p.drawImage(s, 0, 0, 9, 9, 11 - w / 2, 1, w, 20); }); },
    cocoa: () => art('cocoa', 28, 32, p => { rect(p, 3, 9, 19, 21, WOOD.line); rect(p, 4, 10, 17, 19, '#d2433f'); rect(p, 16, 10, 5, 19, '#e8635a'); rect(p, 4, 18, 17, 3, '#fffaf0'); rect(p, 22, 14, 5, 10, WOOD.line); rect(p, 22, 16, 3, 6, '#ffffff'); disc(p, 12, 8, 9, '#fffaf0', .5); }),
    star: () => art('star', 30, 30, p => { p.scale(3, 3); sprite(p, ['....s....', '...sss...', '.sssssss.', '..sssss..', '..sssss..', '.ss...ss.'], { s: '#ffd86b' }, .5, 1); p.setTransform(1, 0, 0, 1, 0, 0); outline(p.canvas, '#5b3128'); }),
    shard: t => art('shard' + t.hue, 60, 84, p => { p.scale(3, 3); shards(p, 10, 27, [[-5, 13, 4], [5, 16, 5], [0, 25, 7]], GEM_HUES[t.hue]); }),
    lantern: () => art('post', 26, 86, p => { rect(p, 11, 16, 4, 70, '#1c2440'); rect(p, 14, 16, 1, 70, '#4a5a8c'); rect(p, 4, 0, 18, 20, '#1c2440'); rect(p, 6, 3, 14, 14, '#ffb84f'); rect(p, 9, 5, 8, 10, '#fff3c4'); rect(p, 2, 0, 22, 3, SNOW.hi); }),
    pole: () => art('pole', 10, 52, p => { for (let j = 0; j < 52; j++) rect(p, 3, j, 5, 1, (j / 7 | 0) % 2 ? '#fffaf0' : '#d2433f'); rect(p, 2, 0, 7, 3, SNOW.hi); }),
    cabin: () => art('cabin', 190, 170, p => { p.imageSmoothingEnabled = false; const s = sketch(100, 90), q = s.getContext('2d'), v = HOMES.ranger.draw(q, 12, 86); v.windows.forEach(w => windowLit(q, w, 1)); p.drawImage(s, 0, 0, 190, 171); }),
    watcher: t => { const f = settings.calm ? 0 : Math.floor(now * 6) % 2; return art('w' + t.look + f, 40, 60, p => { p.imageSmoothingEnabled = false; figure(p, 20, 54, LOOKS[t.look], { pose: 'cheer', k: f, size: 1.7 }); }); },
  };
  const FLAT = new Set(['ramp', 'ice']), FLOATS = new Set(['bell', 'cocoa', 'star']);

  function backdrop() {
    const id = `sky${run.zone.name}${W}x${H}`, far = Math.round(H * .7);
    return art(id, W * 2, far, p => {
      const [a, b, c] = run.zone.sky.map(s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))), w = W * 2, line = Math.round(H * .4);
      for (let y = 0; y < far; y++) { const t = Math.min(1, y / line) * 2, i = Math.min(1, Math.floor(t)), f = t - i, [m, n] = i ? [b, c] : [a, b]; for (let k = 0; k < 4; k++) { const q = Math.floor((f + (bayer(k, y) - .5) * .16) * 9) / 9, mix = m.map((v, j) => Math.round(v + (n[j] - v) * Math.max(0, Math.min(1, q)))); p.fillStyle = `rgb(${mix})`; for (let x = k; x < w; x += 4) p.fillRect(x, y, 1, 1); } }
      for (let i = 0; i < W / 3; i++) rect(p, noise(i, 1) * w, noise(i, 2) * line * .8, 1, 1, i % 4 ? '#8fb0d6' : '#fff6d8');
      moon(p, Math.round(W * 1.25), Math.round(line * .4));
      for (let x = -30; x < w + 60; x += 58) mountain(p, x + noise(x, 4) * 26, line - 34 + Math.round(noise(x, 6) * 26), line + 14, 1.05);
      rect(p, 0, line + 14, w, far, mixed(run.zone.edge[0], run.zone.fog, .9));
      for (let x = 0; x < w; x += 7) pine(p, x + noise(x) * 4, line + 20 + noise(x, 2) * 4, 13 + noise(x, 3) * 10, PINE_FAR);
    });
  }
  const mixed = (hex, fog, f) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v + (fog[i] - v) * f))})`; };
  function quad(y0, l0, r0, y1, l1, r1, c) {             // rows between two edges
    g.fillStyle = c; const a = Math.max(0, Math.ceil(y0)), b = Math.min(H, Math.ceil(y1));
    for (let y = a; y < b; y++) { const f = (y - y0) / (y1 - y0 || 1), l = Math.round(l0 + (l1 - l0) * f), r = Math.round(r0 + (r1 - r0) * f); g.fillRect(l, y, Math.max(1, r - l), 1); }
  }

  function draw(time) {
    const { zone } = run, f = lens(), at = run.d - BACK, base = Math.floor(at / STRIP), mid = W >> 1, level = (d => { const i = d / STRIP, a = strip(Math.floor(i) * STRIP), b = strip((Math.floor(i) + 1) * STRIP); return ease(a.y, b.y, i - Math.floor(i)); });
    // project every strip: bends pile up with distance, slopes lift or drop the ground
    const ground = level(run.d), eyeY = ground + EYE, horizon = riderY() - EYE * f / (BACK + 60) + 0;
    let x = 0, dx = 0; const points = [], rider = Math.floor(run.d / STRIP), part = at / STRIP - base;
    const sway = run.u * .62;
    for (let i = 0; i <= VIEW; i++) {
      const s = run.strips[base + i - run.first]; if (!s) break;
      const z = Math.max(8, (i - part) * STRIP + 60), scale = f / z;
      points.push({ s, scale, cx: mid + (x - sway) * scale, y: horizon + (eyeY - (base + i <= rider ? ground : s.y)) * scale, z });          // level under the sled, so the nearest snow always fills the screen
      if (base + i >= rider) { x += dx; dx += s.bend * STRIP * .11; }
    }
    shiftNow = sway;
    const quake = settings.calm ? 0 : run.shake; g.save(); if (quake > 0) g.translate(Math.round((Math.random() - .5) * quake * 7), Math.round((Math.random() - .5) * quake * 5));
    const sky = backdrop(), pan = strip(run.d).bend; run.pan = (run.pan || 0) + pan * run.speed * frameTime * .12;
    const px = -((((run.pan % W) + W) % W) | 0); const farY = points[points.length - 1].y, wantY = farY - H * .4 - 20;
    run.skyY = (run.skyY ?? wantY) + (wantY - (run.skyY ?? wantY)) * Math.min(1, frameTime * 3); const top = Math.round(run.skyY);     // the skyline nods with the hill
    if (top > 0) rect(g, 0, 0, W, top, zone.sky[0]); g.drawImage(sky, px, top); rect(g, 0, Math.min(farY, H), W, H, mixed(zone.edge[0], zone.fog, .9));
    // far to near; a rise hides what is behind it because nearer strips are painted later
    for (let i = points.length - 2; i >= 0; i--) {
      const a = points[i + 1], b = points[i], fog = Math.min(.92, Math.max(0, (a.z - 170) / (VIEW * STRIP - 130))) ** 1.3, k = b.s.n >> 2 & 1, W0 = HALF * a.scale, W1 = HALF * b.scale;
      if (b.y > a.y) {
        quad(a.y, 0, W, b.y, 0, W, mixed(zone.edge[k], zone.fog, fog));
        quad(a.y, a.cx - W0 * 1.12, a.cx + W0 * 1.12, b.y, b.cx - W1 * 1.12, b.cx + W1 * 1.12, mixed(SNOW.hi, zone.fog, fog));      // banked edges
        quad(a.y, a.cx - W0, a.cx + W0, b.y, b.cx - W1, b.cx + W1, mixed(zone.snow[k], zone.fog, fog));
        for (const u of [-.72, -.2, .34, .81]) if ((b.s.n + Math.round(u * 9)) % 5 < 2) quad(a.y, a.cx + W0 * u, a.cx + W0 * (u + .035), b.y, b.cx + W1 * u, b.cx + W1 * (u + .035), mixed(zone.edge[0], zone.fog, Math.min(1, fog + .35)));   // grooves rushing by
      }
      for (const t of b.s.items) if (!t.gone && FLAT.has(t.kind)) {
        const l = b.cx + (t.u - 20) * b.scale, r = b.cx + (t.u + 20) * b.scale, c = points[Math.min(points.length - 1, i + 2)], l2 = c.cx + (t.u - 20) * c.scale, r2 = c.cx + (t.u + 20) * c.scale;
        if (t.kind === 'ice') { quad(c.y, l2, r2, b.y, l, r, '#6fc4e8'); quad((c.y + b.y) / 2 - b.scale, (l2 + l) / 2 + 6 * b.scale, (r2 + r) / 2 - 6 * b.scale, (c.y + b.y) / 2 + b.scale, (l2 + l) / 2 + 9 * b.scale, (r2 + r) / 2 - 9 * b.scale, '#e6f8ff'); }
        else { const lift = 13 * c.scale; quad(c.y - lift, l2, r2, b.y, l, r, WOOD.light); for (const q of [.25, .5, .75]) quad(ease(c.y - lift, b.y, q), ease(l2, l, q), ease(r2, r, q), ease(c.y - lift, b.y, q) + Math.max(1, b.scale), ease(l2, l, q), ease(r2, r, q), WOOD.dark); quad(c.y - lift, l2, r2, c.y - lift + 2 * b.scale, l2, r2, '#d2433f'); }
      }
      const things = [...b.s.sides, ...b.s.items.filter(t => !t.gone && !FLAT.has(t.kind))];
      if (b.s.arch) things.push({ kind: 'arch' });
      if (b.z > BACK + 48) things.forEach(t => thing(t, b, fog, zone));
      else run.near = i;
      if (b.s.n === rider) drawRider(time);
      if (b.z <= BACK + 48 && b.z > 26) things.forEach(t => thing(t, b, 0, zone));
    }
    drawSparks();
    for (const p of run.flakes) { const s = 1 / (p.z * 3 + .18), fx = mid + p.x * W * .5 * s, fy = H * (p.y - .35) * s * .8 + H * .3; if (fx > 0 && fx < W && fy > 0 && fy < H) { const long = settings.calm ? 1 : Math.max(1, Math.round(run.speed / 90 * s * .8)); rect(g, fx, fy, p.z < .35 ? 2 : 1, p.z < .35 ? long + 1 : 1, p.z < .5 ? '#ffffff' : '#c3d9ec'); } }
    if (run.boost > 0 && !settings.calm) for (let i = 0; i < 16; i++) { const a = noise(i, Math.floor(now * 20)) * 6.28, r = Math.min(W, H) * .52; limb(g, mid + Math.cos(a) * r, H * .5 + Math.sin(a) * r, mid + Math.cos(a) * r * 1.35, H * .5 + Math.sin(a) * r * 1.35, 1, '#e6f8ff'); }
    if (run.intro) drawStorm();
    g.restore();
    drawHud();
  }
  function drawStorm() {                                 // the gust that will blow the village out, and the white of the fall
    const t = run.time, k = Math.max(0, Math.min(1, (t - STORM) / 5)), white = run.fell ? Math.max(0, (t - run.fell - 1.1) / .8) : 0;
    if (k > 0) { g.fillStyle = `rgba(10,12,44,${k * .5})`; g.fillRect(-8, -8, W + 16, H + 16); for (let i = 0; i < 90 * k; i++) { const s = 1 + noise(i, 3), x = settings.calm ? noise(i, 1) * W : W - ((now * 420 * s + noise(i, 1) * W * 3) % (W * 1.4)), y = noise(i, 2) * H + (W - x) * .22; rect(g, x, y, settings.calm ? 2 : 5 + s * 9, 1, i % 3 ? '#c3d9ec' : '#ffffff'); } }
    if (white > 0) { g.fillStyle = `rgba(240,248,255,${Math.min(1, white)})`; g.fillRect(-8, -8, W + 16, H + 16); }
  }
  function thing(t, b, fog, zone) {
    if (t.kind === 'arch') {
      const w = HALF * 1.2 * b.scale, h = 82 * b.scale; if (h < 6) return;
      for (const s of [-1, 1]) rect(g, b.cx + s * w - 3 * b.scale, b.y - h, 6 * b.scale, h, '#7a3040');
      rect(g, b.cx - w - 3 * b.scale, b.y - h - 9 * b.scale, w * 2 + 6 * b.scale, 20 * b.scale, '#d2433f'); rect(g, b.cx - w - 3 * b.scale, b.y - h - 13 * b.scale, w * 2 + 6 * b.scale, 5 * b.scale, SNOW.hi);
      if (b.scale > .55) textCentered(g, b.s.arch, b.cx, Math.round(b.y - h - 2 * b.scale), '#fff3dc');
      return;
    }
    const c = PICTURES[t.kind](t), k = b.scale * .55, w = Math.round(c.width * k), h = Math.round(c.height * k), x = Math.round(b.cx + t.u * b.scale - w / 2);
    if (w < 1 || h < 1 || x > W || x + w < 0) return;
    const hover = FLOATS.has(t.kind) ? (7 + (t.h || 0) + (settings.calm ? 0 : Math.sin(now * 5 + b.s.n) * 2)) * b.scale : 0, y = Math.round(b.y - h - hover);
    if (hover || TALL[t.kind]) { g.globalAlpha = .28 * (1 - fog); disc(g, Math.round(b.cx + t.u * b.scale), Math.round(b.y), Math.max(1, Math.round(Math.min(w, 60 * b.scale) * .5)), '#1d2f5e', .24); g.globalAlpha = 1; }
    g.drawImage(c, x, y, w, h);
    if (fog > .12) { g.globalAlpha = Math.min(.9, fog); g.drawImage(tinted(c, t, zone), x, y, w, h); g.globalAlpha = 1; }          // the distance swallows it
    if (t.kind === 'lantern') glow(g, x + (w >> 1), y + Math.round(h * .12), Math.max(4, Math.round(26 * b.scale)), '#ff9a3c', .5 * (1 - fog));
  }
  const tints = new WeakMap();
  function tinted(c, t, zone) {
    if (!tints.has(c)) tints.set(c, {});
    return tints.get(c)[zone.name] ||= (() => { const n = sketch(c.width, c.height), p = n.getContext('2d'); p.drawImage(c, 0, 0); p.globalCompositeOperation = 'source-in'; p.fillStyle = `rgb(${zone.fog})`; p.fillRect(0, 0, c.width, c.height); return n; })();
  }
  // The sled from behind: you, the scarf in the wind, and the cat looking back over your shoulder.
  function sledFrame(tilt, k, up) {
    const look = LOOKS.player, id = ['sled', tilt, k, up, Object.values(Game.state.wear)].join();
    return art(id, 84, 88, p => { p.translate(12, 24);                    // room for antlers and wings
      const lean = tilt * 3, cx = 36, wide = 21, cy = 27 + k % 2;
      for (const d of [-1, 1]) { const x = cx - 6 + d * (wide - 2); limb(p, x, 62 - (d * tilt > 0 ? 0 : tilt ? 2 : 0), x, 47, 3, '#8b93ab'); limb(p, x, 47, x - d * 4, 42, 2, '#c3cbe0'); }
      rect(p, cx - 6 - wide, 51, wide * 2, 4, '#972f3f'); rect(p, cx - 6 - wide, 49, wide * 2, 3, '#d2433f'); rect(p, cx - 6 - wide, 49, wide * 2, 1, '#f07a6a');
      limb(p, cx - 24, 47, cx - 28, 40 + k % 2, 2, '#e8873a'); disc(p, cx - 18 + lean * .5, 44, 7, '#e8873a', 1); rect(p, cx - 22 + lean * .5, 37, 9, 12, '#e8873a'); rect(p, cx - 20 + lean * .5, 40, 5, 1, '#b85c24'); rect(p, cx - 20 + lean * .5, 44, 5, 1, '#b85c24');       // the cat rides beside you
      p.imageSmoothingEnabled = false; const c = sketch(13, 6); catHead(c.getContext('2d'), 0, 0); p.drawImage(c, 0, 0, 13, 5, cx - 30 + lean * .7, cy, 26, 10);
      const c2 = figureFrame(look, { yaw: -Math.PI / 2 - .12 + tilt * .2, pose: 'ride', k: k % 2, carry: up ? 'up' : '', size: 1.5 });
      p.drawImage(c2, cx + 3 + lean - Math.round(FOOT[0] * 1.5), 56 - Math.round(FOOT[1] * 1.5));
      p.resetTransform(); outline(p.canvas, '#1c1630');
    });
  }
  function drawRider() {
    if (run.safe > 0 && Math.floor(now * 12) % 2 && !run.done) return;
    const s = riderScale(), x = riderX(), floorY = riderY(), k = settings.calm ? 0 : Math.floor(now * 9) % 4, tilt = Math.round(run.lean), bump = run.air > 0 || settings.calm ? 0 : Math.round(Math.sin(run.d * .11) * .8);
    const c = sledFrame(tilt, k, run.air > .2), w = Math.round(c.width * s * .55), h = Math.round(c.height * s * .55), y = floorY - Math.round(run.h * s) + bump;
    g.globalAlpha = .34; disc(g, x, floorY, Math.round(15 * s * (1 - run.h / 140)), '#1d2f5e', .26); g.globalAlpha = 1;
    if (run.shield > 0) glow(g, x, y - (h >> 1), h, '#ffd86b', .5);
    g.drawImage(c, x - (w >> 1), y - h + 2, w, h);
  }

  function drawHud() {
    const back = (x, y, w, h) => { g.fillStyle = 'rgba(20,16,40,.72)'; g.fillRect(x, y, w, h); }, mid = W >> 1;
    if (run.count > 0) speech(g, String(Math.ceil(run.count)), riderX(), riderY() - 62 * riderScale() * .7);
    else if (run.line && now < run.lineUntil) speech(g, run.line, riderX(), Math.max(46, riderY() - (run.h + 52) * riderScale()));
    if (!run.done) {
      const s = String(run.bells), m = `${metres()} m`;
      back(5, 5, textWidth(s) + 21, 14); bellIcon(g, 9, 7); text(g, s, 21, 9, '#ffe27d');
      if (!run.intro) { back(5, 21, textWidth(m) + 10, 13); text(g, m, 10, 24, '#fff3dc');
      back(5, 36, HEARTS * 9 + 5, 11); for (let i = 0; i < HEARTS; i++) { g.globalAlpha = i < run.hearts ? 1 : .22; heart(g, 9 + i * 9, 39); } g.globalAlpha = 1; }
      const best = Game.state.sledFar; if (best) { const t = metres() > best ? 'New best!' : `Best ${best} m`; textCentered(g, t, mid, 9, metres() > best ? '#ffe27d' : '#dcebf5'); }
      if (run.time < 5) { const tip = matchMedia('(pointer: coarse)').matches ? 'Drag to steer, tap to jump' : 'Left and right, space to jump'; back((W - textWidth(tip) - 12) >> 1, H - 20, textWidth(tip) + 12, 14); textCentered(g, tip, mid, H - 17, '#fff3dc'); }
    } else {
      const b = box(); panel(g, b.x, b.y, b.w, b.h);
      textCentered(g, run.record ? 'New best ride!' : 'What a ride!', mid, b.y + 9, '#a8323f');
      textCentered(g, `${metres()} metres, ${run.bells} bells`, mid, b.y + 25, '#4a2a2c');
      textCentered(g, `Best: ${Game.state.sledFar} metres`, mid, b.y + 38, '#4a2a2c');
    }
    controls.forEach(drawBoard);
  }
  const box = () => { const w = Math.min(W - 16, 200), h = 80; return { x: (W - w) >> 1, y: (H - h) >> 1, w, h }; };
  function controlsFor() {
    if (!run.done) return [{ id: 'quit', label: run.intro ? 'Skip' : 'Leave', board: true, x: W - 44, y: 8, w: 38, h: 14, click: quit }];
    const b = box(), y = b.y + b.h - 22;
    return [{ id: 'home', label: 'To the woods', board: true, x: (W >> 1) - 86, y, w: 82, h: 16, click: quit }, { id: 'again', label: 'Ride again', board: true, x: (W >> 1) + 4, y, w: 82, h: 16, click: () => { Sound.play('select'); start(); open('sled'); } }];
  }
  return { start, update, draw, key, listen, controls: controlsFor, get run() { return run; } };
})();

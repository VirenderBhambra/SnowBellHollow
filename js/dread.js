'use strict';
// "He Sees You": a short, frightening game in the first person. One idea: he only sees you while you are awake.
// Shut your eyes and he cannot find you, and you see what you hear, through every wall. But you cannot walk like that, and you
// cannot stay like that either. Find five bells, ring them at the tree.
const Dread = (() => {
  const EYE = 1.25, RADIUS = .26, WALK = 2.05, CELL = .25, NX = 72, NZ = 56, SLEEP = 7.5, KEEP = 'snowbell-dread';
  const TREE = [6.35, 1.6], BED = { x: 14.9, z: 11.6, yaw: -2 }, GRATE = [.95, 3.6], ROOM = Object.keys(Manor.ROOMS);
  const SPOTS = { living: [[3.4, 5.4], [6.2, 5.6]], kitchen: [[5.9, 10.6], [2, 11.8], [6, 8.2]], study: [[16.9, 1.2], [12.6, 3.3], [16.9, 3.6]], nursery: [[13.6, 7.6], [15.2, 8.7], [12, 8.3]], hall: [[9.6, .8], [9.4, 13.1]] };
  const NUTS = [[9.9, 6], [3, 8.3], [13, 1], [14.4, 6.1]], CORNERS = [[1.6, 1.2], [7.2, 6.2], [6.1, 13.2], [1.6, 8.3], [9.5, 1], [9.5, 13], [12.6, 3.6], [17, 3.9], [12, 8.4], [14.6, 6.4], [13, 10.6], [14.6, 12.6]];
  const RED = [1, .16, .09], GOLD = [1, .68, .2], BLUE = [.3, .46, .95], PALE = [.75, .8, .9];
  const record = (() => { try { const r = JSON.parse(localStorage.getItem(KEEP)); return { wins: r?.wins >= 0 ? Math.floor(r.wins) || 0 : 0, best: r?.best > 0 ? Math.floor(r.best) || 0 : 0 }; } catch { return { wins: 0, best: 0 }; } })();
  let on = false, s = null, free = null, walls = [], tall = [], result = null, keys = new Set(), hold = false, stick = null, drag = null, letGo = -1e9;
  const len = Math.hypot, clampTo = (v, a, b) => Math.max(a, Math.min(b, v)), turnTo = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; }, pick = list => list[Math.floor(Math.random() * list.length)];

  /* ---------- finding the way ---------- */
  const cellOf = (x, z) => clampTo(Math.floor(z / CELL), 0, NZ - 1) * NX + clampTo(Math.floor(x / CELL), 0, NX - 1), middle = c => [(c % NX + .5) * CELL, (Math.floor(c / NX) + .5) * CELL];
  function survey() {
    const all = Manor.solids; walls = all.filter(r => r[4] > 2.5); tall = all.filter(r => r[4] > 1.4);
    free = Array.from({ length: NX * NZ }, (_, c) => { const [x, z] = middle(c); return !all.some(r => x > r[0] - .3 && x < r[2] + .3 && z > r[1] - .3 && z < r[3] + .3); });
  }
  function nearest(x, z) { const c = cellOf(x, z); if (free[c]) return c; let best = c, far = 1e9; for (let i = 0; i < free.length; i++) if (free[i]) { const [a, b] = middle(i), d = len(a - x, b - z); if (d < far) { far = d; best = i; } } return best; }
  function flow(x, z) {                                    // how many steps every spot in the house is from here
    const start = nearest(x, z), steps = new Int16Array(NX * NZ).fill(-1), queue = [start]; steps[start] = 0;
    for (let i = 0; i < queue.length; i++) { const c = queue[i], cx = c % NX; for (const n of [cx ? c - 1 : -1, cx < NX - 1 ? c + 1 : -1, c - NX, c + NX]) if (free[n] && steps[n] < 0) { steps[n] = steps[c] + 1; queue.push(n); } }
    return steps;
  }
  function downhill(steps, c) { const cx = c % NX; let best = c; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = c + dx + dz * NX; if (cx + dx < 0 || cx + dx >= NX || !free[n] || (dx && dz && !(free[c + dx] && free[c + dz * NX]))) continue; if (steps[n] >= 0 && steps[n] < steps[best]) best = n; } return best; }
  function crosses([x0, z0, x1, z1], ax, az, bx, bz) {
    let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[ax, bx - ax, x0, x1], [az, bz - az, z0, z1]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; } let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; } return true;
  }
  const sees = (ax, az, bx, bz) => !tall.some(r => crosses(r, ax, az, bx, bz)), wallsTo = (x, z) => walls.filter(r => crosses(r, s.x, s.z, x, z)).length;

  /* ---------- noises: heard, and with your eyes shut, seen ---------- */
  function noise3(name, x, y, z, power, hue, strength = 1) { Creak.at(name, [x, y, z], power, wallsTo(x, z)); if (hue) { s.rings.push({ at: [x, Math.max(.1, y), z], age: 0, hue: hue.map(v => v * strength) }); if (s.rings.length > 12) s.rings.shift(); } }
  const say = (words, time = 4) => { s.words = words; s.wordsFor = time; };

  /* ---------- the night ---------- */
  function start() {
    if (!Lantern.ready()) { result = { title: 'Too dark to see', lines: ['This browser cannot', 'draw the 3D house.'] }; open('dreadover'); return; }
    if (!free) survey(); on = true; keys.clear(); hold = false; stick = drag = null; Creak.stop(); Creak.start();
    const rest = ['kitchen', 'study', 'nursery', 'hall'].map(r => pick(SPOTS[r]));
    s = { ...BED, pitch: 0, lids: 1, inside: true, shut: true, first: true, sleepy: 0, groggy: 0, lives: 3, got: 0, met: false, time: 0, bedAt: 0, bells: [{ x: SPOTS.living[0][0], z: SPOTS.living[0][1] }], later: rest.map(([x, z]) => ({ x, z })), rings: [], him: null, mode: 'play', words: '', wordsFor: 0, fear: 0, step: 0, bob: 0, trail: [], trailAt: 0, lamps: Object.fromEntries(ROOM.map(r => [r, 1])), dead: [],
      nuts: NUTS.map(([x, z]) => ({ x, z, home: [x, z], yaw: Math.random() * 6, step: 0 })), ticks: {}, white: 0, shake: 0, chain: 0 };
    say('You are in bed. Listen...', 5); open('dread');
  }
  function leave() { on = false; hold = false; keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); Creak.stop(); }
  const eyesShut = () => s.shut;
  function want(shut) {                                   // you ask for your eyes to open or shut
    if (!s || s.mode !== 'play' || s.shut === shut || (shut && s.groggy > 0)) return;
    if (s.first && !shut) { s.first = false; say(document.body.dataset.touch ? 'Left thumb walks. Right thumb looks.' : 'Arrow keys walk. A bell is ringing. Find it!', 6); }
    s.shut = shut; Creak.flat(shut ? 'shut' : 'open'); if (shut) s.shutAt = s.time;
  }
  function popOpen(why) { s.shut = false; hold = false; s.groggy = 1.1; if (why) say(why, 2.5); }

  /* ---------- him ---------- */
  function send(state, x, z) { const h = s.him; h.state = state; h.since = s.time; h.to = [x, z]; h.map = flow(x, z); h.mapAt = s.time; }
  function wander() {
    const h = s.him, near = CORNERS.filter(([x, z]) => len(x - s.x, z - s.z) < 7 && len(x - h.x, z - h.z) > 2); const lonely = s.time - h.lastMet > 24;
    const [x, z] = s.got >= 5 || lonely ? [s.x, s.z] : Math.random() < .55 && near.length ? pick(near) : pick(CORNERS); send('roam', x, z);
  }
  function headFor(x, z, yaw, more) {                      // stands him so that his face is exactly at x, z in front of your eyes
    const bones = Manor.pose({ x: 0, z: 0, yaw, ...more }), h = bones[2], f = [h[12] + h[8] * .1, h[13] + h[9] * .1, h[14] + h[10] * .1]; return { x: x - f[0], y: EYE + .02 - f[1], z: z - f[2] };
  }
  function moveHim(dt) {
    const h = s.him; if (!h) return; const dx = s.x - h.x, dz = s.z - h.z, d = len(dx, dz), clear = sees(h.x, h.z, s.x, s.z), age = s.time - h.since, off = Math.abs(turnTo(h.yaw, Math.atan2(dx, dz)));
    const spots = !eyesShut() && s.lids < .5 && clear && (d < 1.3 || (d < 8 && off < 1.15)); h.jaw += ((h.state === 'hunt' ? .75 : h.state === 'sniff' ? .25 : .05) - h.jaw) * dt * 5; h.reach += ((h.state === 'hunt' ? .85 : .08) - h.reach) * dt * 4;
    let speed = 0, face = null;
    if (h.state === 'arrive') { h.crouch = clampTo(1 - age / 2.4, 0, 1); face = Math.PI / 2; if (age > 2.9) { h.crouch = 0; send('hunt', s.x, s.z); Creak.flat('sting'); } }
    else if (h.state === 'notice') { face = Math.atan2(dx, dz); if (!spots && age > .3) { send('hunt', h.seen[0], h.seen[1]); } else if (age > (s.met ? .55 : .9)) { send('hunt', s.x, s.z); noise3('roar', h.x, 2, h.z, 1.2, RED, 1.4); } }
    else if (h.state === 'hunt') {
      speed = 2.25 + s.got * .13; if (spots) h.seen = [s.x, s.z]; if (spots && s.time - h.mapAt > .3) { const was = h.since; send('hunt', s.x, s.z); h.since = was; }
      if (d < .95 && clear && !eyesShut()) return caught();
      if ((d < 1.35 && clear && eyesShut()) ) { h.state = 'sniff'; h.since = s.time; h.lasts = 2.2 + Math.random() * 1.3; h.lastMet = s.time; s.sleepy = Math.min(s.sleepy, .4); noise3('sniff', h.x, 1.4, h.z, 1.1, RED); say(s.met ? 'Keep them shut.' : 'Do NOT open your eyes.', 4); }
      else if (cellOf(h.x, h.z) === nearest(...h.to) || age > 14) { if (eyesShut() && d < 4 && age < 12) send('hunt', s.x, s.z); else { h.look = s.time; wander(); } }
    } else if (h.state === 'sniff') {
      const yaw = Math.atan2(dx, dz), k = Math.min(1, age * 1.6), at = headFor(s.x - Math.sin(yaw) * .62, s.z - Math.cos(yaw) * .62, yaw, { lean: 1 }); face = yaw; h.lean = k; h.sink = at.y * k; const slide = Math.min(1, dt * 3); h.x += (at.x - h.x) * slide; h.z += (at.z - h.z) * slide;
      if (!eyesShut()) return caught(); if (age - (h.sniffed || 0) > 1.5) { h.sniffed = age; noise3('breath', h.x, 1.4, h.z, 1.2, RED); }
      if (age > h.lasts) { h.sniffed = 0; s.met = true; h.lean = 0; const c = CORNERS.map(c => [len(c[0] - s.x, c[1] - s.z), c]).sort((a, b) => b[0] - a[0])[Math.floor(Math.random() * 3)][1]; send('leave', c[0], c[1]); [h.x, h.z] = middle(nearest(h.x, h.z)); noise3('hoho', h.x, 1.8, h.z, .8, RED); say('He is going. Listen to him go.', 3.5); }
    } else {                                              // roam, or leave without looking back
      speed = h.state === 'leave' ? 1.5 : 1.05 + s.got * .1; if (spots && (h.state === 'roam' || age > 3.2)) { h.state = 'notice'; h.since = s.time; h.seen = [s.x, s.z]; h.lastMet = s.time; Creak.flat('sting'); s.shake = .5; if (!s.met) say('SHUT YOUR EYES!', 3); }
      else if (cellOf(h.x, h.z) === nearest(...h.to) || age > 22) { h.rest = (h.rest || 0) + dt; speed = 0; h.turn = Math.sin(s.time * 1.3) * .8; if (h.rest > 1.6) { h.rest = 0; h.turn = 0; wander(); } }
    }
    if (speed) {
      let c = cellOf(h.x, h.z); if (!free[c]) c = nearest(h.x, h.z); let n = c; for (let i = 0; i < 3; i++) n = downhill(h.map, n); let [tx, tz] = middle(n); if (h.state === 'hunt' && d < 1.6 && clear && !eyesShut()) [tx, tz] = [s.x, s.z];
      const ex = tx - h.x, ez = tz - h.z, e = len(ex, ez); if (e > .02) { const go = Math.min(e, speed * dt); h.x += ex / e * go; h.z += ez / e * go; face = Math.atan2(ex, ez); h.pace += go; h.stride += go * 3.4; }
      if (h.pace > .92) { h.pace = 0; noise3('step', h.x, .1, h.z, h.state === 'hunt' ? 1.5 : 1, RED, .9); if (Math.random() < .16 && h.state === 'roam') noise3(s.got > 3 ? 'hoho' : 'breath', h.x, 1.9, h.z, .7, RED); }
    }
    h.walk += ((speed ? 1 : 0) - h.walk) * dt * 6; if (h.state !== 'sniff') { h.lean *= Math.exp(-dt * 5); h.sink *= Math.exp(-dt * 5); } if (face !== null) h.yaw += turnTo(h.yaw, face) * Math.min(1, dt * 6);
    h.aim = clear && h.state !== 'leave' ? clampTo(turnTo(h.yaw, Math.atan2(dx, dz)), -1.1, 1.1) * (d < 9 && !eyesShut() ? 1 : 0) : h.turn || 0; h.glance += (h.aim - h.glance) * dt * 5;
  }
  function caught() {
    const h = s.him, yaw = s.yaw + Math.PI; s.mode = 'caught'; s.since = s.time; s.lids = 0; s.inside = false; s.shut = false; hold = false; s.pitch = .02; h.yaw = yaw; Object.assign(h, { walk: 0, crouch: 0, glance: 0, jaw: 1, lean: 1, reach: 1 });
    const at = headFor(s.x + Math.sin(s.yaw) * .5, s.z + Math.cos(s.yaw) * .5, yaw, { lean: 1, jaw: 1, reach: 1 }); h.x = at.x; h.z = at.z; h.sink = at.y; Creak.flat('scream'); s.shake = 1.1; s.words = ''; if (s.met) s.lives--;
  }
  function tucked() {                                     // back in bed. He keeps his manners.
    s.met = true; if (s.lives <= 0) { result = { title: 'Sleep tight', lines: [`You found ${s.got} of 5 bells.`, pick(['He says you snore.', 'He left you some coal.', 'Tip: eyes shut, count to 3.'])] }; leave(); on = true; s.mode = 'over'; open('dreadover'); return; }
    Object.assign(s, { ...BED, mode: 'play', shut: true, first: true, inside: true, lids: 1, sleepy: 0, groggy: 0, fear: 0, pitch: 0, shake: 0, bedAt: s.time }); say(s.lives < 2 ? 'He tucked you in again. Last time, he says.' : 'He tucked you back in. Tightly.', 5); Creak.flat('tuck');
    const h = s.him, [x, z] = pick([[1.6, 1.4], [2, 12], [12.6, 3.6]]); Object.assign(h, { x, z, lean: 0, sink: 0, reach: 0, jaw: 0, lastMet: s.time }); wander();
  }

  /* ---------- wooden soldiers: they only walk while nobody is looking ---------- */
  function moveNuts(dt) {
    if (s.got < 2) return; const busy = s.him && (['sniff', 'notice', 'hunt'].includes(s.him.state)) && len(s.him.x - s.x, s.him.z - s.z) < 5;
    if (!eyesShut() || s.lids < .5 || busy || s.first) return; if (!s.chase || s.time - s.chaseAt > .5) { s.chase = flow(s.x, s.z); s.chaseAt = s.time; }
    s.nuts.forEach((n, i) => {
      if (i >= s.got) return; const d = len(n.x - s.x, n.z - s.z); if (d > 9) return; let c = nearest(n.x, n.z); for (let k = 0; k < 2; k++) c = downhill(s.chase, c); let [tx, tz] = middle(c); if (d < .9) [tx, tz] = [s.x, s.z];
      const e = len(tx - n.x, tz - n.z) || 1, go = Math.min(e, dt * 1.25); n.x += (tx - n.x) / e * go; n.z += (tz - n.z) / e * go; n.yaw = Math.atan2(s.x - n.x, s.z - n.z); n.step += go; if (n.step > .4) { n.step = 0; noise3('clack', n.x, .2, n.z, .7, PALE, .8); }
      if (d < .72) { n.x = s.x + Math.sin(s.yaw) * .62; n.z = s.z + Math.cos(s.yaw) * .62; n.yaw = s.yaw + Math.PI; popOpen('CLACK! It woke you up!'); s.shake = .8; s.pitch = -.05; n.back = s.time + 2.5; Creak.flat('bang'); if (s.him && s.him.state !== 'arrive') send('hunt', s.x, s.z); }
    });
  }

  /* ---------- you ---------- */
  function hits(x, z) { for (const r of Manor.solids) { const nx = clampTo(x, r[0], r[2]), nz = clampTo(z, r[1], r[3]), d = len(x - nx, z - nz); if (d >= RADIUS) continue; if (d > 1e-6) { x = nx + (x - nx) / d * RADIUS; z = nz + (z - nz) / d * RADIUS; } else { const out = [[x - r[0], -1, 0], [r[2] - x, 1, 0], [z - r[1], 0, -1], [r[3] - z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; x += out[1] * (out[0] + RADIUS); z += out[2] * (out[0] + RADIUS); } } return [x, z]; }
  const down = (...k) => k.some(c => keys.has(c));
  function moveYou(dt) {
    if (s.shut) return; let fwd = down('ArrowUp', 'KeyW') - down('ArrowDown', 'KeyS'), side = down('KeyD') - down('KeyA'), turn = down('ArrowLeft', 'KeyQ') - down('ArrowRight', 'KeyE');
    if (stick) { fwd = clampTo(-(stick.y - stick.y0) / 34, -1, 1); side = clampTo((stick.x - stick.x0) / 34, -1, 1); }
    s.turning = (s.turning || 0) + (turn - (s.turning || 0)) * Math.min(1, dt * 10); s.yaw += s.turning * dt * 2.3; if ((fwd || turn) && !drag && !document.pointerLockElement) s.pitch *= Math.exp(-dt * 1.6);
    const n = len(fwd, side); if (n < .12) return; const speed = WALK * Math.min(1, n) * (fwd < -.3 ? .7 : 1) * dt / n, sx = Math.sin(s.yaw), cx = Math.cos(s.yaw), was = [s.x, s.z];
    for (let i = 0; i < 2; i++) [s.x, s.z] = hits(s.x + (sx * fwd - cx * side) * speed / 2, s.z + (cx * fwd + sx * side) * speed / 2); [s.x, s.z] = hits(s.x, s.z);
    const went = len(s.x - was[0], s.z - was[1]); s.bob += went; s.step += went; if (s.step > .72) { s.step = 0; Creak.at('mine', [s.x, .1, s.z], .9); }
  }
  function takeBells() {
    s.bells = s.bells.filter(b => {
      if (len(b.x - s.x, b.z - s.z) > .75 || s.shut) return true; s.got++; Creak.flat('got'); s.chain = 1; const room = ['', 'hall', 'study', 'kitchen', 'nursery'][s.got - 1];
      if (s.got === 1) { s.him = { x: GRATE[0], z: GRATE[1], yaw: Math.PI / 2, state: 'arrive', since: s.time, crouch: 1, lean: 0, sink: 0, reach: 0, jaw: 0, walk: 0, stride: 0, pace: 0, glance: 0, lastMet: s.time, seen: [s.x, s.z] }; noise3('thud', .5, .5, 3.6, 1.6, RED, 1.6); s.shake = .9; say('Something came down the chimney.', 3); }
      else { if (room) { s.dead.push(room); } say(['', '', 'The wooden men heard that. Do not doze too long.', 'Two more. The pictures are looking at you.', 'One more!', 'All five! Ring them at the tree!'][s.got], 4.5); if (s.him && s.him.state === 'roam') send('roam', s.x, s.z); }
      return false;
    });
    if (!s.bells.length && s.later.length) { s.later.sort((a, b) => len(b.x - s.x, b.z - s.z) - len(a.x - s.x, a.z - s.z)); s.bells = [s.later.shift()]; s.trailAt = 0; }      // the next one rings as far from here as it can
    if (s.got === 5 && len(s.x - TREE[0], s.z - TREE[1]) < 1.7 && !s.shut) win();
  }
  function win() {
    s.mode = 'won'; s.since = s.time; s.words = ''; s.shut = false; s.lids = 0; s.inside = false; s.dead = []; Creak.flat('won'); s.white = 1; const h = s.him; let [x, z] = middle(nearest(4, 5.6)); if (len(x - s.x, z - s.z) < 1.8) [x, z] = middle(nearest(7, 5.6)); Object.assign(h, { x, z, yaw: Math.atan2(s.x - x, s.z - z), state: 'won', lean: 0, sink: 0, crouch: 0, reach: .9, jaw: 1, walk: 0, glance: 0 });
  }

  function update(dt) {
    s.time += dt; s.wordsFor -= dt; s.shake = Math.max(0, s.shake - dt * 1.2); s.white = Math.max(0, s.white - dt * .5); s.groggy -= dt; for (const r of s.rings) r.age += dt; s.rings = s.rings.filter(r => r.age < 2.4);
    for (const r of ROOM) { const off = s.dead.includes(r); s.lamps[r] += ((off ? 0 : 1) - s.lamps[r]) * Math.min(1, dt * (off ? 5 : 2)); if (off && s.lamps[r] > .05 && Math.random() < .3) s.lamps[r] *= .4 + Math.random(); }
    if (s.mode === 'caught') { const t = s.time - s.since; s.fear = 1; if (t > 1.05) s.lids = Math.min(1, s.lids + dt * 7); if (t > 2.3) tucked(); return; }
    if (s.mode === 'won') { const t = s.time - s.since, h = s.him; s.fear *= .9; s.yaw += turnTo(s.yaw, Math.atan2(h.x - s.x, h.z - s.z)) * Math.min(1, dt * 2.5); s.pitch += (.08 - s.pitch) * dt * 3; h.squash = clampTo(1 - (t - 1.3) / 1.6, .02, 1); if (t > 1.3 && !h.done) { h.done = true; Creak.at('roar', [h.x, 1.8, h.z], .9); } if (h.squash <= .02 && !h.pop) { h.pop = true; Creak.at('thud', [h.x, .1, h.z], .4); } if (t > 4.4) won(); return; }
    if (s.first && s.time - s.bedAt > 3) { s.words = document.body.dataset.touch ? 'Tap the eye to wake up.' : 'Press SPACE to wake up.'; s.wordsFor = 1; }
    if (hold !== s.shut && !(s.first && !hold)) want(hold); moveYou(dt); takeBells(); if (s.mode !== 'play') return;
    if (s.shut) { if (!s.first) { s.sleepy += dt / SLEEP; if (s.sleepy >= 1) { popOpen('You nodded awake!'); Creak.flat('nod'); s.sleepy = .85; } } } else s.sleepy = Math.max(0, s.sleepy - dt / 4.5);
    const goal = s.shut ? 1 : 0; s.lids += clampTo(goal - s.lids, -dt * 6, dt * 7); s.inside = s.lids > .5;
    moveHim(dt); if (s.mode !== 'play') return; moveNuts(dt); for (const n of s.nuts) if (n.back && s.time > n.back && !s.shut && len(n.x - s.x, n.z - s.z) > 1.5) { [n.x, n.z] = n.home; n.back = 0; }
    const h = s.him, d = h ? len(h.x - s.x, h.z - s.z) : 99, hunted = h && ['hunt', 'notice', 'sniff'].includes(h.state); s.fear += ((hunted ? clampTo(1.3 - d / 9, .35, 1) : clampTo(.75 - d / 8, 0, .6)) - s.fear) * dt * 3;
    const every = (id, gap, then) => { if (s.time > (s.ticks[id] || 0)) { s.ticks[id] = s.time + gap; then(); } };
    every('own', 1.9, () => { if (s.shut) { s.rings.push({ at: [s.x, EYE, s.z], age: 0, hue: BLUE }); } }); every('clock', 1, () => noise3('tick', 8.5, 1.8, 7.3, .55, s.shut ? BLUE : null, .5)); every('fire', .7, () => noise3('fire', .4, .4, 3.6, .35));
    s.bells.forEach((b, i) => every('bell' + i, 1.7 + i * .23, () => noise3('bell', b.x, 1, b.z, s.shut ? .5 : .16, GOLD, .9))); if (h && h.state !== 'sniff') every('him', 3.1, () => noise3('breath', h.x, 1.8, h.z, .5, RED, .7)); if (s.got > 2) Creak.box([12.4, 1, 8.9], .82 - s.got * .06, wallsTo(12.4, 8.9));
    if (s.shut && s.time > s.trailAt) { s.trailAt = s.time + .4; s.trail = path(); }
    Creak.hear([s.x, EYE, s.z], s.yaw, s.fear, s.shut);
  }
  function path() {                                       // gold specks on the floor, from you to the nearest thing you want
    const from = cellOf(s.x, s.z), goals = s.got === 5 ? [{ x: TREE[0], z: TREE[1] }] : s.bells; let best = null; for (const b of goals) { const f = flow(b.x, b.z), n = f[nearest(s.x, s.z)]; if (n >= 0 && (!best || n < best.n)) best = { f, n }; } if (!best) return [];
    const out = []; let c = free[from] ? from : nearest(s.x, s.z); for (let i = 0; i < 90 && best.f[c] > 0; i++) { const n = downhill(best.f, c); if (n === c) break; c = n; if (i % 3 === 2) out.push(middle(c)); } return out.slice(0, 22);
  }
  function won() {
    const secs = Math.round(s.time), pay = 40 + s.lives * 10; record.wins++; if (!record.best || secs < record.best) record.best = secs; try { localStorage.setItem(KEEP, JSON.stringify(record)); } catch { /* not kept this time */ }
    const banked = Game.bank(pay); result = { won: true, title: 'You are awake!', lines: ['He is a lump of coal now.', `Time ${clock(secs)}. Best ${clock(record.best)}.`, banked ? `+${pay} bells for the village.` : 'Merry Christmas, brave one.'] }; Creak.stop(); if (document.pointerLockElement) document.exitPointerLock(); s.mode = 'over'; open('dreadover');
  }
  const clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

  /* ---------- the picture ---------- */
  const { chain, move, ry, rx, size, one } = M4;
  function draw() {
    const calm = settings.calm, t = s.time, flick = calm ? 1 : .9 + .1 * Math.sin(t * 11) * Math.sin(t * 7.3) + .04 * Math.sin(t * 23), h = s.him, bobbing = calm ? 0 : Math.sin(s.bob * 4.4) * .028, shake = calm ? 0 : s.shake * .035, jit = () => (Math.random() * 2 - 1) * shake;
    const eye = [s.x, EYE + bobbing, s.z], yaw = s.yaw + jit(), pitch = s.pitch + jit(), near = h ? len(h.x - s.x, h.z - s.z) : 99, scared = near < 6 && !calm ? .55 + .45 * Math.random() ** .4 : 1;
    const hand = chain(move(...eye), ry(yaw + Math.PI), rx(pitch), move(-.36 + Math.sin(s.bob * 2.2) * (calm ? 0 : .012), -.03 - (s.groggy > 0 ? .02 : 0) + Math.abs(Math.sin(s.bob * 2.2)) * (calm ? 0 : .01), -.56), size(-1, 1, 1)), wick = M4.at(hand, [0, -.22, -.03]);
    const got = s.mode === 'caught', lamps = [{ at: got ? [s.x - Math.cos(s.yaw) * .22, EYE - .3, s.z + Math.sin(s.yaw) * .22] : wick, reach: 6.6, hue: [2.1, 1.25, .62].map(v => v * flick * (got ? .75 : 1)), moves: true }];
    for (const r of ROOM.map(r => Manor.ROOMS[r]).map((r, i) => ({ r, k: s.lamps[ROOM[i]], d: len(r.lamp[0] - s.x, r.lamp[2] - s.z) })).filter(q => q.k > .02).sort((a, b) => a.d - b.d).slice(0, 3)) { const k = r.r.power * r.k * (r.r.fire ? flick : 1) * (s.mode === 'won' ? 1.5 : 1) * (r.r.fire ? 1 : scared); lamps.push({ at: r.r.lamp, reach: r.r.reach, hue: r.r.hue.map(v => v * k) }); }
    const heard = s.inside, loud = (x, z, reach) => clampTo(1.15 - len(x - s.x, z - s.z) / reach, .1, 1), things = [{ mesh: 'flames', model: chain(move(.42, .16, 3.6), size(1, calm ? 1 : .85 + .2 * Math.sin(t * 9) * Math.sin(t * 5.1), 1)), x: .4, z: 3.6, air: true }];
    if (h && s.time > 0) {
      const pulse = Math.max(0, ...s.rings.filter(r => r.hue[0] > r.hue[2] * 4 && r.hue[1] < .4).map(r => 1 - r.age * .8)), bones = Manor.pose({ x: h.x, z: h.z, y: h.sink, yaw: h.yaw, stride: h.stride, walk: h.walk, lean: h.lean, crouch: h.crouch, reach: h.reach, jaw: h.jaw, look: h.glance, tilt: h.state === 'sniff' ? Math.sin(t * 2.1) * .22 : h.state === 'notice' ? .35 : Math.sin(t * .7) * .06, breath: Math.sin(t * 2), twitch: calm ? 0 : Math.random() < .06 ? .2 : 0 });
      things.push({ mesh: 'beast', x: h.x, z: h.z, bones, model: h.squash !== undefined ? chain(move(h.x, 0, h.z), size(1 + (1 - h.squash) * .5, h.squash, 1 + (1 - h.squash) * .5), move(-h.x, 0, -h.z)) : one(), ghost: (.28 + pulse * .75) * loud(h.x, h.z, 15), hue: RED });
    }
    for (const n of s.nuts) things.push({ mesh: 'nut', model: chain(move(n.x, 0, n.z), ry(n.yaw)), x: n.x, z: n.z, ghost: s.got > 1 ? .4 * loud(n.x, n.z, 9) : 0, hue: PALE });
    for (const b of s.bells) things.push({ mesh: 'bell', model: chain(move(b.x, 1 + (calm ? 0 : Math.sin(t * 2 + b.x) * .05), b.z), ry(calm ? 0 : t * 1.4)), x: b.x, z: b.z, ghost: .9 * loud(b.x, b.z, 22), hue: GOLD });
    if (s.got === 5) for (let i = 0; i < 5; i++) things.push({ mesh: 'bell', model: chain(move(TREE[0] + Math.sin(i * 1.26 + t * .5) * .75, 1.1 + .1 * Math.sin(t * 2 + i), TREE[1] + Math.cos(i * 1.26 + t * .5) * .75), size(.6, .6, .6)), x: TREE[0], z: TREE[1], ghost: 1, hue: GOLD });
    if (heard) s.trail.forEach(([x, z], i) => things.push({ mesh: 'bell', model: chain(move(x, .06, z), size(.16, .16, .16)), x, z, ghost: calm ? .8 : .45 + .55 * Math.max(0, Math.sin(t * 6 - i * .8)), hue: GOLD, air: true }));
    const wide = innerWidth > innerHeight, fov = (wide ? 1.12 : 1.45) + (calm ? 0 : s.fear * .05), k = Math.min(1, 1600 / canvas.width);
    const pic = Lantern.render({ eye, yaw, pitch, roll: calm ? 0 : Math.sin(s.bob * 2.2) * .004 + (s.mode === 'caught' ? jit() * 2 : 0), fov, lamps, things, hand: s.mode === 'play' ? hand : null, rings: s.rings, heard, odd: s.got > 2 ? 1 : 0, air: s.mode === 'won' ? [.3, .24, .17] : [.035, .05, .1], tree: { at: [TREE[0], 1.25, TREE[1]], on: s.mode === 'won' ? 2 : .9 }, lids: s.mode === 'caught' ? s.lids : 1 - Math.abs(s.lids * 2 - 1), fear: s.fear * (heard ? .4 : 1), white: s.white * .8, time: calm ? 1 : t, grain: calm ? 0 : .035 + s.fear * .03, flicker: flick }, canvas.width * k, canvas.height * k);
    if (!pic) return false; g.imageSmoothingEnabled = true; g.drawImage(pic, 0, 0, W, H); g.imageSmoothingEnabled = false; return true;
  }
  const label = (words, x, y, color, a = 1) => { g.globalAlpha = a; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) textCentered(g, words, x + dx, y + dy, '#0a0710'); textCentered(g, words, x, y, color); g.globalAlpha = 1; };
  function hud() {
    if (s.mode === 'over') return; for (let i = 0; i < 5; i++) { const x = 11 + i * 13, y = 12, got = i < s.got; disc(g, x, y, 5, '#0a0710', .8); disc(g, x, y, 4, got ? '#ffc44d' : '#3a3140', 1); if (got) { rect(g, x - 2, y - 3, 2, 1, '#fff2b8'); rect(g, x - 3, y + 1, 7, 1, '#8a4b12'); } }
    for (let i = 0; i < 3; i++) { const x = 9 + i * 9, y = 24, lit = i < s.lives; rect(g, x, y, 4, 8, '#0a0710'); rect(g, x + 1, y + 1, 2, 7, lit ? '#e8dcc0' : '#4a4148'); if (lit) { rect(g, x + 1, y - 3, 2, 3, '#ff9a3c'); rect(g, x + 1, y - 2, 1, 2, '#fff0a8'); } }
    const low = H - (H > W ? 78 : 22); if (s.wordsFor > 0 && s.words) wrapText(s.words, Math.min(W - 24, 270)).forEach((l, i, all) => label(l, W >> 1, low - 14 - (all.length - 1 - i) * 10, /[A-Z]{4}/.test(s.words) ? '#ff6a4d' : '#fff0d0', Math.min(1, s.wordsFor * 2)));
    if (s.mode !== 'play') return; if (s.sleepy > .02) { const w = 64, x = (W - w) >> 1, y = low; rect(g, x - 1, y - 1, w + 2, 5, '#0a0710'); rect(g, x, y, Math.round(w * (1 - s.sleepy)), 3, s.sleepy > .7 ? '#ff6a4d' : '#8fb4ff'); }
    for (const c of controls) if (c.id === 'eyes') eyeButton(c); else if (c.id === 'pause') { disc(g, c.x + 8, c.y + 8, 8, '#0a0710', .6); rect(g, c.x + 5, c.y + 4, 2, 8, '#fff0d0'); rect(g, c.x + 9, c.y + 4, 2, 8, '#fff0d0'); }
    if (stick) { const x = stick.x0 / css, y = stick.y0 / css, dx = clampTo((stick.x - stick.x0) / css, -16, 16), dy = clampTo((stick.y - stick.y0) / css, -16, 16); disc(g, x, y, 20, '#cfe0ff', .13); disc(g, x + dx, y + dy, 8, '#cfe0ff', .35); }
  }
  function eyeButton(c) {
    const x = c.x + c.w / 2, y = c.y + c.h / 2, r = c.w / 2, danger = s.him && ['notice', 'hunt'].includes(s.him.state) && !s.shut; disc(g, x, y, r, '#0a0710', .55); disc(g, x, y, r - 2, danger ? '#a8323f' : '#2a3560', danger && Math.floor(s.time * 6) % 2 && !settings.calm ? .95 : .7);
    for (let i = -10; i <= 10; i++) { const k = Math.sqrt(1 - (i / 10.5) ** 2) * 6, px = Math.round(x + i); if (s.shut) { rect(g, px, y + k * .6, 1, 2, '#fff0d0'); if (i % 4 === 0) rect(g, px, y + k * .6 + 2, 1, 3, '#fff0d0'); } else rect(g, px, y - k, 1, Math.max(1, k * 2), '#fff0d0'); }
    if (!s.shut) { disc(g, x, y, 4, '#4f7fd0', 1); disc(g, x, y, 2, '#0a0710', 1); } if (!document.body.dataset.touch) label('SPACE', x, c.y + c.h + 2, '#fff0d0');
  }
  function frame(dt) {
    if (screen === 'dread' && !document.hidden) { update(Math.min(dt, .05)); if (dt < .05) Lantern.pace(); } if (!on) return; g.fillStyle = '#04050a'; g.fillRect(0, 0, W, H);
    if (s.mode === 'over' && !result?.won) return; if (!draw()) { result = { title: 'The candle went out', lines: ['The graphics card needs', 'a moment. Try again.'] }; leave(); on = true; s.mode = 'over'; if (screen !== 'dreadover') open('dreadover'); return; } hud();
  }

  /* ---------- hands ---------- */
  function key(e, isDown = true) {
    if (screen !== 'dread') return false; if (e.code === 'Escape' || e.code === 'KeyP') { if (isDown) pause(); return true; } if (e.code === 'Tab') return false;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); if (!e.repeat) { if (isDown && s.first) { hold = false; want(false); keys.clear(); return true; } hold = isDown; } return true; }
    if (/^(Arrow|Key[WASDQE]$)/.test(e.code)) { e.preventDefault(); if (isDown) { if (s.first) want(false); keys.add(e.code); } else keys.delete(e.code); return true; } return false;
  }
  function pause() { if (screen !== 'dread' || s.mode !== 'play') return; keys.clear(); hold = false; stick = drag = null; if (document.pointerLockElement) document.exitPointerLock(); open('dreadpause'); }
  const playing = () => on && screen === 'dread', eyesEl = () => controls.find(c => c.id === 'eyes')?.el, look = (dx, dy, k) => { if (s.shut || s.mode !== 'play') return; s.yaw -= dx * k; s.pitch = clampTo(s.pitch - dy * k, -1, 1); };
  addEventListener('keyup', e => { keys.delete(e.code); if (playing()) key(e, false); });
  addEventListener('blur', () => { keys.clear(); hold = false; if (playing()) pause(); });
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') document.body.dataset.touch = 1; if (!playing()) return; if (e.target === eyesEl()) { if (s.first) { want(false); letGo = performance.now(); return; } hold = true; key.finger = e.pointerId; return; } if (e.target !== canvas && e.target !== controlsEl) return; if (s.first) { want(false); return; }
    if (e.pointerType === 'mouse') { if (document.pointerLockElement === canvas) { hold = true; key.finger = e.pointerId; return; } drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* dragging still works */ } return; }
    if (e.clientX < innerWidth * .45 && !stick) stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; else if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', e => { if (!playing()) return; if (document.pointerLockElement === canvas) { look(e.movementX, e.movementY, .0024); return; } if (stick?.id === e.pointerId) { stick.x = e.clientX; stick.y = e.clientY; } else if (drag?.id === e.pointerId) { look(e.clientX - drag.x, e.clientY - drag.y, e.pointerType === 'mouse' ? .004 : .0062); drag.x = e.clientX; drag.y = e.clientY; } });
  for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, e => { if (stick?.id === e.pointerId) stick = null; if (drag?.id === e.pointerId) drag = null; if (hold && key.finger === e.pointerId) { hold = false; key.finger = null; letGo = performance.now(); } });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing() && s.mode === 'play') pause(); });
  function buttons() {
    const tallScreen = H > W, r = tallScreen ? 46 : 38;
    return [{ id: 'eyes', label: 'Shut your eyes (hold Space)', pressed: () => !!s?.shut, click: () => { if (performance.now() - letGo < 500) return; if (s.first) want(false); else hold = !hold; }, x: W - r - 10, y: H - r - (tallScreen ? 16 : 18), w: r, h: r }, { id: 'pause', label: 'Pause', click: pause, x: W - 22, y: 6, w: 16, h: 16 }];
  }
  return { start, leave, frame, key, controls: buttons, pause, path, record, get on() { return on; }, get state() { return s; }, get result() { return result; }, get free() { return free; } };
})();

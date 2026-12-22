'use strict';
// Decorating the big tree, up close and all the way round: wind the lights, hang the ornaments, drop the star, light it up.
// A spot on the tree is an angle around it (degrees) and a height u, from 0 at the lowest branches to 1 at the tip.
const Trim = (() => {
  const RED_INK = '#a8323f', BROWN = '#4a2a2c', TIERS = 6, STEPS = 144, TURNS = 4, GAP = .15, WIND = 1.9, MOST = 40, FEWEST = 6, FOOT = 200, REAR = 122;
  const ROUND = Math.PI * 2, LENGTH = Math.ceil(TURNS * ROUND / GAP), rad = d => d / 180 * Math.PI;
  const KINDS = [                                        // name, more than one, its picture, its colours, and the two pixels it becomes from far away
    { name: 'red bauble', many: 'red baubles', rows: ['...g...', '..ogo..', '.odrro.', 'odrrhro', 'odrrrro', 'oddrrro', '.oddro.', '..ooo..'], pal: { g: '#ffd86b', d: '#8f2436', r: '#d8383f', h: '#ffc9b8' }, far: ['#e8483f', '#ffb3a0'] },
    { name: 'gold bauble', many: 'gold baubles', rows: ['...g...', '..ogo..', '.odrro.', 'odrrhro', 'owwwwwo', 'oddrrro', '.oddro.', '..ooo..'], pal: { g: '#fff0c0', d: '#b5762a', r: '#f0b03c', h: '#fff6d8', w: '#fff0c0' }, far: ['#ffc64a', '#fff3c4'] },
    { name: 'blue bauble', many: 'blue baubles', rows: ['...g...', '..ogo..', '.odrro.', 'odwrhwo', 'odrwrro', 'odwrwro', '.oddro.', '..ooo..'], pal: { g: '#ffd86b', d: '#26508a', r: '#3f8fd0', h: '#d6f2ff', w: '#a5dcff' }, far: ['#4fa8e0', '#c9ecff'] },
    { name: 'bell', many: 'bells', rows: ['...r...', '..rrr..', '..oho..', '.odhyo.', '.odyyo.', 'oddyyyo', 'ooooooo', '...d...'], pal: { r: '#e8483f', h: '#fff6cf', y: '#ffc83c', d: '#c07a26' }, far: ['#ffd86b', '#e8483f'] },
    { name: 'candy cane', many: 'candy canes', rows: ['..ooo..', '.owrwo.', 'orowoo.', 'owo.oro', '....owo', '....oro', '....owo', '....oro', '.....o.'], pal: { w: '#fffaf0', r: '#e8483f' }, far: ['#fffaf0', '#e8483f'] },
    { name: 'gingerbread', many: 'gingerbreads', rows: ['..ooo..', '.obbbo.', '.okbko.', 'oobbboo', 'obwbwbo', '.obrbo.', '.obrbo.', 'obwobwo', 'ooo.ooo'], pal: { b: '#b8713a', k: '#3a2430', w: '#fff3dc', r: '#e8483f' }, far: ['#c98a52', '#fff3dc'] },
    { name: 'snowflake', many: 'snowflakes', rows: ['...w...', '.w.i.w.', '..wiw..', 'wiihiiw', '..wiw..', '.w.i.w.', '...w...'], pal: { w: '#ffffff', i: '#bfe6ff', h: '#6fb6e8' }, far: ['#ffffff', '#bfe6ff'] },
    { name: 'bow', many: 'bows', rows: ['oo...oo', 'orooohro'.slice(0, 7), 'orrkrro', 'oroooro', '.odod..', '.ro.or.', '.o...o.'], pal: { r: '#d2433f', h: '#ff9a86', k: '#8f2436', d: '#8f2436' }, far: ['#d2433f', '#ff9a86'] },
  ];
  const pictures = KINDS.map(k => { const c = sketch(9, 10); sprite(c.getContext('2d'), k.rows, { o: '#2a1a26', ...k.pal }, 1, 0); return c; });
  let run, scene, worn = null;
  let art = new Map(), artKey = '';

  /* ---------- the shape of the tree ---------- */
  const edge = (u, hw) => { const t = Math.min(TIERS - .001, (1 - u) * TIERS), tier = Math.floor(t); return hw * (tier + (t - tier) * 2 + .1) / (TIERS + 1.1); };
  const skin = (u, hw) => hw * ((1 - u) * TIERS + .62) / (TIERS + 1.1);                       // where things hang: through the middle of the branches
  function box() {
    const wide = W > H, pw = wide ? 132 : W - 16, ph = wide ? H - 18 : 136, px = wide ? W - pw - 9 : 8, py = wide ? 10 : H - ph - 9, x = Math.round(wide ? (W - pw - 12) / 2 : W / 2), base = wide ? H - 20 : py - 20;
    const tall = Math.round(Math.min(184, base - 30, (wide ? W - pw - 30 : W - 16) * 1.35)), hw = Math.round(tall * .35);
    return { wide, panel: { x: px, y: py, w: pw, h: ph }, x, base, tall, hw };
  }
  const place = (b, deg, u) => { const a = rad(deg) + run.spin, r = skin(u, b.hw), near = Math.cos(a); return { x: b.x + Math.sin(a) * r, y: b.base - 11 - u * (b.tall - 12) + near * r * .2, near }; };
  function spotAt(b, sx, sy) {                           // the front of the tree under this pixel
    let best = null, off = 4;
    for (let u = .02; u <= .95; u += .01) {
      const r = skin(u, b.hw), s = (sx - b.x) / r;
      if (Math.abs(s) > 1) continue;
      const near = Math.sqrt(1 - s * s), d = Math.abs(b.base - 11 - u * (b.tall - 12) + near * r * .2 - sy);
      if (d < off) { off = d; best = { a: ((Math.round((Math.asin(s) - run.spin) / Math.PI * 180) % 360) + 360) % 360, u: Math.round(u * 100) }; }
    }
    return best;
  }
  // The tree itself: over a thousand small fronds on a cone, painted once for each step of the turn.
  function fronds(b) {
    const list = [];
    for (let tier = 0; tier < TIERS; tier++) for (const f of [.1, .28, .46, .64, .82, .99]) {
      const u = 1 - (tier + f) / TIERS, r = edge(u + .0001, b.hw), n = Math.max(5, Math.ceil(r * ROUND / 3.6));
      for (let i = 0; i < n; i++) list.push({ a: (i + noise(i, tier * 9 + f * 7)) / n * ROUND, u, r: r * (.93 + noise(i, tier + f) * .13), f, n: noise(i * 3 + tier, f * 11), snow: noise(i, tier * 5 + f) });
    }
    return list;
  }
  function treeArt(b) {
    const key = `${b.tall} ${b.hw}`; if (key !== artKey) { art = new Map(); art.fronds = fronds(b); artKey = key; }
    const step = ((Math.round(run.spin / ROUND * STEPS) % STEPS) + STEPS) % STEPS;
    if (art.has(step)) return art.get(step);
    const w = b.hw * 2 + 24, low = b.tall + 1, c = sketch(w, b.tall + 26), p = c.getContext('2d'), cx = w >> 1, spin = step / STEPS * ROUND;
    rect(p, cx - 6, low - 14, 13, 24, WOOD.line); rect(p, cx - 5, low - 14, 11, 23, WOOD.dark); rect(p, cx, low - 14, 5, 23, WOOD.mid); rect(p, cx + 3, low - 14, 1, 23, WOOD.light);
    for (let y = 0; y < b.tall - 12; y++) { const u = 1 - y / (b.tall - 12), r = edge(u, b.hw) * .94; rect(p, cx - r, low - b.tall + y + 1, r * 2, 1, (1 - u) * TIERS % 1 < .2 ? '#0a262c' : '#103a3c'); }
    disc(p, cx, low - 11, Math.round(b.hw * .93), '#0c2b30', .2);
    const show = art.fronds.map(v => ({ ...v, near: Math.cos(v.a + spin), side: Math.sin(v.a + spin) })).filter(v => v.near > -.25).sort((v, q) => v.u - q.u || v.near - q.near);
    for (const { u, r, f, n, snow, near, side } of show) {
      const x = Math.round(cx + side * r), y = Math.round(low - 11 - u * (b.tall - 12) + near * r * .2 + (n - .5) * 4) - 2, light = side * .5 + near * .32 + (n - .5) * .55 + f * .16;
      const tone = light > .62 ? ['#6fbb7c', '#3f9468'] : light > .3 ? ['#3f9468', '#2a7657'] : light > 0 ? ['#2a7657', '#1c5a4c'] : ['#1c5a4c', '#134443'];
      const lean = Math.round(side * 1.6), heavy = f > .9 ? snow > .3 : f > .7 ? snow > .72 : snow > .95;
      rect(p, x - 2, y + 3, 5, 1, '#0e3336'); rect(p, x - 2, y, 5, 2, tone[1]); rect(p, x - 1 + lean, y + 2, 3, 1, tone[1]); rect(p, x + lean, y + 3, 1, 2, tone[1]); rect(p, x - 1, y, 2 + (n > .5), 1, tone[0]); rect(p, x + 1, y + 1, 1, 1, tone[0]);
      if (heavy) { rect(p, x - 2, y - 1, 4 + (snow > .75), 1, light > .1 ? SNOW.hi : SNOW.mid); rect(p, x - 1, y, 3, 1, light > .1 ? SNOW.light : SNOW.mid); }
      else if (u > .95) rect(p, x - 1, y - 1, 3, 1, SNOW.hi);
    }
    const made = { c, x: cx, y: low }; art.set(step, made); return made;
  }

  /* ---------- wishes: what the villagers hope to see ---------- */
  const count = (k, test = () => true) => run.items.filter(([kind, a, u]) => (k < 0 || kind === k) && test(u, a)).length;
  function makeWishes() {
    const kinds = KINDS.map((_, i) => i).sort(() => Math.random() - .5), n = 2 + Math.floor(Math.random() * 2);
    const pool = [
      { s: `${n} ${KINDS[kinds[0]].many}`, met: () => count(kinds[0]) >= n }, { s: `a ${KINDS[kinds[1]].name} near the top`, met: () => count(kinds[1], u => u > 62) > 0 },
      { s: `2 ${KINDS[kinds[2]].many} down low`, met: () => count(kinds[2], u => u < 34) > 1 }, { s: 'something on every side', met: () => [0, 1, 2, 3].every(q => count(-1, (u, a) => Math.floor(((a + 45) % 360) / 90) === q)) },
      { s: `${KINDS[kinds[3]].many} and ${KINDS[kinds[4]].many}`, met: () => count(kinds[3]) > 0 && count(kinds[4]) > 0 }, { s: '12 ornaments or more', met: () => run.items.length > 11 },
    ].filter(w => !w.met()).sort(() => Math.random() - .5);
    return ['fern', 'juno', 'pip'].slice(0, pool.length).map((who, i) => ({ who, name: { fern: 'Fern', juno: 'Juno', pip: 'Pip' }[who], ...pool[i], done: false }));
  }
  function checkWishes() { for (const w of run.wishes) { const met = w.met(); if (met && !w.done) { w.cheer = now + 1.8; Sound.play('jingle'); announce(`${w.name} loves it!`); } w.done = met; } }
  const announce = s => { document.getElementById('say').textContent = s; };

  /* ---------- playing ---------- */
  function start(first) {
    const t = worn || { lights: [], items: [], star: null };
    run = { first, step: 'lights', spin: 0, vel: 0, lights: [...t.lights], items: t.items.map(i => [...i]), star: t.star, wishes: [], kind: 0, on: 0, bells: 0, caught: 0, end: null, drag: null, aim: 50, line: '', lineUntil: 0, t: 0 };
    if (run.lights.length === LENGTH) run.step = 'hang';
    run.wishes = makeWishes();
  }
  const sparkle = i => ({ at: (i + 1.5) / 26 * TURNS * ROUND, u: .05 + .87 * (i + 1) / 27 + Math.sin(i * 1.15) * .045 });     // the way the lights want to go
  function wind() {                                      // the tree starts to turn; you steer the end of the string
    run.lights = []; run.caught = 0; run.next = 0; run.end = { at: 0, u: .04 }; run.want = .05; run.spin = 0; run.vel = 0; run.glint = []; Sound.play('select'); buildControls();
  }
  function go(step) { run.step = step; run.end = null; run.drag = null; run.vel = 0; run.t = 0; Sound.play('select'); if (step === 'star') { run.star = null; run.fall = null; } buildControls(); announce(TIPS[step]); }
  const TIPS = { lights: 'Steer the lights through the sparkles', hang: 'Pick an ornament, then click the tree. Drag to turn it', star: 'Drop the star when it is over the tip', show: 'Everybody is waiting. Light it up!' };
  function say(s) { run.line = s; run.lineUntil = now + 1.5; announce(s); }
  function hang(spot, b) {
    if (!spot) return;
    const p = place(b, spot.a, spot.u / 100), at = run.items.findIndex(([, a, u]) => { const q = place(b, a, u / 100); return q.near > 0 && Math.hypot(q.x - p.x, q.y - p.y) < 6; });
    if (at >= 0) { run.kind = run.items[at][0]; run.items.splice(at, 1); Sound.play('pop'); }              // take it back into your hand
    else if (run.items.length >= MOST) return say('The branches are full!');
    else { run.items.push([run.kind, spot.a, spot.u]); run.swing = { n: run.items.length - 1, at: now }; Sound.play('chime', Math.floor(spot.u / 12)); burst(p.x, p.y, 7); }
    checkWishes(); buildControls();
  }
  const burst = (x, y, n, c) => { if (!settings.calm) for (let i = 0; i < n; i++) { const a = Math.random() * ROUND, v = 12 + Math.random() * 26; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 8, drag: 2, grav: 40, life: .4 + Math.random() * .5, c }); } };
  const swinging = () => Math.sin(run.t * 2.3) * 44;
  function drop() { if (run.star === null && !run.fall) { run.fall = { x: swinging(), at: now }; Sound.play('move'); } }
  function lightUp() { run.step = 'lit'; run.t = 0; run.on = 0; Sound.play('tree'); buildControls(); }
  function reward() {
    const met = run.wishes.filter(w => w.done).length;
    return [[run.first ? 'The tree is ready' : 'Decorating', run.first ? 10 : 2], ...(met ? [[`${met} ${met > 1 ? 'wishes' : 'wish'} come true`, met * 3]] : []), ...(run.caught > 20 ? [['Neat lights', 3]] : []), ...(Math.abs(run.star) < 6 ? [['Perfect star', 3]] : [])];
  }
  const result = () => ({ lights: run.lights.length === LENGTH ? run.lights : [], items: run.items, star: run.star });
  function quit() { Sound.play('select'); Game.keepTrim(result()); open('village'); }
  function finish() { Sound.play('select'); Game.finishTrim(result(), run.bells); }

  function update(dt) {
    const b = box(); run.t += dt;
    if (run.end) {
      const e = run.end, held = run.keys || 0; if (held) run.want = Math.max(.02, Math.min(.96, run.want + held * dt * .34));
      e.at += WIND * dt; e.u += Math.max(-.2 * dt, Math.min(.2 * dt, run.want - e.u)); run.spin = -e.at;
      while (run.lights.length < LENGTH && run.lights.length * GAP <= e.at) run.lights.push(Math.round(e.u * 100));
      while (run.next < 26 && sparkle(run.next).at <= e.at) { const s = sparkle(run.next++); if (Math.abs(s.u - e.u) < .05) { run.caught++; run.glint.push(run.next - 1); Sound.play('chime', run.caught % 9); const q = place(b, s.at / Math.PI * 180, s.u); burst(q.x, q.y, 8); } }
      if (run.lights.length >= LENGTH) { run.end = null; say(run.caught > 20 ? 'Beautiful!' : run.caught > 12 ? 'Looking good!' : 'Wonderfully wonky!'); Sound.play('jingle'); buildControls(); }
      return;
    }
    if (run.step === 'lit') {
      if (!settings.calm) run.spin -= dt * .45;
      run.on = Math.min(1, run.on + dt / 2.4);
      if (!settings.calm && now > (run.pop || 0) && run.t > 1.6 && run.t < 9) { run.pop = now + .55; Sound.play('boom'); const x = b.x + (Math.random() - .5) * b.hw * 3, y = 18 + Math.random() * b.tall * .4, c = BULBS[Math.floor(Math.random() * 4)]; for (let i = 0; i < 40; i++) { const a = i / 20 * Math.PI, v = i < 20 ? 60 : 32; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.2, grav: 16, life: .8 + Math.random() * .7, c }); } }
      if (run.t > 3 && !run.bells) { run.bells = reward().reduce((n, [, v]) => n + v, 0); buildControls(); }
      return;
    }
    if (run.fall) {
      const y = (now - run.fall.at) * 1.9;
      if (y >= 1) {
        const off = run.fall.x; run.fall = null;
        if (Math.abs(off) > 13) { say('Whoops! Into the snow'); Sound.play('crunch'); }
        else { run.star = Math.round(off * 2.4); say(Math.abs(run.star) < 6 ? 'Perfect!' : 'Slightly crooked. Perfect!'); Sound.play('star'); burst(b.x, b.base - b.tall - 4, 22); buildControls(); }
      }
    }
    if (run.keys) run.aim = Math.max(3, Math.min(92, run.aim + run.keys * dt * 40));
    if (run.turn) run.vel += (run.turn * 1.9 - run.vel) * Math.min(1, dt * 8); else if (!run.drag?.moved) run.vel *= Math.exp(-dt * 4);
    if (!run.drag?.moved) run.spin += run.vel * dt;
  }
  function key(e) {
    const { code } = e, onButton = document.activeElement?.closest('#controls > button');
    if (code === 'Escape') { if (!e.repeat) run.step === 'lit' ? run.bells && finish() : quit(); return true; }
    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS') { run.keys = code === 'ArrowUp' || code === 'KeyW' ? 1 : -1; run.byKey = true; e.preventDefault(); return true; }
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') { if (!run.end && run.step !== 'lit') run.turn = code === 'ArrowLeft' || code === 'KeyA' ? -1 : 1; run.byKey = true; e.preventDefault(); return true; }
    const n = Number(/^(?:Digit|Numpad)([1-8])$/.exec(code)?.[1]);
    if (n && run.step === 'hang') { pickKind(n - 1); return true; }
    if ((code === 'Space' || code === 'Enter') && (!onButton || (run.step === 'hang' && run.byKey && code === 'Space'))) {
      e.preventDefault(); if (e.repeat) return true;
      if (run.step === 'star') drop(); else if (run.step === 'hang') hang({ a: ((Math.round(-run.spin / Math.PI * 180) % 360) + 360) % 360, u: Math.round(run.aim) }, box());
      return true;
    }
    return false;
  }
  function pickKind(i) { run.kind = i; Sound.play('pop'); announce(KINDS[i].name); }
  function listen() {
    const at = e => [e.clientX / css, e.clientY / css], steer = y => { const b = box(); run.want = Math.max(.02, Math.min(.96, (b.base - 11 - y) / (b.tall - 12))); };
    canvas.addEventListener('pointerdown', e => {
      if (screen !== 'trim' || e.button) return;
      const [x, y] = at(e); run.byKey = false;
      if (run.end) return steer(y);
      if (run.step === 'star') return drop();
      run.drag = { x, y, last: x, when: now, moved: false, touch: e.pointerType !== 'mouse' }; run.hover = [x, y];
    });
    addEventListener('pointermove', e => {
      if (screen !== 'trim') return;
      const [x, y] = at(e); run.hover = [x, y];
      if (run.end) return steer(y);
      const d = run.drag; if (!d) return;
      if (!d.moved && Math.abs(x - d.x) > (d.touch ? 7 : 4)) { d.moved = true; d.last = x; }
      if (d.moved) { const turn = (x - d.last) / box().hw; run.spin += turn; run.vel = run.vel * .6 + turn / Math.max(.008, now - d.when) * .4; if (now > d.when) d.when = now; d.last = x; }
    });
    addEventListener('pointerup', e => { const d = run?.drag; if (!d) return; run.drag = null; if (screen === 'trim' && !d.moved && run.step === 'hang') { const b = box(); hang(spotAt(b, d.x, d.y), b); } if (d.touch) run.hover = null; });
    addEventListener('pointercancel', () => { if (run) run.drag = null; });
    addEventListener('keyup', e => { if (!run) return; if (/^(ArrowUp|ArrowDown|KeyW|KeyS)$/.test(e.code)) run.keys = 0; if (/^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(e.code)) run.turn = 0; });
    addEventListener('blur', () => { if (run) run.keys = run.turn = 0; });
  }

  /* ---------- buttons ---------- */
  function controlsFor() {
    const b = box(), { x, y, w, h } = b.panel, low = y + h - 20, half = (w - 14) >> 1, board = (id, label, at, wide, click, more) => ({ id, label, board: true, x: at, y: low, w: wide, h: 16, click, ...more });
    const leave = board('quit', 'Leave', x + 5, half, quit), next = (label, click, disabled) => board('next', label, x + 9 + half, half, click, { disabled, note: disabled ? 'not yet' : '' });
    if (run.step === 'lit') return run.bells ? [board('home', 'To the village', x + 5, w - 10, finish)] : [{ id: 'wait', label: 'The lights are coming on', x: 0, y: 0, w: 1, h: 1, click() {} }];
    if (run.step === 'lights') { const done = run.lights.length === LENGTH && !run.end; return run.end ? [leave] : done ? [{ ...board('again', 'Wind again', x + 5, half + 4, wind) }, { ...next('Next', () => go('hang')), x: x + 13 + half, w: half - 4 }] : [leave, next('Start', wind)]; }
    if (run.step === 'star') return run.star === null ? [leave, next('Drop!', drop)] : [board('again', 'Again', x + 5, half, () => go('star')), next('Next', () => go('show'))];
    if (run.step === 'show') return [board('back', 'Back', x + 5, half, () => go('hang')), next('Light it!', lightUp)];
    const cols = b.wide ? 4 : 8, size = Math.floor((w - 10) / cols), top = y + 27;
    return [...KINDS.map((k, i) => ({ id: 'orn' + i, label: k.name, orn: i, pressed: () => run.kind === i, x: x + 5 + i % cols * size, y: top + Math.floor(i / cols) * 24, w: size - 2, h: 22, click: () => pickKind(i) })),
      { id: 'relight', label: 'Lights', board: true, x: x + 5, y: low - 19, w: half, h: 15, click: () => go('lights') }, { id: 'clear', label: 'Clear', board: true, disabled: !run.items.length, x: x + 9 + half, y: low - 19, w: half, h: 15, click: () => { run.items = []; Sound.play('crunch'); checkWishes(); buildControls(); } },
      leave, next('Next', () => { if (run.items.length >= FEWEST) go('star'); else say(`Hang ${FEWEST - run.items.length} more`); }, false)];
  }

  /* ---------- drawing ---------- */
  function stage(b) {
    View.shoot({ x: 0, y: FOOT, sx: b.x, sy: b.base + 2, depth: 130, slant: 1.05 });
    const key = [W, H, Q, b.x, b.base].join(); if (scene?.key === key) return scene.set;
    const set = villageStage({ rear: REAR, homes: [['workshop', -210, 160], ['tower', -112, 152], ['granny', 60, 158], ['post', 172, 170]], lamps: [[-128, 188], [150, 186]], props: [['crates', -96, 192], ['barrels', 98, 196]], trodden: tread => { for (let a = 0; a < 6.28; a += .1) for (const r of [66, 80]) tread(Math.cos(a) * r, FOOT + 6 + Math.sin(a) * r * .32); } });
    set.shadows(); scene = { key, set }; return set;
  }
  const FANS = [['fern', 'granny', -84, 206], ['juno', 'kidA', -66, 214], ['pip', 'postie', 84, 208], ['wick', 'lamplighter', 104, 202], ['bram', 'kidB', 68, 216]], fans = FANS.map(() => ({}));
  function wire(b, front) {                              // the string: a dark cord with a bulb at every other step
    let last = null; const n = run.lights.length, up = run.step === 'lit' ? run.on * 1.15 : run.step === 'lights' ? 1 : .55;
    for (let i = 0; i < n; i++) {
      const u = run.lights[i] / 100, p = place(b, i * GAP / Math.PI * 180, u), shown = front ? p.near > -.12 : p.near < -.2; if (!shown) { last = null; continue; }
      if (last) for (let k = 1; k <= 4; k++) { const f = k / 4; rect(g, last.x + (p.x - last.x) * f, last.y + (p.y - last.y) * f + Math.sin(f * Math.PI) * 1.4, 1, 1, '#0c2529'); }
      last = p; if (i % 2) continue;
      const c = BULBS[(i >> 1) % 4], on = u > up ? 0 : settings.calm || run.step !== 'lit' ? 1 : Math.sin(now * 3 + i * 1.9) > -.6 ? 1 : .4, x = Math.round(p.x), y = Math.round(p.y + 1);
      rect(g, x, y - 1, 2, 1, '#22182c'); rect(g, x, y, 2, 3, on ? c : '#5a6480'); if (on) { rect(g, x + 1, y, 1, 1, '#fffaf0'); glow(g, x, y + 1, run.step === 'lit' ? 11 : 7, c, on * (run.step === 'lit' ? .6 : .35)); }
    }
  }
  function star(x, y, tilt, on) {                        // a solid gold star, five folds, turned by tilt degrees
    const t = rad(tilt), R = 11, point = i => { const r = i % 2 ? R * .45 : R, a = -Math.PI / 2 + i * Math.PI / 5 + t; return [Math.cos(a) * r, Math.sin(a) * r]; };
    if (on) glow(g, x, y, 34, '#ffd86b', .75);
    for (let v = -12; v <= 12; v++) for (let u = -12; u <= 12; u++) for (let i = 0; i < 10; i++) {
      const [ax, ay] = point(i), [bx, by] = point(i + 1), d = ax * by - ay * bx, s = (u * by - v * bx) / d, q = (ax * v - ay * u) / d;
      if (s < 0 || q < 0 || s + q > 1.12) continue;
      rect(g, x + u, y + v, 1, 1, s + q > 1 ? '#7a4a22' : i % 2 ? '#ffd86b' : ax + bx > 0 ? '#fff0a8' : '#e0a03a'); break;
    }
  }
  function stamp(kind, p, tilt = 0, size = 1) {
    const w = 9 * Math.max(.45, p.near) ** .5 * size, x = p.x - w / 2;
    g.drawImage(pictures[kind], Math.round((x + tilt) * Q) / Q, Math.round((p.y - 1) * Q) / Q, w, 10 * size);
  }
  function draw(time) {
    const b = box(), set = stage(b), cheer = run.step === 'lit' && run.t > 1.4, t = treeArt(b);
    const people = FANS.map(([id, look, x, y], i) => ({ y, draw: () => View.stand(fans[i], x, y, [-16, -40, 32, 46], () => { const w = run.wishes.find(w => w.who === id), glad = cheer || now < (w?.cheer || 0), hop = glad && !settings.calm ? Math.round(Math.abs(Math.sin(now * 7 + i)) * 4) : 0; footShadow(g, x, y); figure(g, x, y - hop, LOOKS[look], { view: glad ? 'down' : 'side', flip: x > 0, pose: glad ? 'cheer' : 'idle', k: Math.floor(now * (glad ? 7 : 1.3) + i) % 2, blink: (now + i) % 3.7 < .13 }); }) }));
    set.draw([...people.filter(p => p.y < 205), { y: FOOT + 5, draw() {
      disc(g, b.x, b.base + 3, Math.round(b.hw * .95), '#33508a', .24);
      g.drawImage(t.c, b.x - t.x, b.base - t.y);
      wire(b, true);
      const list = run.items.map((v, i) => ({ v, i, p: place(b, v[1], v[2] / 100) })).filter(({ p }) => p.near > .02).sort((m, n) => m.p.near - n.p.near);
      for (const { v, i, p } of list) { const s = run.swing?.n === i ? now - run.swing.at : 9; stamp(v[0], p, s < 1.2 && !settings.calm ? Math.sin(s * 14) * (1.2 - s) * 2.4 : 0); }
      if (run.star !== null) star(b.x + Math.round(run.star / 12), b.base - b.tall - 4, run.star, run.step === 'lit' && run.on > .85);
      for (const [dx, w, h, c, r] of [[-46, 17, 13, '#d2433f', '#f7efe2'], [-25, 13, 10, '#4fa36b', '#ffd86b'], [14, 18, 14, '#3f86a8', '#ffd86b'], [36, 13, 10, '#c9626c', '#fffaf0']]) giftArt(g, b.x + Math.round(dx * b.hw / 62), b.base + 10, w, h, c, r);
    } }, ...people.filter(p => p.y >= 205)], time);
    if (run.step === 'lit') glow(g, b.x, b.base - Math.round(b.tall * .4), 120, '#ffb45c', run.on * .22);

    if (run.end) {                                       // the end of the string, and the sparkles still to come
      const e = run.end, p = place(b, e.at / Math.PI * 180, e.u);
      for (let i = run.next; i < 26; i++) { const s = sparkle(i), q = place(b, s.at / Math.PI * 180, s.u); if (s.at - e.at > 1.75) break; const big = settings.calm || Math.sin(now * 8 + i) > 0; glow(g, Math.round(q.x), Math.round(q.y), 14, '#ffe98f', .85); sprite(g, big ? ['....o....', '...owo...', '...oyo...', '.ooywyoo.', 'owywwwywo', '.ooywyoo.', '...oyo...', '...owo...', '....o....'] : ['.........', '....o....', '...owo...', '..oywyo..', '.owwwwwo.', '..oywyo..', '...owo...', '....o....', '.........'], { o: '#7a4a22', w: '#fffaf0', y: '#ffd86b' }, q.x - 4, q.y - 4); }
      glow(g, Math.round(p.x), Math.round(p.y), 14, '#ffffff', .5); disc(g, p.x, p.y, 3, WOOD.line); disc(g, p.x, p.y, 2, '#fff6cf');
      const wy = b.base - 11 - run.want * (b.tall - 12) + skin(run.want, b.hw) * .2; sprite(g, ['a..', 'aa.', 'aaa', 'aa.', 'a..'], { a: '#ffd86b' }, b.x - skin(run.want, b.hw) - 12, wy - 2);
    }
    if (run.step === 'hang' && !run.drag?.moved) {        // what is in your hand, and where it would go
      const spot = run.byKey ? { a: -run.spin / Math.PI * 180, u: run.aim } : run.hover && spotAt(b, ...run.hover);
      if (spot) { const p = place(b, spot.a, spot.u / 100); glow(g, Math.round(p.x), Math.round(p.y + 3), 11, '#fff3c4', .5); g.globalAlpha = .75; stamp(run.kind, p); g.globalAlpha = 1; }
    }
    if (run.step === 'star' && run.star === null) {
      const top = b.base - b.tall - 4, f = run.fall, x = b.x + Math.round(f ? f.x : swinging()), from = Math.max(16, top - 34), y = f ? from + (Math.min(1, (now - f.at) * 1.9) ** 2) * (Math.abs(f.x) > 13 ? b.base - from : top - from) : from;
      if (!f) { rect(g, b.x, 0, 1, 2, WOOD.line); for (let k = 0; k <= from - 9; k++) rect(g, b.x + (x - b.x) * (k / Math.max(1, from - 9)), k, 1, 1, '#e0ad72'); }
      star(x, Math.round(y), f ? (now - f.at) * 90 * Math.sign(f.x) * (Math.abs(f.x) > 13) : swinging() * .3, true);
    }
    drawSparks(); snowfall(time);
    if (run.line && now < run.lineUntil) speech(g, run.line, b.x, Math.max(22, b.base - b.tall - 6));
    drawPanel(b);
  }
  function drawPanel(b) {
    const { x, y, w, h } = b.panel, steps = ['lights', 'hang', 'star', 'show'], at = Math.min(3, Math.max(0, steps.indexOf(run.step === 'lit' ? 'show' : run.step)));
    panel(g, x, y, w, h);
    text(g, ['Wind the lights', 'Hang the ornaments', 'Top it with a star', run.step === 'lit' ? 'Merry Christmas!' : 'Ready?'][at], x + 6, y + 6, RED_INK);
    steps.forEach((_, i) => { rect(g, x + 6 + i * 11, y + 18, 9, 3, WOOD.line); rect(g, x + 7 + i * 11, y + 19, 7, 1, i < at ? '#4fa36b' : i === at ? '#ffb43c' : '#cdb692'); });
    let ty = y + 28; const lines = (s, c = BROWN) => { for (const l of wrapText(s, w - 12)) { text(g, l, x + 6, ty, c); ty += 10; } };
    if (run.step === 'lights') {
      if (run.end || run.lights.length === LENGTH) { lines(`Sparkles: ${run.caught} of 26`); rect(g, x + 6, ty + 2, w - 12, 6, WOOD.line); rect(g, x + 7, ty + 3, w - 14, 4, '#e0c793'); rect(g, x + 7, ty + 3, (w - 14) * run.lights.length / LENGTH, 4, '#4fa36b'); ty += 14; }
      if (run.end || run.lights.length < LENGTH) lines('The tree turns by itself. Move up and down to catch the sparkles.'); else lines('All wrapped up!');
    } else if (run.step === 'star') lines(run.star === null ? 'The star swings on a rope. Drop it right over the tip!' : Math.abs(run.star) < 6 ? 'Straight as a candle.' : 'A little crooked. It has character.');
    else if (run.step === 'show') lines('The whole village came to watch.');
    else if (run.step === 'lit') { if (run.bells) { for (const [s, n] of reward()) { text(g, s, x + 6, ty, BROWN); const v = String(n); text(g, v, x + w - 7 - textWidth(v), ty, RED_INK); ty += 11; } ty += 3; bellIcon(g, x + 6, ty - 2); text(g, `${run.bells} bells`, x + 19, ty, RED_INK); } }
    else {
      for (const c of controls) if (c.orn !== undefined) {
        const on = run.kind === c.orn, hot = isHot(c); rect(g, c.x, c.y, c.w, c.h, on ? RED_INK : WOOD.mid); rect(g, c.x + 1, c.y + 1, c.w - 2, c.h - 2, on ? '#fff3c4' : hot ? '#fbe6bd' : '#e6c890'); g.drawImage(pictures[c.orn], c.x + ((c.w - 18) >> 1), c.y + 2 - (on ? 1 : 0), 18, 20);
      }
      ty = y + 27 + (b.wide ? 52 : 27);
      for (const v of run.wishes) { const c = v.done ? '#3c8a52' : BROWN; sprite(g, v.done ? ['....a', '...aa', 'a.aa.', 'aaa..', '.a...'] : ['.a.a.', 'aaaaa', 'aaaaa', '.aaa.', '..a..'], { a: v.done ? '#3c8a52' : '#e07f83' }, x + 6, ty + 1); wrapText(`${v.name}: ${v.s}`, w - 22).forEach(l => { text(g, l, x + 15, ty, c); ty += 9; }); ty += b.wide ? 3 : 1; }
    }
    for (const c of controls) if (c.board) drawBoard(c);
  }

  /* ---------- on the real tree in the square: the same decorations, small ---------- */
  function onTree(p, x, base, tall, hw, level) {
    const at = (a, u) => { const r = skin(u, hw) * .94; return [Math.round(x + Math.sin(a) * r), Math.round(base - 9 - u * (tall - 10)), Math.cos(a)]; };
    worn.lights.forEach((u, i) => { const [px, py, near] = at(i * GAP, u / 100); if (near < 0 || i % 2) return; const c = BULBS[(i >> 1) % 4]; rect(p, px, py, 1 + (near > .5), 2, level > .1 ? c : '#4a5a78'); if (level > .1 && i % 4 === 0) glow(p, px, py, 5, c, level * .4); });
    for (const [k, a, u] of worn.items) { const [px, py, near] = at(rad(a), u / 100); if (near < 0) continue; rect(p, px - 1, py, 4, 4, '#1c1626'); rect(p, px - 1, py, 3, 3, KINDS[k].far[0]); rect(p, px, py, 1, 1, KINDS[k].far[1]); }
  }
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  function check(t) {                                    // decorations from a saved game, or null
    if (!t || !Array.isArray(t.lights) || !Array.isArray(t.items)) return null;
    const lights = t.lights.length === LENGTH && t.lights.every(u => whole(u, 0, 100)) ? t.lights : [], items = t.items.filter(i => Array.isArray(i) && whole(i[0], 0, KINDS.length - 1) && whole(i[1], 0, 359) && whole(i[2], 0, 100)).slice(0, MOST).map(i => i.slice(0, 3));
    return { lights, items, star: whole(t.star, -45, 45) ? t.star : null };
  }
  return { start, update, draw, key, listen, controls: controlsFor, onTree, check, wear(t) { worn = t; }, get worn() { return worn; }, get run() { return run; } };
})();

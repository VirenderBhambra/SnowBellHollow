'use strict';
// The night mail: wagons roll away from you through three switches, and each has to end up in the shed with its own sign.
// The yard is laid out flat: sheds on the line y = 0, the near switch at y = NEAR, the two far ones at y = MID.
const Mail = (() => {
  const NEAR = 215, MID = 130, START_Y = 320, SHEDS = [-99, -33, 33, 99], LIVES = 3, NEEDED = 8, PARCEL = ['#33204e', '#5a3a84', '#8a62b8', '#d8b8f4'];
  const KEEPERS = ['postie', 'ranger', 'miner', 'marlow'], YAY = ['Lovely!', 'Mine!', 'Spot on!', 'Ta!'];
  const OOPS = [['Who sent me a trout?', 'This is a cave bat!'], ['Trees do not wear socks!', 'A cake? For a pine?'], ['Skates? In a cave?', 'I ordered a lamp!'], ['The fish cannot read!', 'That letter just sank!']];
  const SWITCHES = [['near', 'Near switch'], ['left', 'Left switch'], ['right', 'Right switch']];
  let run, scene;
  const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const trackX = (side, end, y) => y > MID ? side * 66 * ease((NEAR - y) / (NEAR - MID - 6)) : side * 66 + end * 33 * ease((MID - y) / (MID - 34));
  const shedOf = (side, end) => (side > 0 ? 2 : 0) + (end > 0 ? 1 : 0);

  function aim() {                                       // the sheds and the near switch keep their place on every shape of screen
    const k = Math.min(1.2, W / 284, H / 235), big = 1.7, far = NEAR * k / (1 - 1 / big), reach = .38 * H / (k * (big - 1)), sky = .41 * H - reach * k;
    View.shoot({ x: 0, y: far * (1 / k - 1), sx: W / 2, sy: sky + reach, depth: far, slant: reach / far });
  }
  function build() {
    if (scene?.w === W && scene.h === H) return scene;
    const set = villageStage({ rear: -70, homes: [...SHEDS.map((x, i) => ['shed' + i, x - 30, 0]), ['signal', -212, -14], ['depot', 170, -22]], lamps: [[-142, 8], [142, 8], [-128, 176], [128, 176]],
      props: [['wagon', -176, 64, 1], ['wagon', 182, 72, 3], ['watertower', -232, 44], ['trolley', 160, 22], ['crates', -158, 18], ['barrels', 216, 26], ['buffer', -140, 66], ['trunk', -108, 172], ['sacks', 104, 170], ['woodpile', 170, 150], ['casetree', -176, 156], ['gifts', 78, 238], ['axe', -76, 226], ['barrels', 116, 262], ['crates', -122, 262]],
      trodden(tread) { for (let x = -130; x < 131; x += 5) tread(x, 14); for (let y = 140; y < 330; y += 7) for (const x of [-26, 26, -52, 60]) tread(x + noise(y, x + 60) * 14, y); } });
    const f = set.floor.getContext('2d'), line = (side, end, a, b) => { const out = []; for (let y = a; y >= b; y -= 4) out.push([trackX(side, end, y), y]); return out; };
    f.save(); f.translate(-set.x0, 70); layRails(f, [[-420, 66], [-150, 66]], 12); layRails(f, [[150, 74], [420, 74]], 12);
    for (const side of [-1, 1]) for (const end of [-1, 1]) layRails(f, line(side, end, MID, -4), 13);
    for (const side of [-1, 1]) layRails(f, line(side, 1, NEAR, MID), 13);
    layRails(f, [[0, 460], [0, NEAR]], 13); f.restore();
    set.shadows();
    return scene = { w: W, h: H, set, line };
  }

  /* ---------- the night ---------- */
  function start() {
    run = { points: [-1, -1, 1], ice: [0, 0, 0], wagons: [], next: [], made: 0, sorted: 0, streak: 0, longest: 0, lives: LIVES, gap: 0, time: 0, over: 0, done: false, line: null, pops: [], shake: [0, 0, 0, 0], happy: [0, 0, 0, 0] };
    while (run.next.length < 3) order();
  }
  function order() {
    const n = run.made++, last = run.next.at(-1)?.to;
    let to; do to = Math.floor(Math.random() * 4); while (to === last && Math.random() < .75);
    run.next.push({ to, secret: n > 9 && n % 5 === 0, close: n > 5 && n % 4 === 2 });
  }
  const pace = () => Math.min(82, 44 + run.sorted * .8) * (settings.calm ? .8 : 1);
  function flip(i) {
    if (run.done || run.over) return;
    if (run.ice[i] > 0) { run.ice[i]--; Sound.play(run.ice[i] ? 'crunch' : 'light'); if (!run.ice[i]) { document.getElementById('say').textContent = `${SWITCHES[i][1]} is free`; buildControls(); } return; }
    run.points[i] *= -1; Sound.play('clank'); buildControls();
  }
  function speak(who, words) { run.line = { who, words, until: run.time + 1.7 }; document.getElementById('say').textContent = words; }
  function arrive(w) {
    const at = shedOf(w.side, w.end), good = at === w.to;
    if (good) {
      run.sorted++; run.longest = Math.max(run.longest, ++run.streak); run.happy[at] = run.time + .9; Sound.play('chime', Math.min(8, run.streak - 1));
      run.pops.push({ x: SHEDS[at], at: run.time, words: run.streak > 2 ? `x${run.streak}` : '+1' });
      if (run.sorted % 4 === 0) speak(at, YAY[at]);
      if (run.sorted % 20 === 0 && run.lives < LIVES) { run.lives++; Sound.play('light'); speak(at, 'Have a new lantern!'); }
      if (run.sorted > 11 && run.sorted % 7 === 0) { const i = Math.floor(Math.random() * 3); run.ice[i] = 3; Sound.play('dark'); buildControls(); document.getElementById('say').textContent = `${SWITCHES[i][1]} froze. Hit it three times`; }
    } else {
      run.lives--; run.streak = 0; run.shake[at] = run.time + .5; Sound.play('boom'); speak(at, OOPS[at][run.lives % 2]);
      if (!run.lives) run.over = run.time + 1.6;
    }
  }
  function update(dt) {
    if (run.done) return;
    run.time += dt;
    if (run.over) { if (run.time > run.over) end(); return; }
    const step = pace() * dt; run.gap -= step;
    if (run.gap <= 0) { const w = run.next.shift(); run.wagons.push({ ...w, y: START_Y, side: 0, end: 0 }); order(); run.gap = run.next[0].close ? 52 : Math.max(80, 170 - run.sorted * 2.4); }
    for (const w of run.wagons) {
      w.y -= step;
      if (!w.side && w.y <= NEAR) { w.side = run.points[0]; if (w.secret) { w.secret = false; w.to = shedOf(w.side, Math.random() < .5 ? -1 : 1); Sound.play('pop'); } }
      if (!w.end && w.y <= MID) w.end = run.points[w.side < 0 ? 1 : 2];
      if (w.y < 5 && !run.over) { w.gone = true; arrive(w); }
    }
    run.wagons = run.wagons.filter(w => !w.gone); run.pops = run.pops.filter(p => run.time - p.at < 1);
  }
  function end() {
    run.done = true; run.bells = Math.floor(run.sorted / 2) + Math.floor(run.longest / 5);
    run.short = Game.state.quest === 19 && run.sorted < NEEDED; run.record = Game.finishMail(run.sorted, run.bells, NEEDED); Sound.play('tree'); open('mail', 'home');
  }
  function quit() {
    Sound.play('select');
    if (!run.done && run.sorted) Game.finishMail(run.sorted, Math.floor(run.sorted / 2), NEEDED);
    open('village');
  }
  function key(e) {
    if (e.code === 'Escape') { if (!e.repeat) quit(); return true; }
    const i = { ArrowUp: 0, ArrowDown: 0, KeyW: 0, KeyS: 0, ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2 }[e.code];
    if (i === undefined || run.done) return false;
    if (!e.repeat) flip(i);
    return true;
  }

  /* ---------- what is drawn ---------- */
  const wagonArt = new Map(), signs = [-1, 0, 1, 2, 3].map(i => { const c = sketch(17, 17); postSign(c.getContext('2d'), 8, 8, i, 7); return c; });
  function wagonModel(kind, turn, z) {
    const id = [kind, turn, z].join();
    if (!wagonArt.has(id)) {
      if (wagonArt.size > 500) wagonArt.clear();
      const { box } = Solid, c = kind < 0 ? PARCEL : POSTS[kind].c, top = Math.ceil(26 * z), half = Math.ceil(19 * z), low = Math.ceil(16 * z);
      const faces = [...box([-6, 3, -11], [6, 5, 11], ['#141c3a', '#26345e', '#3f5590', '#7f98cc']), ...box([-7, 5, -11], [7, 14, 11], c), ...box([-7.3, 8.6, -11.3], [7.3, 9.6, 11.3], GOLD), ...box([-8, 14, -12], [8, 15.6, 12], c.map(t => blend(t, '#1c1a34', .3))), ...box([-6.8, 15.6, -10.6], [6.8, 16.8, 10.6], ['#86a7d0', '#b4cee6', '#dcebf5', '#eef7ff']), ...box([-5, 16.8, 2.5], [0, 20.4, 7.5], ['#5c1a30', '#96293c', '#d2433f', '#ff9a86']), ...box([-3.2, 16.8, 2.3], [-1.8, 20.7, 7.7], GOLD), ...box([1.5, 16.8, 4], [5.5, 19.4, 8.5], ['#173f38', '#25684f', '#3f9a6a', '#8fd6a0']), ...box([3, 16.8, 3.8], [4, 19.7, 8.7], WHITE), ...box([-3.4, 5, 10], [3.4, 12.5, 11.4], TIMBER)];
      const parts = [-7, 7].flatMap(l => [-1, 1].map(s => [[s * 5.4, 2.6, l], [s * 6, 2.6, l], 2.5, 2.5, IRON]));
      wagonArt.set(id, { half, top, z, art: Solid.paint(parts, { yaw: -Math.PI / 2 + turn / 24 * Math.PI * 2, size: z, half, top, low, rise: .62, faces }) });
    }
    return wagonArt.get(id);
  }
  function drawWagon(w) {
    const x = trackX(w.side, w.end, w.y), k = View.s(w.y) * 1.15, fine = Math.min(2, Q), z = Math.round(k * fine * 5) / 5, dx = trackX(w.side, w.end, w.y - 4) - trackX(w.side, w.end, w.y + 4);
    const { art, half, top } = wagonModel(w.secret ? -1 : w.to, Math.round(Math.atan2(dx, 8) / (Math.PI * 2) * 24), z), n = k / z, sx = View.X(x, w.y), sy = View.Y(w.y);
    g.globalAlpha = Math.min(1, (w.y - 2) / 12);
    g.drawImage(art, sx - (half + .5) * n, sy - (top + .5) * n, art.width * n, art.height * n);
    const s = 17 * k, up = 19 * k; rect(g, sx - k / 2, sy - up - 2, Math.max(1, k), 6 * k, WOOD.line); g.drawImage(signs[w.secret ? 0 : w.to + 1], sx - s / 2, sy - up - s, s, s);
    g.globalAlpha = 1;
  }
  function drawRoutes(line) {                            // the way that is open glows along both rails
    const lit = (side, end, a, b, ice) => { for (const [x, y] of line(side, end, a, b)) { const k = View.s(y), beat = settings.calm ? 1 : .55 + .45 * Math.sin(run.time * 7 + y * .12); g.globalAlpha = .45 + beat * .55; for (const s of [-6.5, 6.5]) rect(g, View.X(x + s, y) - k, View.Y(y), 2 * k, Math.max(1, 1.5 * k), ice ? '#9fe0ff' : '#ffd86b'); } g.globalAlpha = 1; };
    lit(run.points[0], 1, NEAR, MID + 6, run.ice[0]); lit(-1, run.points[1], MID - 4, 12, run.ice[1]); lit(1, run.points[2], MID - 4, 12, run.ice[2]);
  }
  const levers = [{}, {}, {}], keepers = [{}, {}, {}, {}];
  function lever(i) {
    const [x, y] = [[24, NEAR + 6], [-38, MID - 6], [38, MID - 6]][i];
    return { y, draw: () => View.stand(levers[i], x, y, [-16, -34, 33, 40], p => {
      const d = run.points[i], ice = run.ice[i], hot = controls.find(c => c.id === SWITCHES[i][0]);
      footShadow(p, x, y); rect(p, x - 6, y - 5, 13, 5, WOOD.line); rect(p, x - 5, y - 4, 11, 3, '#6b7492'); rect(p, x - 5, y - 4, 11, 1, '#e6ecfa');
      limb(p, x, y - 5, x + d * 7, y - 20, 3, WOOD.line); limb(p, x, y - 5, x + d * 7, y - 20, 1, '#c3cbe0'); disc(p, x + d * 7, y - 21, 3, WOOD.line); disc(p, x + d * 7, y - 21, 2, hot && isHot(hot) ? '#fff6cf' : '#d2433f');
      for (let j = 0; j < 5; j++) rect(p, x + d * (4 - j) - (d < 0 ? 0 : 1) - d * 2, y - 31 + j, 2, 1, '#ffd86b'), rect(p, x + d * (4 - j) - (d < 0 ? 0 : 1) - d * 2, y - 27 - j + 4, 2, 1, '#ffd86b');
      if (ice) { p.globalAlpha = .62; rect(p, x - 9, y - 24, 19, 24, '#8fdcff'); rect(p, x - 7, y - 26, 15, 2, '#c0f0ff'); p.globalAlpha = 1; rect(p, x - 7, y - 22, 2, 14, '#ffffff'); if (ice < 3) limb(p, x + 5, y - 22, x - 3, y - 9, 1, '#ffffff'); if (ice < 2) limb(p, x - 5, y - 18, x + 7, y - 6, 1, '#ffffff'); }
    }) };
  }
  function keeper(i) {
    const x = SHEDS[i] + 25, y = 11, glad = run.happy[i] > run.time, cross = run.shake[i] > run.time;
    return { y, draw: () => View.stand(keepers[i], x + (cross && !settings.calm ? Math.sin(run.time * 50) * 1.5 : 0), y, [-20, -46, 41, 52], p => { footShadow(p, x, y); figure(p, x, y, LOOKS[KEEPERS[i]], { view: 'down', pose: glad ? 'cheer' : cross ? 'wave' : 'idle', k: Math.floor(run.time * (glad || cross ? 7 : 1.3) + i) % 2, blink: (run.time + i) % 3.7 < .13 }); }) };
  }
  const box = () => { const w = Math.min(W - 16, 212), h = 92; return { x: (W - w) >> 1, y: (H - h) >> 1, w, h }; };
  function draw(time) {
    aim(); const { set, line } = build(), mid = W >> 1;
    const ground = { y: -60, draw: () => drawRoutes(line) };
    set.draw([ground, ...[0, 1, 2, 3].map(keeper), ...[0, 1, 2].map(lever), ...run.wagons.map(w => ({ y: w.y, draw: () => drawWagon(w) }))], time);
    snowfall(time);
    for (const p of run.pops) { const t = run.time - p.at; g.globalAlpha = Math.min(1, 2 - t * 2); const x = Math.round(View.X(p.x, 0)), y = Math.round(View.Y(0, 62) - (settings.calm ? 6 : t * 16)); textCentered(g, p.words, x + 1, y + 1, WOOD.line); textCentered(g, p.words, x, y, '#ffe27d'); g.globalAlpha = 1; }
    if (run.line && run.time < run.line.until && !run.done) speech(g, run.line.words, Math.round(View.X(SHEDS[run.line.who] + 25, 11)), Math.round(View.Y(11, 38)));
    const back = (x, y, w, h) => { g.fillStyle = 'rgba(20,16,40,.72)'; g.fillRect(x, y, w, h); };
    if (!run.done) {
      const s = `${run.sorted} sorted`; back(5, 5, textWidth(s) + 10, 13); text(g, s, 10, 8, '#ffe27d');
      back(5, 20, LIVES * 10 + 6, 13); for (let i = 0; i < LIVES; i++) { const x = 9 + i * 10, on = i < run.lives; rect(g, x + 2, 22, 2, 1, '#c3cbe0'); rect(g, x, 23, 6, 8, '#3a2030'); rect(g, x + 1, 24, 4, 6, on ? '#ffc75c' : '#5a4a60'); if (on) { rect(g, x + 2, 26, 2, 3, '#fff6cf'); glow(g, x + 3, 27, 7, '#ffb84a', .5); } }
      const y = H - 25; back(5, y, 84, 20); text(g, 'Next', 9, y + 7, '#fff3dc'); run.next.forEach((w, i) => g.drawImage(signs[w.secret ? 0 : w.to + 1], 33 + i * 18, y + 2));
      if (run.time < 7) { const tip = matchMedia('(pointer: coarse)').matches ? 'Tap a switch to flip it' : 'Click a switch, or use the arrows', w = textWidth(tip) + 12, x = (W - w) >> 1, ty = W > 330 ? H - 21 : H - 43; back(x, ty, w, 14); textCentered(g, tip, W / 2, ty + 3, '#fff3dc'); }
    } else {
      const b = box(); panel(g, b.x, b.y, b.w, b.h);
      textCentered(g, run.record ? 'Best night yet!' : 'The mail is out!', mid, b.y + 9, '#a8323f');
      textCentered(g, `${run.sorted} sorted, ${run.bells} bells`, mid, b.y + 25, '#4a2a2c'); textCentered(g, `Longest run: ${run.longest}`, mid, b.y + 38, '#4a2a2c');
      textCentered(g, run.short ? `Marlow needs ${NEEDED}. Again!` : `Best: ${Game.state.mailBest} wagons`, mid, b.y + 51, '#4a2a2c');
    }
    controls.filter(c => c.board).forEach(drawBoard);
  }
  function controlsFor() {
    if (run.done) { const b = box(), y = b.y + b.h - 23; return [{ id: 'home', label: 'To the yard', board: true, x: (W >> 1) - 86, y, w: 82, h: 16, click: quit }, { id: 'again', label: 'Sort again', board: true, x: (W >> 1) + 4, y, w: 82, h: 16, click: () => { Sound.play('select'); start(); open('mail', 'near'); } }]; }
    aim(); const cut = Math.round(View.Y(NEAR - 42)), top = 36, say = i => `${SWITCHES[i][1]}: ${run.points[i] < 0 ? 'left' : 'right'}${run.ice[i] ? ', frozen' : ''}`;
    return [{ id: 'near', label: say(0), x: 0, y: cut, w: W, h: H - cut, click: () => flip(0) }, { id: 'left', label: say(1), x: 0, y: top, w: W >> 1, h: cut - top, click: () => flip(1) }, { id: 'right', label: say(2), x: W >> 1, y: top, w: W - (W >> 1), h: cut - top, click: () => flip(2) },
      { id: 'quit', label: 'Leave', board: true, x: W - 44, y: 8, w: 38, h: 14, click: quit }];
  }
  return { start, update, draw, key, controls: controlsFor, flip, get run() { return run; } };
})();

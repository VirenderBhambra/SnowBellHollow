'use strict';
// One evening in the Hollow. Everyone starts and ends indoors or off screen and every light the village
// turns on is turned off again, so the end of the loop is exactly its beginning.
const Life = (() => {
  const LOOP = 72, SPEED = 18;
  // Waypoints: [seconds, x from the big tree, y from the ground line]. 'L'/'R' are the screen edges;
  // a null time is worked out from walking speed.
  const lampRound = [[1, 77, 4], [2, 77, 12], [5, 29, 20], [6.2, 29, 20], [7.4, 42, 12], [8.6, 48, -7], [10, 48, -7], [11.5, 42, 14], [14.4, -22, 22], [15.6, -22, 22],
    [16.4, -22, 30], [20, -79, 28], [21.5, -79, 11], [22.8, -79, 11], [24, -79, 28], [26.4, -38, 31], [52, -38, 31], [53, -30, 34], [59, 77, 14], [60, 77, 4]];
  const kidRun = [[23, -84, 4], [24.4, -79, 28], [25.2, -60, 37], [28.6, -60, 37], [33, 12, 33], [52.4, 12, 33], [54, 18, 38], [58.6, -79, 29], [60, -84, 4]];
  const ACTORS = [
    { look: 'lamplighter', path: lampRound, carry: t => t < 60 ? 'pole' : '', lines: ['Evening!', 'One light at a time.', 'Mind the ice!'] },
    { animal: 'dog', path: lampRound, shift: .9, dx: -3, dy: 2, lines: ['Woof!', 'Arf!'] },
    { look: 'baker', path: [[null, 'R', 26], [16, 87, 20], [17, 87, 11], [20.2, 87, 11], [21, 87, 20], [null, 'R', 26]], carry: t => t < 18.6 ? 'cake' : '', lines: ['Fresh cake!', 'Still warm!'] },
    { look: 'granny', path: [[17.2, 75, 5], [17.8, 73, 11], [20, 73, 11], [20.8, 75, 5]], carry: t => t > 18.6 ? 'cake' : '', lines: ['Oh, lovely!', 'My favourite!'] },
    { look: 'granny', path: [[27, 77, 4], [28, 77, 14], [31.4, 40, 29], [52, 40, 29], [55, 77, 14], [56, 77, 4]], carry: t => t > 40 && t < 52 ? 'book' : '', lines: ['Have some cake!', 'Bundle up, dear.'] },
    { look: 'postie', path: [[null, 'L', 30], [11.4, -13, 30], [13.2, -13, 3], [14.8, -30, -10]], carry: () => 'gift', lines: ['Special delivery!', 'One for you!'] },
    { look: 'postie', path: [[27, -30, -10], [28.6, -13, 3], [30.4, -13, 29], [52, -13, 29], [54, -13, 3], [55.6, -30, -10]], lines: ['All delivered!', 'What a night!'] },
    { look: 'kidA', path: kidRun, lines: ['Catch me!', 'Snow! Snow!'] },
    { look: 'kidB', path: kidRun, shift: .7, dx: -9, dy: 2, lines: ['Wait for me!', 'Is it Santa?'] },
    { look: 'singerA', path: [[24, 40, -9], [25.8, 44, 13], [28.4, 27, 27], [52, 27, 27], [54.6, 44, 13], [56.4, 40, -9]], carry: t => t > 38 && t < 52 ? 'book' : '', lines: ['Fa la la!', 'Sing with us!'] },
    { look: 'singerB', path: [[25, 40, -9], [26.8, 44, 13], [29.6, -25, 27], [52, -25, 27], [55.6, 44, 13], [57.4, 40, -9]], carry: t => t > 38 && t < 52 ? 'book' : '', lines: ['La la la!', 'Merry Christmas!'] },
    { animal: 'rabbit', path: [[60, 'R', 36], [70, 'L', 33]], lines: ['!'] },
    { animal: 'fox', path: [[61.4, 'R', 37], [71.6, 'L', 34]], lines: ['Yip!'] },
  ];
  const TREE_ON = 36, SING_END = 51;
  // [second, light, on]
  const LIGHTS = [[5.6, 6, true], [9.4, 2, true], [15, 4, true], [15.4, 1, true], [22.2, 0, true], [TREE_ON, 5, true],
    [61, 4, false], [62.6, 1, false], [64.2, 0, false], [65.8, 2, false], [67.6, 5, false], [69.4, 6, false]];

  let t = 8, prints = [], notesAt = 0, lastPress = null, bubble = null;
  const things = { deer: 0, robin: 0, snowman: 0, presents: 0, moon: 0 };        // when each was last poked
  const since = name => now - things[name];
  for (const k in things) things[k] = -99;

  let deerAt = [0, 0], manAt = [0, 0];
  function layout() {                                            // fit the paths to this screen
    manAt = L.wide ? [L.village - 90, L.ground + 33] : [L.village - 58, L.ground + 66];
    deerAt = L.wide ? [View.local(Math.max(22, L.signX - 62), 0, L.ground + 4)[0], L.ground + 4] : [L.village + 74, L.ground + 42];
    const left = -L.village - 10, right = W - L.village + 10;
    for (const a of ACTORS) {
      const pts = a.path.map(([time, x, y]) => [time, x === 'L' ? left : x === 'R' ? right : x, y]);
      pts.forEach((p, i) => {
        if (p[0] !== null) return;
        const next = pts[i === 0 ? 1 : i - 1], span = Math.hypot(p[1] - next[1], p[2] - next[2]) / SPEED;
        p[0] = i === 0 ? Math.max(.2, next[0] - span) : Math.min(LOOP - .2, next[0] + span);
      });
      a.points = pts.map(([time, x, y]) => [time + (a.shift || 0), x + (a.dx || 0), y + (a.dy || 0)]);
      a.at = null; a.step = null;
    }
    prints = [];
  }
  function locate(a) {
    const p = a.points;
    if (t < p[0][0] || t >= p[p.length - 1][0]) return null;
    let i = 0; while (t >= p[i + 1][0]) i++;
    const [t0, x0, y0] = p[i], [t1, x1, y1] = p[i + 1], f = (t - t0) / (t1 - t0), moving = Math.hypot(x1 - x0, y1 - y0) > 1;
    const x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
    return { x: L.village + x, y: L.ground + y, moving, flip: moving && Math.abs(x1 - x0) > 1 ? x1 < x0 : a.look === 'lamplighter' && t < 27 ? t > 9 : x > 0,
      alpha: Math.min(1, (t - p[0][0]) / .35, (p[p.length - 1][0] - t) / .35) };
  }
  const frozen = () => settings.calm || Surprises.kind;
  function lightsAt(time) { const on = [false, false, false, true, false, false, false]; for (const [at, i, v] of LIGHTS) if (at <= time) on[i] = v; return on; }

  function addPrint(x, y, wide) { prints.push({ x: Math.round(x), y: Math.round(y), at: now, wide }); if (prints.length > 500) prints.shift(); }
  function update(dt) {
    if (settings.calm) t = 44;                                   // everyone gathered at the lit tree
    else if (!frozen()) {
      const before = t;
      t += dt;
      for (const [at, i, on] of LIGHTS) if (before < at && t >= at) setLight(i, on, i !== TREE || !on);
      if (t >= LOOP) t -= LOOP;
      if (t > TREE_ON + 3 && t < SING_END && now > notesAt) { notesAt = now + .55; const s = [-38, -25, -13, 27, 40][Math.floor(Math.random() * 5)]; sparks.push({ x: L.village + s, y: L.ground + 10, foot: L.ground + 29, vx: (Math.random() - .5) * 8, vy: -14, drag: .3, grav: 0, life: 1.8, note: true, c: BULBS[Math.floor(Math.random() * 4)] }); }
    }
    for (const a of ACTORS) {
      a.at = locate(a);
      if (!a.at) { a.step = null; continue; }
      if (!a.step || Math.hypot(a.at.x - a.step.x, a.at.y - a.step.y) > (a.animal ? 6 : 4)) {
        if (a.step && a.at.moving) { a.odd = !a.odd; addPrint(a.at.x + (a.odd ? 1 : -1), a.at.y + (a.odd ? 0 : -1), !a.animal); }
        a.step = { x: a.at.x, y: a.at.y };
      }
    }
    prints = prints.filter(p => now - p.at < 11);
  }

  function drawPrints() {
    for (const p of prints) {
      g.globalAlpha = Math.min(1, (11 - (now - p.at)) / 6) * .85;
      View.dot(p.x, p.y, p.wide ? 2 : 1, 1, SNOW.deep); View.dot(p.x, p.y + 1, p.wide ? 2 : 1, 1, SNOW.hi);
    }
    g.globalAlpha = 1;
  }
  function drawActor(a) {
    const { x, y, moving, flip, alpha } = a.at, gazing = Surprises.kind && !settings.calm;
    const cheering = gazing || (t > TREE_ON && t < TREE_ON + 3.2), happy = now < (a.until || 0);
    const hop = (cheering || happy) && !settings.calm ? Math.round(Math.abs(Math.sin(now * 7 + a.points[0][0])) * (a.look && LOOKS[a.look].child ? 4 : 2)) : 0;
    const step = moving && !gazing ? Math.floor(now * (a.animal ? 9 : 7)) % 4 : 0;
    g.globalAlpha = Math.max(0, alpha);
    if (a.look) person(g, x, y - hop, LOOKS[a.look], { step, flip: gazing ? x > L.village : flip, armsUp: cheering && a.look !== 'lamplighter' && !a.carry?.(t), wave: happy, carry: a.carry?.(t) });
    else if (a.animal === 'rabbit') { const air = Math.abs(Math.sin(now * 6)) * 4 * (gazing ? 0 : 1); rabbit(g, x, y - air - hop, flip, air > 1.5); }
    else fourLegs(g, a.animal, x, y - hop, { flip, step, wag: Math.sin(now * 12) > 0 });
    g.globalAlpha = 1;
  }
  const theDeer = {}, theSnowman = {}, thePresents = {};
  const robinSpot = () => [L.signX - 34, L.signBase - 75];

  // Buildings, props and people in one list, sorted by where they stand, so anyone can walk around anything.
  function draw() {
    const [dx, dy] = deerAt, [man, my] = manAt, hop = s => s < .7 ? Math.round(Math.abs(Math.sin(s * 9)) * 5 * (1 - s / .7)) : 0;
    const items = [
      { y: L.treeBase, draw: () => drawTree(sceneTime) },
      ...layers.props.map(o => ({ y: o.y, draw: () => View.object(o, null, sceneTime) })),
      { y: L.treeBase + 1, draw: () => View.stand(thePresents, L.village, L.treeBase, [-20, -16, 50, 24], () => presents(g, L.village, L.treeBase - hop(since('presents')))) },
      { y: my, draw: () => View.stand(theSnowman, man, my, [-14, -56, 28, 62], () => snowman(g, man, my, since('snowman') < 1.2 ? Math.round(Math.sin(since('snowman') / 1.2 * Math.PI) * 16) : 0)) },
      { y: dy, draw: () => View.stand(theDeer, dx, dy, [-14, -26, 28, 32], () => { const x = Math.round(dx), s = since('deer'); disc(g, dx, dy, 8, SNOW.shade, .2); deer(g, x, dy - hop(s), { flip: s > 2.5 && sceneTime % 16 > 11, nose: s < 2.5, look: s < 2.5 || sceneTime % 9 > 7 ? .7 : 0, pose: s > 2.5 && sceneTime % 16 > 5 && sceneTime % 16 < 9 ? 'graze' : 'stand' }); if (s < 2.5) glow(g, x + 7, dy - 10, 9, '#ff4b3e', .6); }) },
      ...ACTORS.filter(a => a.at).map(a => ({ y: a.at.y, draw: () => View.stand(a, a.at.x, a.at.y, [-16, -34, 32, 40], () => drawActor(a)) })),
    ];
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
  }
  function drawFront() {
    const say = (s, x, y, up) => speech(g, s, View.X(x, y), View.Y(y, up) - 18);     // over someone who stands at x, y and is `up` tall
    if (since('moon') < 3) { const [x, y] = L.moon, c = '#8f8a78'; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) rect(g, x + s * 4 - 2 + i, y - 2 + (i % 3 ? 1 : 0), 1, 1, c); for (let i = -3; i <= 3; i++) rect(g, x + i, y + 5 - Math.round(Math.abs(i) / 2), 1, 1, c); speech(g, 'Zzz...', x - 4, y - 32); }
    if (since('snowman') < 1.6) say('Brrr-illiant!', ...manAt, 41);
    if (!Surprises.kind) {
      for (const [from, s] of [[33, '3'], [34, '2'], [35, '1']]) if (t >= from && t < from + .85) say(s, L.village - 38, L.ground + 31, 20);
      if (t > TREE_ON + .3 && t < TREE_ON + 2.6 && !settings.calm) say('Hooray!', L.village + 27, L.ground + 27, 20);
      if (t > 18.6 && t < 20.4) heart(g, Math.round(View.X(L.village + 78, L.ground + 11)), Math.round(View.Y(L.ground + 11, 23 + (t - 18.6) * 4)));
    }
    if (bubble) { if (now > bubble.until || !bubble.a.at) bubble = null; else { say(bubble.s, bubble.a.at.x, bubble.a.at.y, bubble.a.animal ? 10 : 20); } }
  }
  function drawRobin() {                                         // perched on the sign, or off for a lap
    const [x, y] = robinSpot(), s = since('robin');
    if (s < 5) { const a = s / 5 * Math.PI * 2; robin(g, x + Math.sin(a) * 60, y - (1 - Math.cos(a)) * 20, Math.cos(a) < 0, Math.floor(now * 12) % 2 === 1); }
    else robin(g, x, y - (sceneTime % 5 < .3 ? 1 : 0), sceneTime % 9 > 5);
  }

  const personAt = (sx, sy) => ACTORS.filter(a => { if (!a.at) return false; const [x, y] = View.local(sx, sy, a.at.y); return Math.abs(x - a.at.x) < 7 && y > a.at.y - (a.animal ? 11 : 20) && y < a.at.y + 3; }).sort((a, b) => b.at.y - a.at.y)[0];
  function greet(x, y) {
    const a = personAt(x, y);
    if (!a) return false;
    a.until = now + 1.6; a.said = ((a.said ?? -1) + 1) % a.lines.length;
    bubble = { a, s: a.lines[a.said], until: now + 1.8 };
    Sound.play(a.animal === 'dog' ? 'woof' : a.animal ? 'pop' : 'hello');
    return true;
  }
  function poke(name) {
    things[name] = now;
    if (name === 'presents') { Sound.play('tree'); const x = L.village + 18; for (let i = 0; i < 34; i++) sparks.push({ x, y: L.ground, foot: L.treeBase, vx: (Math.random() - .5) * 90, vy: -40 - Math.random() * 60, drag: 1, grav: 90, life: 1 + Math.random() * .7, c: BULBS[i % 4], size: 1 + i % 2 }); }
    else Sound.play({ robin: 'tweet', deer: 'jingle', snowman: 'pop', moon: 'dark' }[name]);
  }
  const onSnow = y => y > L.far;
  function press(x, y) {                                         // a click on bare scenery
    if (greet(x, y)) return;
    if (onSnow(y)) { stamp(...View.ground(x, y)); Sound.play('crunch'); return; }
    Sound.play('star');                                          // a wish on the sky
    sparks.push({ x, y, vx: 90, vy: 34, drag: .3, grav: 0, life: 1.1, trail: true, c: '#fffbe0', size: 2 });
  }
  function stamp(x, y) {
    const angle = lastPress && now - lastPress.at < 5 ? Math.atan2(y - lastPress.y, x - lastPress.x) : 0;
    addPrint(x - Math.sin(angle) * 2, y - 1, true); addPrint(x + Math.cos(angle) * 3 + Math.sin(angle) * 2, y + 1 + Math.sin(angle) * 2, true);
    lastPress = { x, y, at: now };
  }
  function listen() {
  canvas.addEventListener('pointerdown', e => { if (screen === 'title') press(e.clientX / css, e.clientY / css); });
  canvas.addEventListener('pointermove', e => {
    const x = e.clientX / css, y = e.clientY / css;
    if (screen === 'title') canvas.style.cursor = personAt(x, y) ? 'pointer' : '';
    if (e.buttons && screen === 'title' && onSnow(y) && lastPress) { const [gx, gy] = View.ground(x, y); if (Math.hypot(gx - lastPress.x, gy - lastPress.y) > 7) stamp(gx, gy); }
  });
  }

  return {
    LOOP, listen, layout, update, draw, drawPrints, drawFront, drawRobin, greet, lightsAt, prints: () => prints,
    get time() { return t; }, set time(v) { t = v; },
    // Real buttons for the things that stay put
    controls() {
      const [dx, dy] = deerAt, [rx, ry] = robinSpot(), [mx, my] = L.moon, at = (id, label, x, y, w, h) => ({ id, label, click: () => poke(id), x, y, w, h }), on = (id, label, x, y, w, h, foot) => ({ id, label, click: () => poke(id), place: () => onScreen(x, y, w, h, foot) });
      return [on('presents', 'Shake the presents', L.village - 19, L.ground - 5, 47, 16, L.treeBase), on('snowman', 'Say hello to the snowman', manAt[0] - 10, manAt[1] - 37, 21, 38, manAt[1]),
        on('deer', 'Greet the deer', dx - 10, dy - 18, 20, 20, dy), at('robin', 'Startle the robin', rx - 6, ry - 8, 12, 9), at('moon', 'Poke the moon', mx - 12, my - 12, 24, 24)];
    },
  };
})();

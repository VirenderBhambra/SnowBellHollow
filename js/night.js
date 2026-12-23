'use strict';
// Snowman night. Snowmen move only while you look away. They blow out the lamps, then turn your friends into snowmen.
// game.js walks, draws and saves; this file knows the rules. Nothing here is kept but the best run.
const Night = (() => {
  const KEY = 'snowbell-nights', SAFE = 40, REACHES = 175, WIDE = .6, HEARTS = 3, SNOWBALLS = 5, FIRE = [300, 462, 34];
  const GUARDS = ['clove', 'wick', 'pip', 'holly', 'fern', 'juno'];                         // who stands under which lamp
  const SCARED = ['It blinked. I saw it.', 'That one was not there before.', 'Do not turn your back!', 'I am not scared. My knees are.', 'Why is it smiling?', 'I built that one. Sorry.'];
  const THAWED = ['I was cold. And handsome.', 'My nose was a carrot. Do not ask.', 'I could hear carols. In SNOW.', 'Is my hat still on? Good.', 'Ten more minutes...', 'I had such round thoughts.'];
  const RANKS = ['Slightly frosty', 'Good at screaming', 'Lamp keeper', 'Snow whisperer', 'Never blinks', 'Terror of carrots'];
  let on = false, n = 1, long = 90, left = SNOWBALLS, frozen = [], t = 0, phase = '', phaseAt = 0, hearts = HEARTS, men = [], balls = [], look = 0, game = null, safeAt = 0, bellUntil = 0, bellReady = 0, throwAt = 0, beat = 0, hissAt = 0, spawnAt = 0, said = 0, warmth = 0, result = null;
  let best = 0; try { const v = JSON.parse(localStorage.getItem(KEY)); if (Number.isInteger(v) && v > 0) best = v; } catch { /* no record yet */ }
  const pick = list => list[Math.floor(Math.random() * list.length)], gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const lampOf = i => ({ x: World.LAMPS[i][0], y: World.LAMPS[i][1] }), lit = i => game.lamps[i];
  const most = () => Math.min(8, 1 + n + (t > long / 2 ? 1 : 0)), speed = () => Math.min(80, 24 + n * 6 + t / long * 8), puff = () => Math.max(2.5, 10.5 - n);

  function start(night, g0) {                            // g0: what game.js lends us (me, folk, lamps, chat, say, splat, perform, over)
    if (night === 1) { hearts = HEARTS; frozen = []; } else hearts = Math.min(HEARTS, hearts + 1);
    long = Math.min(180, 75 + night * 15); left = SNOWBALLS;
    game = g0; n = night; t = 0; phase = 'on'; men = []; balls = []; look = Math.PI / 2; result = null; bellUntil = bellReady = throwAt = beat = hissAt = 0; said = 0; warmth = Math.max(1, 4 - night); safeAt = now + 1.5; spawnAt = 5;
    GUARDS.forEach((id, i) => { const f = game.folk.find(f => f.id === id), l = lampOf(i); f.lamp = i; f.home = [[14, 6], [-14, 6], [0, 14]].map(([a, b]) => [l.x + a, l.y + b]).find(p => World.free(...p)) || [l.x, l.y + 10]; [f.x, f.y] = f.home; f.roam = 3; f.to = null; f.lines = () => [pick(SCARED)]; });
    for (const f of game.folk.filter(f => frozen.includes(f.id))) { game.folk.splice(game.folk.indexOf(f), 1); add(undefined, undefined, f).wakes = now + 6; }   // nobody hugged them last night
    add(game.me.x + 4, game.me.y + 74);                  // one is already there, in your light
    for (let i = 1; i < Math.min(4, most()); i++) add();
    Sound.haunt(1); Sound.play('toll');
  }
  function stop() { on = false; men = []; balls = []; Sound.haunt(0); }

  /* ---------- the light you carry: whatever it falls on cannot move ---------- */
  const inBeam = m => { const { me } = game, d = gap(m, me); if (d > REACHES) return false; const a = Math.atan2(m.y - me.y, m.x - me.x) - look; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < WIDE; };
  const held = m => now < bellUntil || inBeam(m);
  const guarded = (x, y) => World.LAMPS.findIndex(([lx, ly], i) => lit(i) && Math.hypot(x - lx, y - ly) < SAFE);
  const byFire = (x, y) => Math.hypot(x - FIRE[0], y - FIRE[1]) < FIRE[2];
  function turn(dt, aim) {
    const { me } = game, to = me.moving ? Math.atan2(me.y - me.oldY, me.x - me.oldX) : aim && Math.hypot(aim[0] - me.x, aim[1] - me.y) > 14 ? Math.atan2(aim[1] - me.y, aim[0] - me.x) : null;
    if (to === null) return;
    const a = Math.atan2(Math.sin(to - look), Math.cos(to - look)); look += a * Math.min(1, dt * 11);
    if (!me.moving) face(me, Math.cos(look), Math.sin(look));
  }

  /* ---------- snowmen ---------- */
  function add(x, y, friend) {
    if (x === undefined) [x, y] = edge();
    const m = { x, y, friend, way: [], again: 0, mood: 0, seen: false, dizzy: 0, blow: 0, stride: 0, wakes: now + (friend ? 3 : 0), dir: 0, hop: 0 }; men.push(m); return m;
  }
  function edge() {                                      // somewhere out in the dark, well away from you
    let spot = [300, 500];
    for (let i = 0, far = 0; i < 40; i++) {
      const x = 70 + Math.random() * 800, y = 120 + Math.random() * 380, d = Math.hypot(x - game.me.x, y - game.me.y);
      if (d < 170 || d < far && far > 240 || !World.free(x, y) || World.kind(x, y) === 'ice' || guarded(x, y) >= 0 || byFire(x, y)) continue;
      const e = World.route(...World.start, x, y).pop(); if (!e || Math.hypot(e[0] - x, e[1] - y) > 3) continue;
      spot = [x, y]; far = d; if (d > 240) break;
    }
    return spot;
  }
  function choose(m) {                                   // you if you are close and in the dark; else a friend in the dark; else a lamp
    const { me, folk } = game, open = guarded(me.x, me.y) < 0 && !byFire(me.x, me.y);
    if (open && gap(m, me) < 55 + n * 12) return { who: me, at: me };
    if (m.friend) return { at: lampOf(m.friend.lamp) };
    const lone = folk.filter(f => f.lamp !== undefined && !lit(f.lamp) && guarded(f.x, f.y) < 0).sort((a, b) => gap(a, m) - gap(b, m))[0];
    if (lone) return { who: lone, at: lone };
    const busy = i => men.filter(o => o !== m && o.goal?.lamp === i).length * 220;
    const i = World.LAMPS.map((_, i) => i).filter(lit).sort((a, b) => gap(lampOf(a), m) + busy(a) - gap(lampOf(b), m) - busy(b))[0];
    return i === undefined ? { who: me, at: me } : { lamp: i, at: lampOf(i) };
  }
  function creep(m, dt) {
    if (now > m.again) { m.again = now + .5 + Math.random() * .3; m.goal = choose(m); m.way = World.route(m.x, m.y, m.goal.at.x, m.goal.at.y); }
    let left = speed() * (m.friend ? .75 : 1) * dt;
    while (left > 0 && m.way.length) {
      const [x, y] = m.way[0], d = Math.hypot(x - m.x, y - m.y), f = d > left ? left / d : 1, nx = m.x + (x - m.x) * f, ny = m.y + (y - m.y) * f, lamp = guarded(nx, ny);
      if (lamp >= 0) {                                   // light in the way: puff until it is out
        m.blow += dt; if (m.blow > puff()) { m.blow = 0; game.lamps[lamp] = false; Sound.play('dark'); if (!settings.calm) game.splat(lampOf(lamp).x, lampOf(lamp).y - 26, 8); const f = game.folk.find(f => f.lamp === lamp); if (f) game.chat(pick(['My lamp!', 'Who blew?!', 'HELP!']), f); }
        return;
      }
      if (byFire(nx, ny)) { m.again = 0; return; }       // too warm
      m.x = nx; m.y = ny; m.dir = Math.atan2(y - m.y, x - m.x) || m.dir; left -= d; m.stride += speed() * dt; if (f === 1) m.way.shift(); else break;
    }
    m.blow = Math.max(0, m.blow - dt);
    for (const o of men) if (o !== m && gap(o, m) < 11) { const s = m.x < o.x ? -1 : 1; if (World.free(m.x + s * 14 * dt, m.y)) m.x += s * 14 * dt; }           // no two on one spot
  }
  function stagger(m, dt) {                              // no head, no plan
    m.dir += (Math.random() - .5) * 6 * dt * 4; const x = m.x + Math.cos(m.dir) * 24 * dt, y = m.y + Math.sin(m.dir) * 24 * dt;
    if (World.free(x, y)) { m.x = x; m.y = y; m.stride += 24 * dt; } else m.dir += 2;
  }
  function freeze(f) {                                   // a friend is caught
    game.folk.splice(game.folk.indexOf(f), 1); add(f.x, f.y, f); game.splat(f.x, f.y - 12, 16); Sound.play('sneeze');
    if (friends()) game.say(`${f.name} is a snowman! Hug ${f.name} back`); else lose('Everyone is a snowman');
  }
  function hug(m) {
    men.splice(men.indexOf(m), 1); const f = m.friend; Object.assign(f, { x: m.x, y: m.y, to: null, wait: 0, happy: now + 1.4, path: World.route(m.x, m.y, ...f.home) }); game.folk.push(f);
    if (hearts < HEARTS && warmth > 0) { hearts++; warmth--; game.say('A warm hug: one heart back'); }
    game.splat(m.x, m.y - 12, 18); game.perform('cheer', .7); Sound.play('tree'); game.chat(pick(THAWED), f);
  }
  function hurt(m) {
    hearts--; safeAt = now + 4; game.splat(m.x, m.y - 14, 26); Sound.play('boom'); men.splice(men.indexOf(m), 1);
    if (m.friend) { game.folk.push(Object.assign(m.friend, { x: m.x, y: m.y, to: null, path: World.route(m.x, m.y, ...m.friend.home) })); } else spawnAt = Math.max(spawnAt, t + 8);
    if (hearts <= 0) return lose('You are a snowman'); if (n === 1) game.say('Rest in the lamplight');
    game.perform('crouch', .5); game.chat(hearts > 1 ? 'BRRR! Behind me!' : 'One more and I am a snowman!', game.me);
  }
  function lose(title) {
    const nights = n - 1, record = nights > best; if (record) keep(nights);
    phase = 'lost'; phaseAt = now; Sound.haunt(0); Sound.play('powerdown'); game.stop();
    result = { won: false, title, lines: [`Nights survived: ${nights}`, record ? 'Your best ever!' : `Best: ${best}`, `"${RANKS[Math.min(RANKS.length - 1, nights)]}"`] };
  }
  function dawn() {
    phase = 'dawn'; phaseAt = now; if (n > best) keep(n); const safe = friends(), bells = safe * 2, cold = men.filter(m => m.friend).map(m => m.friend);
    frozen = cold.map(f => f.id); for (const m of men) m.seen = true;   // whoever is still snow stays snow, until you hug them on a later night
    bellUntil = Infinity; balls = []; for (let i = 0; i < 6; i++) game.lamps[i] = true;
    Sound.haunt(0); Sound.play('toll'); Sound.play('tree'); game.stop(); game.perform('cheer', 2.4);
    result = { won: true, bells, title: 'Dawn!', lines: [`Nights survived: ${n}`, `Friends safe: ${safe} of ${GUARDS.length}`, ...(cold.length ? [cold.length > 2 ? `${cold.length} are still frozen` : `Still frozen: ${cold.map(f => f.name).join(', ')}`] : []), ...(game.bank(bells) ? [`You earned ${bells} bells`] : [])] };
  }
  function keep(v) { best = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* not kept this time */ } }
  const friends = () => game.folk.filter(f => f.lamp !== undefined).length;

  /* ---------- what you can do ---------- */
  function toss(m) {
    if (now < throwAt) return; if (!left) return game.chat('No snowballs left!', game.me); throwAt = now + 1.6; left--; const { me } = game; look = Math.atan2(m.y - me.y, m.x - me.x);
    game.perform('throw', .36, m.x); Sound.play('move'); balls.push({ x0: me.x, y0: me.y, m, t: 0, takes: Math.max(.12, gap(m, me) / 260) }); if (!left) game.chat('That was my last snowball!', me);
  }
  function light(i) {                                     // the flash knocks the head off whoever blew it out
    game.lamps[i] = true; Sound.play('light'); for (const m of men) if (Math.hypot(m.x - World.LAMPS[i][0], m.y - World.LAMPS[i][1]) < SAFE + 8) { if (m.friend) m.wakes = now + 6; else { m.dizzy = now + 6; m.again = 0; game.splat(m.x, m.y - 26, 10); } }
    game.perform('reach', .5, World.LAMPS[i][0]); }
  function ring() {
    if (now < bellReady) return game.chat(`Still humming. ${Math.ceil(bellReady - now)} seconds.`, [722, 200]);
    bellUntil = now + 8; bellReady = now + 40; Sound.play('toll'); game.perform('reach', .8, 722); game.chat('BONG! Nobody move.', [722, 200]);
  }

  /* ---------- each frame ---------- */
  function update(dt, aim) {
    if (phase !== 'on') { if (now - phaseAt > (phase === 'dawn' ? 2.6 : 1.8)) game.over(); return; }
    t += dt; if (t >= long) return dawn();
    Sound.haunt(1 + t / long * 1.3); turn(dt, aim);
    const { me, folk } = game;
    if (!said && t > .8) { said = 1; game.chat(n === 1 ? 'Was that snowman always there?' : frozen.length ? `${men.find(m => m.friend).friend.name} is still out there!` : pick(['Again?!', 'They brought friends.', 'I should have stayed in bed.']), me); }
    if (said === 1 && t > 4.5 && n === 1) { said = 2; game.say('They move when you look away'); }
    if (said === 2 && t > 16) { said = 3; game.say('Lamplight keeps them out'); }
    if (said === 3 && t > 26 && n === 1) { said = 4; if (left) game.say(`Snowballs knock heads off. You have ${left}`); }
    if (t > spawnAt && men.filter(m => !m.friend).length < most()) { add(); spawnAt = t + Math.max(5, 16 - n); }
    let near = 999;
    for (const m of [...men]) {
      if (phase !== 'on') return;
      const d = gap(m, me), was = m.seen; m.seen = held(m);
      if (now < m.dizzy) { stagger(m, dt); continue; }
      if (m.seen) { if (!was) m.mood = d < 48 ? 2 : d < 100 ? 1 : 0; if (now < bellUntil) m.seen = inBeam(m); continue; }
      near = Math.min(near, d); if (now < m.wakes) continue;
      if (now > safeAt - 1) creep(m, dt);                // after a hit they hang back for a moment
      if (d < 12 && now > safeAt && guarded(me.x, me.y) < 0 && !byFire(me.x, me.y)) { hurt(m); continue; }
      const f = !m.friend && folk.find(f => f.lamp !== undefined && gap(f, m) < 12 && guarded(f.x, f.y) < 0); if (f) { freeze(f); m.wakes = now + 1.5; m.again = 0; }
    }
    for (const b of balls) { b.t += dt / b.takes; if (b.t >= 1 && men.includes(b.m)) { b.m.dizzy = now + 6; b.m.dir = Math.random() * 6; b.m.again = 0; game.splat(b.m.x, b.m.y - 26, 16); Sound.play('crunch'); } }
    balls = balls.filter(b => b.t < 1);
    if (near < 95 && now > beat) { beat = now + .25 + near / 130; Sound.play('thump'); }
    warn = near < 62 ? now + .3 : warn; if (near < 62 && now > hissAt) { hissAt = now + 5; Sound.play('meow'); }
  }
  let warn = 0;

  /* ---------- pictures ---------- */
  // mood: 0 smiles, 1 grins, 2 has you nearly. A friend keeps their own scarf.
  function paint(p, x, b, { mood = 0, headless = false, friend, tilt = 0, flip = false } = {}) {
    const LK = friend && LOOKS[friend.look], scarf = LK?.scarf || '#8c2f45', hat = LK?.coat || '#26314f', s = flip ? -1 : 1, R = (dx, dy, w, h, c) => rect(p, flip ? x - dx - w + 1 : x + dx, b + dy, w, h, c);
    x = Math.round(x) + tilt; b = Math.round(b); disc(p, x, b, 11, '#33508a', .3);
    for (const [dy, r] of headless ? [[-8, 10], [-21, 7]] : [[-8, 10], [-21, 7], [-32, 7]]) { disc(p, x, b + dy, r, '#5f7fae'); disc(p, x + s, b + dy - 1, r - 1, SNOW.mid); disc(p, x + s * 2, b + dy - 2, Math.max(2, r - 3), SNOW.light); disc(p, x + s * 3, b + dy - Math.round(r * .5), Math.max(1, r >> 2), SNOW.hi); }
    for (const dy of [-22, -17, -10]) { R(0, dy, 2, 2, WOOD.line); R(0, dy, 1, 1, '#5a4a5c'); }
    R(-6, -28, 13, 3, scarf); R(-6, -26, 13, 1, 'rgba(20,10,30,.35)'); R(3, -26, 3, 9, scarf); R(3, -18, 1, 2, scarf); R(5, -18, 1, 2, scarf);
    const twig = (side, up) => { for (let i = 0; i < 9; i++) R(side * (7 + i) + (side < 0 ? 0 : 0), Math.round(-21 - i * up), 1, 2, i % 3 ? WOOD.dark : WOOD.mid); const hx = side * 15, hy = Math.round(-21 - 8 * up); R(hx, hy - 3, 1, 3, WOOD.dark); R(hx + side * 2, hy - 2, 1, 3, WOOD.dark); R(hx + side, hy + 1, 2, 1, WOOD.dark); };
    twig(-1, mood === 2 ? 1.5 : mood ? .7 : -.35); twig(1, mood === 2 ? 1.7 : mood ? -.2 : .5);
    if (headless) { R(-2, -29, 5, 1, SNOW.hi); return; }
    const ink = '#1c1226', eye = friend ? '#ffd86b' : '#9fe8ff';
    for (const dx of [-4, 2]) { R(dx, -36, 3, mood ? 4 : 3, ink); R(dx + 1, mood ? -34 : -35, 1, 1, eye); } if (mood) { R(-5, -38, 3, 1, ink); R(-3, -37, 2, 1, ink); R(4, -38, 3, 1, ink); R(2, -37, 2, 1, ink); }
    R(-1, -32, 3, 2, '#f08a3c'); R(1, -32, 4, 1, '#ffb347'); R(-1, -31, 5, 1, '#b8562a');
    if (!mood) for (const [dx, dy] of [[-4, -30], [-2, -29], [1, -29], [3, -30]]) R(dx, dy, 1, 1, ink);
    else { const w = mood === 2 ? 11 : 9, h = mood === 2 ? 5 : 3; R(-(w >> 1), -30, w, h, ink); for (let i = 0; i < w; i += 2) { R(-(w >> 1) + i, -30, 1, 1, '#ffffff'); if (mood === 2 && i) R(-(w >> 1) + i - 1, -26, 1, 1, '#ffffff'); } }
    R(-7, -39, 15, 2, '#171e38'); R(-7, -39, 15, 1, SNOW.light); R(-4, -47, 9, 8, hat); R(3, -47, 2, 8, 'rgba(10,8,30,.35)'); R(-4, -41, 9, 2, scarf); R(-4, -48, 9, 1, SNOW.hi);
  }
  const drawMan = (p, m) => { const dizzy = now < m.dizzy, still = m.seen || settings.calm; paint(p, m.x, m.y - (still ? 0 : Math.round(Math.abs(Math.sin(m.stride * .22)) * 4)), { mood: m.mood, headless: dizzy, friend: m.friend, tilt: dizzy && !settings.calm ? Math.round(Math.sin(now * 9) * 2) : 0, flip: game.me.x < m.x }); if (dizzy) { const x = Math.round(m.x) + 13, y = Math.round(m.y); disc(p, x, y - 5, 5, '#5f7fae'); disc(p, x + 1, y - 6, 4, SNOW.light); rect(p, x - 1, y - 7, 1, 1, WOOD.line); rect(p, x + 2, y - 7, 1, 1, WOOD.line); rect(p, x, y - 5, 3, 1, '#f08a3c'); } };
  const BEAM = [[16, 26, .8], [38, 28, .75], [64, 36, .7], [96, 48, .62], [134, 60, .5]];                       // how far ahead, how wide, how bright
  const beam = () => BEAM.map(([d, r, v]) => [game.me.x + Math.cos(look) * d, game.me.y + Math.sin(look) * d, r, v]);
  function drawOver() {                                  // seen even in the dark: their eyes, snowballs, and what the cat thinks
    for (const m of men) if (!m.seen && now > m.dizzy && phase === 'on') { const c = m.friend ? '#ffd86b' : '#9fe8ff', up = 34 + (settings.calm ? 0 : Math.abs(Math.sin(m.stride * .22)) * 4), x = View.X(m.x, m.y), y = View.Y(m.y, up); glow(g, Math.round(x), Math.round(y), 9, c, .5); for (const dx of [-3, 3]) View.dot(m.x + dx - 1, m.y, 2, 2, c, up); if (m.blow > 0) for (let i = 0; i < 3; i++) View.dot(m.x + (game.me.x < m.x ? -1 : 1) * (8 + (now * 20 + i * 5) % 15), m.y, 2, 1, '#dcebf5', 29 + i); }
    for (const b of balls) { const x = b.x0 + (b.m.x - b.x0) * b.t, y = b.y0 + (b.m.y - b.y0) * b.t; View.dot(x - 2, y, 5, 5, SNOW.shade, 18 + Math.sin(b.t * Math.PI) * 10); View.dot(x - 1, y, 3, 3, '#ffffff', 19 + Math.sin(b.t * Math.PI) * 10); }
    if (now < warn && phase === 'on') { const c = game.cat, x = Math.round(View.X(c.x, c.y)), y = Math.round(View.Y(c.y, 26)); rect(g, x - 3, y - 2, 7, 12, WOOD.line); rect(g, x - 2, y - 1, 5, 10, '#ffd86b'); rect(g, x - 1, y, 3, 5, '#a8323f'); rect(g, x - 1, y + 6, 3, 2, '#a8323f'); }
  }
  function drawHud(back) {                               // hearts, then a light for every friend
    const h = HEARTS * 8, w = h + GUARDS.length * 8 + 32; back(5, 5, w, 14);
    for (let i = 0; i < HEARTS; i++) { if (i < hearts) heart(g, 9 + i * 8, 9); else { rect(g, 10 + i * 8, 10, 3, 2, '#4a4668'); rect(g, 11 + i * 8, 12, 1, 1, '#4a4668'); } }
    GUARDS.forEach((id, i) => { const f = game.folk.some(f => f.id === id), c = !f ? '#9fe8ff' : lit(i) ? '#ffd86b' : '#a8323f', x = 14 + h + i * 8; rect(g, x, 8, 5, 8, WOOD.line); rect(g, x + 1, 9, 3, 6, c); });
    const x = w - 11; disc(g, x, 12, 3, left ? SNOW.shade : '#4a4668'); if (left) disc(g, x - 1, 11, 2, '#ffffff'); text(g, String(left), x + 6, 9, left ? '#ffffff' : '#a8a4c4');
  }
  const hour = () => { const h = Math.min(5, Math.floor(t / long * 6)); return h ? `${h} am` : 'Midnight'; };
  const quest = {                                        // the same shape as a story step, so the arrow and the lights on the ground work
    tall: 52,
    trouble() { const { me } = game, m = men.filter(m => m.friend).sort((a, b) => gap(a, me) - gap(b, me))[0]; if (m) return { m, at: m, says: `Hug ${m.friend.name} back` }; const i = World.LAMPS.map((_, i) => i).filter(i => !lit(i)).sort((a, b) => gap(lampOf(a), me) - gap(lampOf(b), me))[0]; return i === undefined ? null : { at: lampOf(i), says: 'Relight the lamp' }; },
    goal() { return phase === 'dawn' ? 'Morning!' : `${hour()}: ${this.trouble()?.says || 'guard the lamps'}`; },
    at() { const v = phase === 'on' && this.trouble(); return v ? [v.at.x, v.at.y] : null; },
  };
  return {
    start, stop, update, paint, drawMan, drawOver, drawHud, beam, quest, light, ring, hug, toss, inBeam, REACHES,
    get on() { return on; }, set on(v) { on = v; }, get lost() { return on && phase === 'lost'; }, get phase() { return phase; }, get n() { return n; }, get t() { return t; }, set t(v) { t = v; }, get hearts() { return hearts; }, get men() { return men; }, get look() { return look; }, get best() { return best; }, get result() { return result; },
    get canThrow() { return left > 0 && now > throwAt; }, get left() { return left; }, get dark() { return phase === 'dawn' ? .8 - Math.min(1, (now - phaseAt) / 2.4) * .72 : .84 - Math.max(0, t / long - .85) * 1.2; },
  };
})();

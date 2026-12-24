'use strict';
// "Mind the Trains": hop over the junction, line by line, seen from your own eyes. Goods wagons have gaps, expresses do not,
// and the beck between the lines is crossed on ice and logs. Whoever gets hit goes for a ride with Santa, back to the start.
const Dash = (() => {
  const STEP = 2, SIDE = 4, KEEP = 'snowbell-rails', EYE = 1.5, WARN = 2.6, { chain, move, rx, ry, rz, size } = M4;
  // One letter a row: p platform, b snowy bank, g goods line, x express line, w open water.
  const LEVELS = [
    { name: 'A quiet night', rows: 'pbggbxbwwbgpggxbwwbgb', pace: .8, pay: 25 },
    { name: 'Rush hour', rows: 'pbggxbwwwbxgpgggxbwwwbxgpgxb', pace: 1, pay: 40 },
    { name: 'Christmas Eve', rows: 'pbgxgbwwwwbxxgpggggbwwwbxgxgbwwwwbggxxb', pace: 1.18, pay: 60 },
  ];
  const record = (() => { try { const r = JSON.parse(localStorage.getItem(KEEP)); return LEVELS.map((_, i) => r?.[i] > 0 ? Math.floor(r[i]) || 0 : 0); } catch { return LEVELS.map(() => 0); } })();
  let on = false, s = null, result = null, level = 0;
  const hold = (v, a, b) => Math.max(a, Math.min(b, v)), high = c => c === 'p' ? .34 : c === 'w' ? .02 : c === 'g' || c === 'x' ? .16 : .1, ease = t => t * t * (3 - 2 * t);
  const pickOf = list => list[Math.floor(Math.random() * list.length)], clock = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;

  /* ---------- the world, which only depends on the level ---------- */
  const blocked = (rows, r, c) => { const k = rows[r]; return r > 0 && (k === 'p' || k === 'b') && Math.abs(c) <= SIDE && noise(r * 7 + c, rows.length) < .24 && !(c === Math.round(noise(r, 3) * 4 - 2)); };       // one way through is always free
  const posts = rows => [...rows].flatMap((k, r) => k === 'p' || (k === 'b' && r % 2 === 0) ? [[-9.6, r], [9.6, r]] : []);
  const yard = lv => Cast.make(o => {
    const { rows } = LEVELS[lv], N = rows.length, far = N * STEP, X = 90, flat = (z0, z1, y, name, x = X) => o.quad([-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1], name, { uv: [[-x, z0], [x, z0], [x, z1], [-x, z1]].map(p => p.map(v => v / 2.56)) });
    [...rows].forEach((k, r) => {
      const z = r * STEP, a = z - 1, b = z + 1, y = high(k);
      if (k === 'p') { flat(a, b, y, 'paving', 26); for (const e of [-1, 1]) flat2(o, e, 26, X, a, b); o.box(-26, -.1, a - .06, 26, y, a + .16, '#d9c07a', { skip: 'b' }); o.box(-26, -.1, b - .16, 26, y, b + .06, '#d9c07a', { skip: 'b' }); }
      else if (k === 'b') flat(a, b, y, 'powder');
      else if (k === 'w') flat(a, b, -.3, 'ice');
      else { flat(a, b, .02, 'ballast'); for (let i = -40; i <= 40; i++) o.box(i * .9 - .12, .02, z - .92, i * .9 + .12, .1, z + .92, 'dark', { skip: 'bew' }); for (const e of [-1, 1]) { o.box(-X, .08, z + e * .76 - .04, X, .19, z + e * .76 + .04, 'iron', { skip: 'bew' }); o.box(-X, .186, z + e * .76 - .022, X, .194, z + e * .76 + .022, '#b9c2d0', { skip: 'bewsn' }); } }
      if (k === 'w') for (const [q, d] of [[a, r && rows[r - 1] !== 'w'], [b, rows[r + 1] !== 'w']]) if (d) for (let i = -20; i <= 20; i++) o.ball(i * 1.05 + noise(i, r) * .4, -.12, q, .3 + noise(i, r + 1) * .22, 'powder', { sy: .8, seg: 6 });
      if (k !== 'p' && k !== 'b') return;
      for (let c = -SIDE; c <= SIDE; c++) if (blocked(rows, r, c)) o.put(c * STEP, y, z, 0, () => {
        const n = Math.floor(noise(r, c + 20) * 4); if (k === 'b') [() => Cast.fir(o, 2.6, 1, { n: 26 }), () => { Cast.barrel(o); o.put(.55, 0, .2, 1, () => Cast.barrel(o)); }, () => Cast.heap(o, .85, .8, c), () => { for (let i = 0; i < 5; i++) o.limb([-.7, .14 + (i > 2) * .24, -.3 + (i % 3) * .28 + (i > 2) * .14], [.7, .14 + (i > 2) * .24, -.3 + (i % 3) * .28 + (i > 2) * .14], .13, .13, '#6b4632', { seg: 7, cap: true }); }][n]();
        else [() => Cast.bench(o), () => { Cast.trunk(o, .9, .5, .5); o.put(.05, .5, 0, .2, () => Cast.trunk(o, .7, .36, .4, 'pale')); }, () => { Cast.gift(o, .7, .6, 'wrapA'); o.put(.1, .64, 0, .5, () => Cast.gift(o, .45, .4, 'wrapC')); }, () => Cast.barrel(o)][n]();
      });
      if (k === 'b') for (const e of [-1, 1]) { o.put(e * 9.7, 0, z, 0, () => Cast.heap(o, 1.3, 1.0, r)); for (let i = 0; i < 4; i++) o.put(e * (12 + i * 5 + noise(r, i) * 3), 0, z + noise(r, i + 9) - .5, i, () => Cast.fir(o, 3.6 + noise(r, i + 4) * 3.2, 1.4 + noise(i, r) * .5, { n: 22 })); }
      else for (const e of [-1, 1]) { o.put(e * 12, y, z, e * -Math.PI / 2, () => Cast.bench(o)); o.box(e * 10.4 - .04, y, z - .9, e * 10.4 + .04, y + 1, z + .9, 'iron'); }
    });
    for (const [x, r] of posts(rows)) o.put(x * 1.02, high(rows[r]), r * STEP, 0, () => Cast.lampPole(o));
    // Where you start: a platform end with a hut, and the woods behind it.
    flat(-9, -1, .34, 'paving', 26); flat(-40, -9, .1, 'powder', 60); o.box(-26, .34, -9.3, 26, 1.3, -9, 'brick'); o.box(-26, 1.3, -9.4, 26, 1.42, -8.9, 'powder'); for (let i = 0; i < 16; i++) o.put(-38 + i * 5, .1, -12 - noise(i, 5) * 6, i, () => Cast.fir(o, 5 + noise(i, 6) * 3, 1.8, { n: 24 })); o.put(-5, .34, -6.5, 0, () => Cast.bench(o)); o.put(4.4, .34, -6.8, .3, () => { Cast.trunk(o, 1, .6, .5); o.put(0, .6, 0, .3, () => Cast.gift(o, .5, .4, 'wrapB')); }); for (const e of [-1, 1]) o.put(e * 7, .34, -3, 0, () => Cast.lampPole(o));
    // The far platform and the station itself.
    const f = far - 1; flat(f, f + 12, .34, 'paving', 30); flat(f, f + 60, .05, 'powder', 80); o.box(-30, -.1, f - .06, 30, .345, f + .2, '#d9c07a', { skip: 'b' }); const w = f + 9;
    o.put(0, .34, w, Math.PI, () => {
      o.box(-16, 0, -6, 16, 6.4, 0, 'brick'); o.box(-16.2, 0, 0, 16.2, .5, .12, 'paving'); o.box(-16.3, 6.2, -6.2, 16.3, 6.6, .3, 'paving'); Cast.pull(o, [[-16.6, 6.6], [-10, 9], [10, 9], [16.6, 6.6]], -6.4, .5, 'powder'); fan2(o);
      for (let i = -3; i <= 3; i++) { const x = i * 4.3; if (!i) { o.box(-1.4, 0, .02, 1.4, 3, .1, 'inlay'); Cast.archway(o, 0, 3, 1.4, .14, .35, .14, 'paving'); Cast.fan(o, 0, 3, 1.4, .06, 'nightpane', { glow: .9 }); o.quad([-1.1, 1.1, .11], [1.1, 1.1, .11], [1.1, 2.8, .11], [-1.1, 2.8, .11], 'nightpane', { glow: 1, uv: [[0, .6], [.8, .6], [.8, 0], [0, 0]] }); } else { o.quad([x - 1, 1.2, .03], [x + 1, 1.2, .03], [x + 1, 3.4, .03], [x - 1, 3.4, .03], 'nightpane', { glow: .95, uv: [[0, .9], [.75, .9], [.75, 0], [0, 0]] }); Cast.fan(o, x, 3.4, 1, .03, 'nightpane', { glow: .95 }); Cast.archway(o, x, 3.4, 1, .14, .3, .14, 'paving'); o.box(x - 1.3, 1.05, 0, x + 1.3, 1.2, .3, 'powder'); } o.box(x - 2.3, 0, 0, x - 2, 6.2, .22, 'paving'); }
      Cast.sign(o, 0, 0, 5.3, .3, 6.4, .9); for (let i = -3; i < 3; i++) Cast.garland(o, [i * 4.3 + 2.15 - 4.3 + 2.15, 6, .4], [i * 4.3 + 4.3, 6, .4], .5);
      o.box(-1.9, 8, -3, 1.9, 13, .2, 'brick'); o.box(-2.1, 12.8, -3.2, 2.1, 13.2, .4, 'paving'); Cast.pull(o, [[-2.4, 13.2], [0, 16.4], [2.4, 13.2]], -3.4, .6, 'powder'); o.quad([-1.4, 9.6, .22], [1.4, 9.6, .22], [1.4, 12.4, .22], [-1.4, 12.4, .22], 'clock', { glow: 1.1, uv: [[0, 1], [1, 1], [1, 0], [0, 0]] });
    });
    for (const e of [-1, 1]) { o.put(e * 6.5, .34, f + 6.5, 0, () => Cast.fir(o, 4.6, 1.5, { n: 60, trim: true })); o.put(e * 3.4, .34, f + 3, 0, () => Cast.lampPole(o)); o.put(e * 11, .34, f + 6.8, Math.PI, () => Cast.bench(o)); } o.put(0, .34, f + 4.6, Math.PI, () => Cast.bench(o, 2));
    for (let i = 0; i < 26; i++) o.put(-62 + i * 5, .05, w + 12 + noise(i, 2) * 9, i, () => Cast.fir(o, 7 + noise(i, 3) * 5, 2.6, { n: 20 }));
  });
  function flat2(o, e, x0, x1, a, b) { o.quad([e * x0, .1, a], [e * x1, .1, a], [e * x1, .1, b], [e * x0, .1, b], 'powder', { uv: [[x0, a], [x1, a], [x1, b], [x0, b]].map(p => p.map(v => v / 2.56)) }); }
  const fan2 = o => { for (const x of [-9, 9]) { o.box(x - .7, 7.4, -3, x + .7, 10.4, -1.8, 'brick'); o.box(x - .85, 10.4, -3.1, x + .85, 10.7, -1.7, 'powder'); } };
  const signal = Cast.make(o => { o.lathe([[.09, 0], [.06, .3], [.05, 2.1]], 'iron', { seg: 7 }); o.box(-.34, 1.9, -.08, .34, 2.25, .08, '#1b1820'); o.with(rz(.785), () => o.box(1.62, 1.62, -.04, 1.72, 2.3, .04, '#f7efe2')); for (const e of [-1, 1]) o.with(chain(move(e * .19, 2.07, 0), rx(Math.PI / 2)), () => o.lathe([[.12, -.12], [.13, .12]], 'iron', { seg: 9 })); o.box(-.36, 2.25, -.1, .36, 2.31, .1, 'powder'); });
  const kit = lv => ({ yard: yard(lv), signal, loco: Cast.loco, coach: Cast.coach(10, '#7a2430', true), blue: Cast.coach(10, '#1f3a5e', true), dot: Cast.dot, logs: Cast.wagon(0), gifts: Cast.wagon(1), coal: Cast.wagon(2), floe1: Cast.floe(1), floe2: Cast.floe(2), log: Cast.log, lunch: Cast.lunch, parcel: Cast.sandwich, santa: Cast.santa, sleigh: Cast.sleigh, deer: Cast.deer, hattie: Cast.person('hattie') });

  /* ---------- what moves ---------- */
  // Everything on a row goes round a loop of `loop` metres at one speed; each piece keeps its place in it.
  const HALF = { loco: 5.3, dot: 2.6, coach: 5, blue: 5, logs: 2.6, gifts: 2.6, coal: 2.6, floe1: 1, floe2: 1.95, log: 2.6 };
  function lay(rows, pace) {
    let dir = Math.random() < .5 ? 1 : -1; return [...rows].map((k, r) => {
      dir = -dir; if (k === 'g') {                         // short trains with gaps you can hop through
        const speed = (3.6 + Math.random() * 1.8) * pace, parts = []; let at = 0; while (at < 58) { const n = 1 + Math.floor(Math.random() * 2.4), engine = Math.random() < .5; if (engine) { parts.push({ mesh: 'dot', at: at + 2.6 }); at += 5.5; } for (let i = engine ? 1 : 0; i < n; i++) { parts.push({ mesh: pickOf(['logs', 'gifts', 'coal']), at: at + 2.6 }); at += 5.4; } at += 5.6 + speed + Math.random() * 4 / pace; }
        return { r, dir, speed, parts: parts.map(p => ({ ...p, at: -p.at })), loop: at, t: Math.random() * at / speed };
      }
      if (k === 'x') { const speed = 23 * pace, parts = [{ mesh: 'loco', at: 0 }, ...[1, 2, 3].map(i => ({ mesh: i % 2 ? 'coach' : 'blue', at: -(.6 + i * 10.4) }))], every = 6.2 + Math.random() * 1.8; return { r, dir, speed, parts, loop: speed * every, t: Math.random() * every, fast: true }; }
      if (k === 'w') { const speed = (1.15 + Math.random() * .6) * pace, parts = []; let at = 0; while (at < 34) { const mesh = pickOf(['floe2', 'floe2', 'log', 'floe1']), h = HALF[mesh]; parts.push({ mesh, at: at + h }); at += h * 2 + 1.5 + Math.random() * 1.1; } return { r, dir, speed, parts: parts.map(p => ({ ...p, at: -p.at })), loop: at, t: Math.random() * at / speed, water: true }; }
      return null;
    });
  }
  const mid = (line, p, t = line.t) => { const L = line.loop, v = ((p.at + line.speed * t) % L + L) % L; return (v - (line.fast ? 60 : L / 2)) * line.dir; };       // x of the middle of one piece
  const under = (line, x, room, t) => line.parts.find(p => Math.abs(mid(line, p, t) - x) < HALF[p.mesh] + room);
  // Seconds until an express reaches the crossing, or null while it is far.
  const coming = line => { const v = line.speed * line.t % line.loop, nose = 60 - SIDE * STEP - 6; return v < nose ? (nose - v) / line.speed : v < nose + 62 ? 0 : (line.loop - v + nose) / line.speed; };

  /* ---------- the game ---------- */
  function start(lv = level) {
    level = lv; on = true; const { rows, pace } = LEVELS[lv]; Walker.take(api); s = { mode: 'load', wait: 0, time: 0, sceneT: 0, row: 0, x: 0, yaw: 0, pitch: -.12, hop: null, ride: null, y: .34, rescues: 0, words: '', wordsFor: 0, rows, lines: lay(rows, pace), parcels: [], got: 0, best: 0, shake: 0, white: 0, bell: 0, whistled: new Set() };
    [...rows].forEach((k, r) => { if ((k === 'p' || k === 'b') && r) { const free = []; for (let c = -SIDE; c <= SIDE; c++) if (!blocked(rows, r, c) && Math.abs(c) > 1) free.push(c); if (free.length) s.parcels.push({ r, c: pickOf(free) }); } }); open('dash');
  }
  function leave() { on = false; Walker.release(); Sound.score(''); Sound.roll(0); }
  const say = (words, time = 3) => { s.words = words; s.wordsFor = time; };
  const FAIL = ['Santa: "Trains are heavy. I checked."', 'Santa: "That is lap number two for you."', 'Santa: "Left, right, THEN hop."', 'Santa: "Ho ho... no."', 'Santa: "I am putting you under H, for Hop."'], WET = ['Santa: "Fish swim. You hop."', 'Santa: "Cold? I keep a towel for this."'];
  function hop(dx, dz) {
    if (s.mode !== 'play' || s.hop) return; const r = s.row + dz, line = s.lines[r], x = line?.water || s.ride ? s.x + dx * STEP : Math.round(s.x / STEP) * STEP + dx * STEP;
    if (r < -2 || Math.abs(x) > SIDE * STEP + .9) { Sound.play('tap'); return; } const c = Math.round(x / STEP), tx = line?.water || line ? x : c * STEP;
    if (r < s.rows.length && !line && blocked(s.rows, r, c)) { Sound.play('tap'); s.nudge = .15; return; }
    s.hop = { x0: s.x, z0: s.row, y0: s.y, x1: tx, r, t: 0 }; s.ride = null; Sound.play('hop');
  }
  function land() {
    const h = s.hop; s.hop = null; s.row = h.r; s.x = h.x1; const line = s.lines[s.row], k = s.rows[s.row]; s.y = high(k || 'p');
    if (line?.water) { const p = under(line, s.x, .35); if (!p) return caught(true); s.ride = { line, p, off: hold(s.x - mid(line, p), -HALF[p.mesh] + .3, HALF[p.mesh] - .3) }; s.y = p.mesh === 'log' ? .34 : .16; Sound.play('clack'); }
    else if (k === 'b') Sound.play('crunch'); if (s.row > s.best) { s.best = s.row; if (s.row % 7 === 0) say(['Halfway to a sandwich.', 'Do not sniff the trains.', 'Lovely hopping!'][(s.row / 7 - 1) % 3], 2); }
    const i = s.parcels.findIndex(p => p.r === s.row && Math.abs(p.c * STEP - s.x) < .9); if (i >= 0) { s.parcels.splice(i, 1); s.got++; Sound.play('star'); say(`Lost parcel! ${s.got} so far.`, 1.6); }
    if (s.row >= s.rows.length) { s.mode = 'won'; s.since = 0; Sound.play('tree'); Sound.play('jingle'); say('Hattie: "MY SANDWICH! And you, of course."', 4); }
  }
  function caught(wet) {
    s.mode = 'hit'; s.since = 0; s.hop = null; s.ride = null; s.rescues++; s.white = 1; s.shake = settings.calm ? 0 : 1; s.from = [s.x, s.row * STEP]; s.wet = wet; Sound.play(wet ? 'splash' : 'boom'); say(wet ? 'SPLASH!' : 'BONK!', 1);
  }
  function update(dt) {
    s.wordsFor -= dt; s.white = Math.max(0, s.white - dt * 1.6); s.shake = Math.max(0, s.shake - dt * 1.4); s.sceneT += dt; s.nudge = Math.max(0, (s.nudge || 0) - dt); for (const l of s.lines) if (l) l.t += dt;
    if (s.mode === 'hit') {
      s.since += dt; const t = s.since, fly = settings.calm ? 1 : 3.4; if (t > .55 && !s.told) { s.told = true; Sound.play('hoho'); say(s.rescues > 7 ? 'Santa: "I should charge for these."' : pickOf(s.wet ? WET : FAIL), 3.2); }
      if (t > .55 + fly) { s.told = false; s.mode = 'play'; s.row = 0; s.x = 0; s.y = .34; s.yaw = 0; s.pitch = -.12; s.white = settings.calm ? 0 : .5; Sound.play('jingle'); } return;
    }
    if (s.mode === 'won') { s.since += dt; s.yaw *= Math.exp(-dt * 3); s.pitch += (-.05 - s.pitch) * dt * 3; if (s.since > 3.2) finish(); return; }
    s.time += dt; const turn = (Walker.down('KeyQ') ? 1 : 0) - (Walker.down('KeyE') ? 1 : 0); s.yaw += turn * dt * 2.6;
    if (s.hop) { s.hop.t += dt / .24; const h = s.hop, x = h.x0 + (h.x1 - h.x0) * Math.min(1, h.t), r = h.t > .5 ? h.r : h.z0, line = s.lines[r]; if (line && !line.water && under(line, x, .22)) return caught(); s.yaw *= Math.exp(-dt * 1.2); if (h.t >= 1) land(); }
    else { const line = s.lines[s.row]; if (s.ride) { s.x = mid(s.ride.line, s.ride.p) + s.ride.off; if (Math.abs(s.x) > SIDE * STEP + 2.2) return caught(true); } else if (line && under(line, s.x, .22)) return caught(); }
    if (s.mode === 'play') hear(dt);
  }
  function hear(dt) {                                      // bells for the next express, wheels for whatever is close
    let best = 0, pan = 0, ring = false; const right = x => -x * Math.cos(s.yaw) + 0;
    for (const l of s.lines) if (l && !l.water && Math.abs(l.r - s.row) < 5) {
      const away = Math.abs(l.r - s.row) * STEP; for (const p of l.parts) { const x = mid(l, p), d = Math.hypot(x - s.x, away), v = hold(1 - d / 22, 0, 1) * (l.fast ? 1 : .45); if (v > best) { best = v; pan = right(x - s.x) / 9; } }
      if (l.fast && Math.abs(l.r - s.row) < 3) { const w = coming(l), id = l.r + ':' + Math.floor(l.speed * l.t / l.loop); if (w < WARN) ring = true; if (w < 1.7 && w > 0 && !s.whistled.has(id)) { s.whistled.add(id); Sound.from('toot', right(-l.dir * 12) / 9, .9, Math.floor(l.r % 3)); } }
    }
    Sound.roll(best * .5, pan, 120 + best * 420); s.bell -= dt; if (ring && s.bell <= 0) { s.bell = .42; Sound.from('tap', 0, .4); }
  }
  function finish() {
    const secs = Math.max(1, Math.round(s.time)), fresh = !record[level] || secs < record[level], pay = LEVELS[level].pay + s.got * 3 - Math.min(15, s.rescues * 2); if (fresh) { record[level] = secs; try { localStorage.setItem(KEEP, JSON.stringify(record)); } catch { /* not kept this time */ } }
    const kept = Game.finishRail('dash', pay, true); result = { won: true, title: 'You crossed!', lines: [`Time ${clock(secs)}. Best ${clock(record[level])}.`, `Parcels ${s.got}. Rides with Santa ${s.rescues}.`, kept ? `+${pay} bells.` : `+${pay} bells for the village.`] }; s.mode = 'over'; Walker.release(); Sound.roll(0); open('dashover');
  }

  /* ---------- the picture ---------- */
  function draw(dt) {
    const calm = settings.calm, t = calm ? 1 : s.sceneT, things = [{ mesh: 'yard' }], puffs = [], lamps = []; let eye, yaw = s.yaw, pitch = s.pitch, roll = 0, zMe = s.row * STEP;
    if (s.hop) { const h = s.hop, k = Math.min(1, h.t), y1 = high(s.rows[h.r] || 'p'); zMe = (h.z0 + (h.r - h.z0) * ease(k)) * STEP; eye = [h.x0 + (h.x1 - h.x0) * ease(k), EYE + h.y0 + (y1 - h.y0) * k + (calm ? .1 : .42) * Math.sin(k * Math.PI), zMe]; roll = calm ? 0 : (h.x1 - h.x0) * Math.sin(k * Math.PI) * .012; }
    else eye = [s.x, EYE + s.y + (s.ride && !calm ? Math.sin(t * 2.1) * .03 : 0) - (s.nudge || 0) * .4, zMe]; if (s.ride && !calm) roll = Math.sin(t * 1.4) * .012;
    let flying = null; if (s.mode === 'hit') {               // up you go, on the back seat
      const T = s.since; if (T < .55 || calm) { pitch = s.pitch + (calm ? 0 : Math.min(1, T * 2.4) * .9); eye[1] += calm ? 0 : T * 2.4; } else { const k = Math.min(1, (T - .55) / 3.4), q = ease(k), up = Math.sin(Math.min(1, k * 1.02) * Math.PI) * 9.5 + 1.2; flying = [s.from[0] * (1 - q) + Math.sin(k * 5) * 1.6 * (1 - k), up, s.from[1] * (1 - q) + 4.5 * Math.sin(k * Math.PI)]; eye = [flying[0], flying[1] + 1.95, flying[2]]; yaw = Math.PI - (1 - q) * 1.9; pitch = -.3 - Math.sin(k * Math.PI) * .14; roll = Math.sin(k * 6) * .05; }
    }
    if (s.shake) { yaw += (Math.random() - .5) * s.shake * .06; pitch += (Math.random() - .5) * s.shake * .06; }
    if (flying) { const base = chain(move(eye[0], eye[1] - 2.05, eye[2]), ry(yaw), rx(.04)); things.push({ mesh: 'sleigh', model: chain(base, move(0, 0, 1.2)) }, { mesh: 'santa', model: chain(base, move(.36, .36, 1.75), size(.86)) }); for (let i = 0; i < 3; i++) for (const e of [-1, 1]) things.push({ mesh: 'deer', model: chain(base, move(e * .62, -.35 + i * .16 + Math.sin(t * 9 + i + e) * .07, 4.6 + i * 2.3), rx(-.06 + Math.sin(t * 9 + i * 2 + e) * .05)) }); lamps.push({ at: [eye[0] + Math.sin(yaw) * 1.6, eye[1] + .5, eye[2] + Math.cos(yaw) * 1.6], reach: 9, hue: [1.8, 1.2, .7] }); }
    const mine = eye[2] / STEP;
    for (const l of s.lines) if (l && l.r > mine - 4 && l.r < mine + 17) {
      const z = l.r * STEP; for (const p of l.parts) { const x = mid(l, p); if (Math.abs(x) > 58) continue; const y = l.water ? -.02 + (calm ? 0 : Math.sin(t * 2 + p.at) * .025) : .19, model = chain(move(x, y, z), ry(l.dir * Math.PI / 2), l.water ? size(1) : size(.72, .9, 1)); things.push({ mesh: p.mesh, model });
        if (p.mesh === 'loco' || p.mesh === 'dot') { const f = l.dir, hx = x + f * (p.mesh === 'loco' ? 5.2 : 2), hy = p.mesh === 'loco' ? 2.9 : 2.6; puffs.push({ at: [hx, hy, z], r: 1, hue: [.8, .62, .34, 0] }, { at: [hx + f * 4.5, hy - .5, z], ax: [0, 1.1, 0], ay: [f * 4.5, -.3, 0], hue: [.2, .17, .1, 0], kind: 1 }); if (Math.abs(l.r - mine) < 6 && Math.abs(hx) < 30) lamps.push({ at: [hx, hy, z], reach: l.fast ? 26 : 13, hue: [2.6, 2.1, 1.3], aim: [f, -.08, 0], wide: .72, rank: Math.abs(l.r - mine) + (l.fast ? 0 : 2) }); if (!calm) for (let i = 0; i < 4; i++) { const a = (t * 1.3 + i / 4) % 1; puffs.push({ at: [x + f * (p.mesh === 'loco' ? 4 : 1) - f * a * (l.fast ? 9 : 3), 3.7 + a * 1.6, z], r: .4 + a * 1.3, hue: [.32 * (1 - a), .34 * (1 - a), .4 * (1 - a), .5 * (1 - a)] }); } } }
      if (!l.water) for (const e of [-1, 1]) { const warn = l.fast && coming(l) < WARN, lit = warn && (calm || Math.floor(s.sceneT * 5) % 2 === (e > 0 ? 0 : 1)); things.push({ mesh: 'signal', model: chain(move(e * 10.2, 0, z - .95), ry(Math.PI)) }); if (warn) { puffs.push({ at: [e * 10.2 - (calm ? 0 : e * 0) + (lit ? .19 : -.19), 2.07, z - 1.1], r: .75, hue: [1.6, .1, .05, 0] }); if (e > 0 === (l.dir < 0)) lamps.push({ at: [e * 9.8, 2.1, z - 1.3], reach: 9, hue: [2.4, .2, .1], rank: Math.abs(l.r - mine) }); } }
    }
    for (const p of s.parcels) if (p.r > mine - 3 && p.r < mine + 14) { const y = high(s.rows[p.r]) + .12 + (calm ? 0 : Math.sin(t * 2.4 + p.r) * .06); things.push({ mesh: 'parcel', model: chain(move(p.c * STEP, y, p.r * STEP), ry(calm ? .4 : t * .9 + p.r)) }); puffs.push({ at: [p.c * STEP, y + .25, p.r * STEP], r: .75, hue: [.42, .3, .1, 0] }); }
    const f = s.rows.length * STEP - 1; things.push({ mesh: 'lunch', model: chain(move(-.3, .82, f + 4.6), ry(Math.PI)) }, { mesh: 'hattie', model: M4.one(), near: true, bones: Cast.pose({ x: 1.5, y: .34, z: f + 3.4, yaw: Math.PI + (s.mode === 'won' ? Math.sin(t * 2) * .1 : 0), right: s.mode === 'won' ? [2.6, .4 + Math.sin(t * 9) * .4] : [.1, .3], left: s.mode === 'won' ? [2.6, .4 - Math.sin(t * 9) * .4] : [.1, .3], look: Math.sin(t * .7) * .3, breath: Math.sin(t * 2), wide: .3 }) }); puffs.push({ at: [-.3, 1, f + 4.6], r: 1.3, hue: [.5, .36, .12, 0] });
    for (const [x, r] of [...posts(s.rows), [6.9, -1.5], [-6.9, -1.5], [3.3, s.rows.length + 1], [-3.3, s.rows.length + 1]]) { const z = r * STEP, y = (r >= 0 && r < s.rows.length ? high(s.rows[r]) : .34) + 3.15, d = Math.hypot(x - eye[0], z - eye[2]); if (d > 46 || r < mine - 5) continue; puffs.push({ at: [x * 1.02, y, z], r: 1.15, hue: [.62, .38, .15, 0] }); if (d < 26) lamps.push({ at: [x * 1.02, y, z], reach: 13, hue: [2.5, 1.5, .7].map(v => v * hold((26 - d) / 8, 0, 1)), rank: d / 5 + 1 }); }
    lamps.push({ at: [0, 4, f + 5], reach: 15, hue: [2.2, 1.4, .7], rank: Math.max(1, (f - eye[2]) / 6) }); if (s.mode === 'play') lamps.push({ at: [eye[0], eye[1] + .3, eye[2]], reach: 7, hue: [.5, .42, .36], rank: 0 }); lamps.sort((a, b) => (a.rank || 0) - (b.rank || 0));
    const wide = innerWidth > innerHeight, ok = Walker.show({ eye, yaw, pitch, roll, fov: wide ? 1.12 : 1.42, above: [.13, .17, .3], below: [.09, .1, .16], moon: { to: [-.42, .58, .7], hue: [.2, .27, .46] }, fog: { hue: [.05, .07, .15], thick: .00042 }, sky: { low: [.1, .13, .26], high: [.015, .025, .075], dance: calm ? .5 : .8 }, lamps, things, puffs, snow: calm ? null : { n: 420, room: [22, 11, 22], vel: [.6, -1.3, -.3] }, time: t }, dt);
    if (ok && s.white > 0 && !(calm && s.mode !== 'hit')) { g.globalAlpha = Math.min(.9, s.white) * (calm ? .5 : 1); g.fillStyle = s.wet ? '#bfe4ff' : '#ffffff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } return ok;
  }
  // Red arrows at the edge: the side the next train comes from, on the lines right in front of you.
  function hud() {
    const n = s.rows.length, w = Math.min(120, W - 90), x = (W - w) >> 1; rect(g, x - 1, 7, w + 2, 5, '#0a0710'); rect(g, x, 8, w, 3, '#2a3550'); rect(g, x, 8, Math.round(w * hold(s.row / n, 0, 1)), 3, '#ffd86b'); disc(g, x + Math.round(w * hold(s.row / n, 0, 1)), 9, 3, '#fff3dc');
    for (let i = 0; i < s.got; i++) { rect(g, 7 + i * 9, 7, 7, 6, '#a8323f'); rect(g, 10 + i * 9, 7, 1, 6, '#ffd86b'); rect(g, 7 + i * 9, 9, 7, 1, '#ffd86b'); }
    if (s.mode === 'play') for (const l of [1, 2].map(d => s.lines[s.row + d]).concat(s.lines[s.row] || null)) if (l && !l.water) {
      const near = l.fast ? coming(l) < WARN : l.parts.some(p => { const x = mid(l, p) * l.dir; return x < 0 && x > -l.speed * 1.6 - HALF[p.mesh] - 4; }), level2 = l.r - s.row; if (!near || (!l.fast && level2 !== 1)) continue; const left = -l.dir > 0 === Math.cos(s.yaw) > 0, a = l.fast && !settings.calm ? .55 + .45 * Math.sin(now * 14) : .8, y = (H >> 1) + 14 - level2 * 16; g.globalAlpha = level2 === 1 ? a : a * .55;
      for (let k = 0; k < (l.fast ? 3 : 1); k++) for (let i = 0; i < 6; i++) rect(g, left ? 6 + k * 6 + i : W - 7 - k * 6 - i, y - 5 + i, 2, 11 - i * 2, l.fast ? '#ff5a4a' : '#ffc46a'); g.globalAlpha = 1;
    }
    const low = H - (Walker.touch ? 84 : 26); if (s.wordsFor > 0) Walker.words(s.words, low, '#fff0d0', s.wordsFor * 2); else if (s.mode === 'play' && s.time < 9 && !s.best) Walker.words(Walker.touch ? 'Tap to hop. Swipe to hop sideways. Drag to look.' : 'W A S D or arrows hop. Move the mouse to look. Q and E peek.', low, '#cfe0ff', 1);
    for (const c of controls) if (c.id === 'pause') Walker.pauseMark(c); else if (c.way) { Walker.dot(c.x + c.w / 2, c.y + c.h / 2, c.w / 2, '#0a0710', .5); Walker.dot(c.x + c.w / 2, c.y + c.h / 2, c.w / 2 - 2, '#2a3560', .7); const [dx, dy] = c.way, cx = c.x + (c.w >> 1), cy = c.y + (c.h >> 1); for (let i = 0; i < 6; i++) { const q = i - 2, n2 = 5 - i; if (dx) rect(g, cx - dx * q * -1 - 0, cy - n2, 1, n2 * 2 + 1, '#fff0d0'); else rect(g, cx - n2, cy - dy * q, n2 * 2 + 1, 1, '#fff0d0'); } }
  }
  function frame(dt) {
    if (s.mode === 'load') { Walker.curtain('Waking the signalman...'); if (++s.wait < 3) return; if (!Glass.open('dash' + level, kit(level))) return broken(); s.mode = 'play'; Sound.score('Jingle Bells', .92 + level * .12); say('Hattie left her lunch on the far platform.', 4); return; }
    if (screen === 'dash' && !document.hidden) update(Math.min(dt, .05)); else Sound.roll(0); if (!on) return; if (s.mode === 'over' && screen !== 'dashover') return; if (!draw(dt)) return broken(); if (screen === 'dash') hud();
  }
  function broken() { result = { title: 'Fog on the line', lines: ['This browser cannot draw', 'the 3D junction right now.'] }; s.mode = 'over'; Walker.release(); Sound.score(''); g.fillStyle = '#070912'; g.fillRect(0, 0, W, H); if (screen !== 'dashover') open('dashover'); }

  /* ---------- hands ---------- */
  const WAYS = { ArrowUp: [0, 1], KeyW: [0, 1], Space: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [1, 0], KeyA: [1, 0], ArrowRight: [-1, 0], KeyD: [-1, 0] };
  const pause = () => { if (screen !== 'dash' || !['play', 'hit'].includes(s.mode)) return; Walker.release(); Sound.roll(0); open('dashpause'); };
  const pad = (id, label, x, y, w, way) => ({ id, label, way: [way[0] * -1, way[1]], x, y, w, h: w, click: () => hop(...way) });
  const api = {
    screen: 'dash', start, leave, frame, pause, record, LEVELS, key: e => Walker.key(e),
    press(code) { if (WAYS[code]) hop(...WAYS[code]); }, tap() { hop(0, 1); }, swipe(way) { hop(...{ fwd: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] }[way]); },
    look(dx, dy) { if (s.mode !== 'play') return; s.yaw = hold(s.yaw + dx, -1.75, 1.75); s.pitch = hold(s.pitch + dy, -.9, .7); },
    controls() { const u = 26, x = W - u * 3 - 8, y = H - u * 2 - 10, list = [{ id: 'pause', label: 'Pause', click: pause, x: W - 22, y: 6, w: 16, h: 16 }]; return Walker.touch ? [pad('fwd', 'Hop forward', x + u, y, u - 2, [0, 1]), pad('left', 'Hop left', x, y + u, u - 2, [1, 0]), pad('back', 'Hop back', x + u, y + u, u - 2, [0, -1]), pad('right', 'Hop right', x + u * 2, y + u, u - 2, [-1, 0]), ...list] : list; },
    get on() { return on; }, get state() { return s; }, get result() { return result; }, get level() { return level; }, mid, under, blocked,
  };
  return api;
})();

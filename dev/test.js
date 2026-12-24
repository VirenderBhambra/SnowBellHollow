// Drive the game from a browser console or a script. Never loaded by index.html. Load it with:
//   (0,eval)(await (await fetch('/dev/test.js',{cache:'reload'})).text())
// It stops the clock (adv() moves time; call it again after resizing, which wipes the canvas) and puts the player's own save aside. Call T.restore() when done.
window.T = {
  errs: [],
  adv(s) { for (let i = 0; i < s * 30; i++) { last = 0; frame(33.333); } },                 // run s seconds of game
  btn(id) { controls.find(c => c.id === id).click(); },
  key(code, type = 'keydown') { dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true })); },
  tap(x, y) {                                                                               // art pixels on the screen
    const o = { clientX: x * css, clientY: y * css, bubbles: true, pointerId: 1, button: 0 };
    const hit = document.elementFromPoint(o.clientX, o.clientY) || canvas;                    // a button if one lies there, or else the canvas
    for (const t of ['pointermove', 'pointerdown', 'pointerup']) hit.dispatchEvent(new PointerEvent(t, o));
    if (hit !== canvas) hit.click();
  },
  load(o) {                                                                                 // start from any point: T.load({ area: 'caves', x: 200, y: 165, quest: 13 })
    if (Game.active) Game.leave();
    Game.begin(Object.assign({ area: 'hollow', x: 404, y: 333, bells: 20, quest: 6, lamps: Array(6).fill(true), seen: ['home', 'tree'], best: 14, sledFar: 0, mailBest: 0, gems: [false, false, false], closet: [], candles: 3, wear: { ...Wardrobe.START } }, o));
    T.adv(.3); while (screen === 'talk') T.btn('next');
  },
  misplaced() {                                                                             // buttons that no longer lie where a fresh layout (what is drawn) puts them
    const spot = c => [c.id, c.x, c.y, c.w, c.h].join(), fresh = describeControls().map(spot).join(' '), real = controls.map(spot).join(' ');
    return fresh === real ? null : [screen, real, fresh];
  },
  puzzles() {                                                                               // solve every crystal at every level using hints
    const out = [];
    for (let c = 0; c < 3; c++) for (let l = 0; l < 4; l++) {
      T.load({ area: 'caves', x: 200, y: 165, quest: 13 }); Prism.start(c, l); open('prism');
      for (let n = 0; n < 60 && Prism.game.solvedAt === null; n++) { T.btn('hint'); T.adv(.3); }
      T.adv(3); out.push([c, l, !!Prism.game.done]);
    }
    return out;
  },
  fuzz(n = 60, only) {                                                                            // random clicks in every area; keep n small, long scripts time out
    for (const [area, x, y] of [['hollow', 404, 333], ['woods', 300, 330], ['caves', 200, 300], ['station', 384, 280], ['church', 224, 312]].filter(a => !only || a[0] === only)) {
      T.load({ area, x, y, quest: 24 });
      for (let i = 0; i < n; i++) {
        const live = controls.filter(c => c.click && !c.disabled);
        if (Math.random() < .25 && live.length) live[Math.floor(Math.random() * live.length)].click(); else T.tap(Math.random() * W, Math.random() * H);
        T.adv(.2); if (!Game.active) T.load({ area, x, y, quest: 24 });
      }
    }
    return T.errs;
  },
  restore() {
    if (Game.active) Game.leave();
    const kept = JSON.parse(sessionStorage.getItem('kept-save')); localStorage.clear(); for (const k in kept) localStorage[k] = kept[k];
    sessionStorage.removeItem('kept-save'); location.reload();
  },
};
if (!sessionStorage.getItem('kept-save')) sessionStorage.setItem('kept-save', JSON.stringify({ ...localStorage }));
window.requestAnimationFrame = () => 0;
addEventListener('error', e => T.errs.push(`${e.message} ${(e.filename || '').split('/').pop()}:${e.lineno}`));
// Plays "He Sees You" by itself: walks the gold trail, shuts its eyes when he comes. skill 0-1 is how often it remembers to.
T.dread = (skill = 1, limit = 240) => {
  Dread.start(); T.adv(.2); const log = [], see = w => { const s = Dread.state; log.push([w, +s.time.toFixed(1), s.got, s.lives]); }; let was = '', shut = false, brave = Math.random() < skill;
  const hold = on => { if (on !== shut) { T.key('Space', on ? 'keydown' : 'keyup'); shut = on; } };
  T.key('Space'); T.key('Space', 'keyup');
  for (let i = 0; i < limit * 15 && screen === 'dread'; i++) {
    const s = Dread.state, h = s.him, d = h ? Math.hypot(h.x - s.x, h.z - s.z) : 99, tag = s.mode + (h ? ':' + h.state : '') + s.got; if (tag !== was) { was = tag; see(tag); if (h?.state === 'notice') brave = Math.random() < skill; }
    if (s.first && s.mode === 'play') { T.key('Space'); T.key('Space', 'keyup'); shut = false; }
    const danger = h && brave && (['notice', 'hunt', 'sniff'].includes(h.state) && d < 5 || (h.state === 'leave' && d < 2.6)); hold(!!danger);
    if (!danger && s.mode === 'play') { s.trail = Dread.path(); const p = s.trail[0] || [s.bells[0]?.x ?? 6.35, s.bells[0]?.z ?? 1.6]; s.yaw = Math.atan2(p[0] - s.x, p[1] - s.z); T.key('ArrowUp'); } else T.key('ArrowUp', 'keyup');
    for (let k = 0; k < 2; k++) { last = 0; frame(33.333); }
  }
  hold(false); return { end: screen, title: Dread.result?.title, time: Math.round(Dread.state.time), got: Dread.state.got, lives: Dread.state.lives, log };
};
// Plays "Mind the Trains" by itself: looks 14 s ahead for a way over, a quarter of a second at a time. T.dash(level) says how it went.
T.dash = (level = 0, limit = 150) => {
  Dash.start(level); T.adv(.2); const D = .25, HOP = [[0, 1], [1, 0], [-1, 0], [0, -1], null], WAY = new Map(HOP.map((h, i) => [i, h]));
  const plan = () => {
    const s = Dash.state, n = s.rows.length, key = q => [q.r, Math.round(q.x * 2), q.k].join(), start = { r: s.row, x: s.x, k: 0 }, queue = [start], seen = new Set([key(start)]); let best = start;
    for (let i = 0; i < queue.length && i < 60000; i++) {
      const q = queue[i]; if (q.r > best.r || (q.r === best.r && !s.lines[q.r] && s.lines[best.r])) best = q; if (q.r >= n) break; if (q.k > 56) continue;
      for (let m = 0; m < 5; m++) {
        const h = WAY.get(m), here = s.lines[q.r], t = q.k * D; let r = q.r, x = q.x; if (h) { r += h[1]; x = (here?.water || s.lines[r]?.water ? x : Math.round(x / 2) * 2) + h[0] * 2; } else if (here?.water) x += here.dir * here.speed * D;
        if (r < 0 || Math.abs(x) > 8.6) continue; const l = s.lines[r]; if (!l && r < n) { x = Math.round(x / 2) * 2; if (Dash.blocked(s.rows, r, x / 2)) continue; }
        if (l?.water) { if (!Dash.under(l, x, 0, l.t + t + D)) continue; } else if (l && [.4, .7, 1, 1.3].some(f => Dash.under(l, x, .5, l.t + t + D * f))) continue; if (h && here && !here.water && Dash.under(here, q.x, .5, here.t + t + D * .5)) continue;
        const next = { r, x, k: q.k + 1, from: q, m }; if (!seen.has(key(next))) { seen.add(key(next)); queue.push(next); }
      }
    }
    const path = []; for (let q = best; q.from; q = q.from) path.unshift(q.m); return path;
  };
  let path = []; while (screen === 'dash' && Dash.state.time < limit) { if (Dash.state.mode !== 'play') { path = []; T.adv(D); continue; } if (!path.length) path = plan(); const h = WAY.get(path.shift() ?? 4); if (h) { const x = h[0]; T.key(h[1] > 0 ? 'KeyW' : h[1] < 0 ? 'KeyS' : x > 0 ? 'KeyA' : 'KeyD'); T.key('KeyW', 'keyup'); } for (let i = 0; i < 6; i++) { last = 0; frame(1000 * D / 6); } }
  return { end: screen, result: Dash.result?.lines, row: Dash.state.row, time: Math.round(Dash.state.time), rescues: Dash.state.rescues };
};
// Stands you somewhere in the Express game: T.express(level, 'hall' | wagon number | 'cab', {x,z,yaw,pitch,tell}).
T.express = (level = 0, where = 'hall', at = {}) => {
  if (!Express.on || Express.level !== level || ['over', 'late', 'stop'].includes(Express.state.mode) || (where === 'hall') !== (Express.state.mode === 'hall')) { Express.start(level); for (let i = 0; i < 5; i++) { last = 0; frame(33.333); } }
  const s = Express.state; if (where !== 'hall') { s.gun = true; if (s.mode === 'hall') { s.x = -2.4; s.z = 17.1; last = 0; frame(33.333); } const want = where === 'cab' ? Express.LEVELS[level].wagons.length : where; if (at.tell) s.tells = [at.tell]; Express.enter(want); }
  s.fade = 0; for (const k of ['x', 'z', 'yaw', 'pitch']) if (at[k] !== undefined) s[k] = at[k]; last = 0; frame(33.333); return s;
};
// Stands you in front of the snowman of a wagon, to look at one tell.
T.tell = (tell, level = 0, n = 0) => { const s = T.express(level, n, { tell }); const p = s.people.find(q => q.fake), f = Math.cos(p.seat.yaw); s.z = Math.max(.5, Math.min(13.4, p.seat.z + f * 1.3)); s.x = 0; s.wordsFor = s.signFor = 0; const h = Express.headOf(p); s.yaw = Math.atan2(h[0] - s.x, h[2] - s.z); s.pitch = -.3; s.tunnel = tell === 'dark' ? 0 : 99; T.adv(1.2); return tell + ' ' + p.look; };
// Rides the Express by itself: finds the snowman of every wagon, shoots, walks on, beats the driver and pulls the brake.
T.ride = (level = 0) => {
  const s = T.express(level, 0), step = () => { last = 0; frame(33.333); }, look = (x, y, z) => { s.yaw = Math.atan2(x - s.x, z - s.z); s.pitch = Math.atan2(y - 1.52, Math.hypot(x - s.x, z - s.z)); }; let n = 0; const wagons = new Set();
  while (screen === 'express' && n++ < 9000) {
    wagons.add(s.n); const d = s.drive;
    if (s.mode === 'ride' && !s.done && s.fade < .1) { const p = s.people.find(q => q.fake), z = p.seat.z + Math.cos(p.seat.yaw) * 1.1; if (Math.abs(s.z - z) > .15 && z > .5 && z < 13.4) { s.yaw = z > s.z ? 0 : Math.PI; s.pitch = 0; T.key('KeyW'); } else { T.key('KeyW', 'keyup'); look(...Express.headOf(p)); T.key('Space'); T.key('Space', 'keyup'); } }
    else if (s.mode === 'ride') { s.yaw = s.pitch = 0; T.key('KeyW'); }
    else if (d) { T.key('KeyW', 'keyup'); if (d.state === 'gone') T.key('KeyE'); else if (d.up > .8 && s.cool <= 0) { look(d.x, .98, 2.05); T.key('Space'); T.key('Space', 'keyup'); } }
    step();
  }
  T.key('KeyE', 'keyup'); T.key('KeyW', 'keyup'); return { end: screen, wagons: wagons.size, title: Express.result?.title, lines: Express.result?.lines, left: Math.round(s.left), wrong: s.wrong, frames: n };
};

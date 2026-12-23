'use strict';
// Real Christmas, by the clock of your own computer. On 24 December the sleigh flies over the village and everyone meets at
// the church gate at midnight; from the 25th to 6 January a present waits on your doorstep. game.js walks, saves and pays.
const Eve = (() => {
  const TABLE = [816, 300], DOORSTEP = [174, 402], BY_TABLE = [796, 304], BY_DOOR = [156, 404], YOU = [789, 314], GATE = 789, OVER = 6, FALL = 2.6;
  // Who stands where along the wall, and what they say when their candle is lit.
  const SPOTS = { wick: [-22, 300, 'Professional work, that.'], clove: [22, 300, 'Smells like cake. My sleeve!'], fern: [-42, 300, 'Lovely, dear.'], pip: [42, 300, 'Special delivery: fire!'], holly: [-62, 300, 'Fa la la... ooh.'], noel: [62, 300, 'Now I can read the words!'], juno: [-82, 301, 'Mine is brighter.'], bram: [82, 301, 'Can I eat it?'] };
  const GUESTS = { wren: [0, 284], rowan: [-50, 270], opal: [48, 270], marlow: [-72, 270] };       // they brought their own
  const TREATS = [['hat', 'santa'], ['coat', 'santa'], ['legs', 'santa'], ['boots', 'santa'], ['extra', 'sack'], ['hat', 'antlers'], ['extra', 'wings'], ['hat', 'crown']];      // the first one you do not have yet
  const FOUND = ['Socks! Two left ones.', 'A smaller box. And bells!', 'Bells! And a carrot. Bitten.', 'To: whoever finds this.'];

  let clock = null;                                      // dev: Eve.clock = '2026-12-24T20:00' to try a date
  const date = () => clock ? new Date(clock) : new Date();
  const day = () => { const d = date(), m = d.getMonth(), n = d.getDate(); return m === 11 && n === 24 ? 'eve' : m === 11 && n > 24 || m === 0 && n < 7 ? 'morning' : ''; };
  const year = () => date().getFullYear() - (date().getMonth() === 0 ? 1 : 0);

  /* ---------- in the village: the sleigh passes, and now and then something falls off ---------- */
  let flight = null, next = 0, gift = null;
  function reset() { flight = gift = null; next = now + 7; }
  function landing(me) {
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * 7, d = 38 + Math.random() * 34, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d * .7;
      if (!World.free(x, y) || World.kind(x, y) === 'ice') continue;
      const end = World.route(me.x, me.y, x, y).pop(); if (end && Math.hypot(end[0] - x, end[1] - y) < 3) return [x, y];
    }
    return null;
  }
  function roam(me) {
    if (!flight) { if (now > next) { flight = { at: now, dropped: false }; Sound.play('jingle'); } return; }
    const t = (now - flight.at) / OVER;
    if (t > .45 && !flight.dropped) { flight.dropped = true; Sound.play('hoho'); const spot = !gift && landing(me); if (spot) gift = { x: spot[0], y: spot[1], at: now }; }
    if (t > 1) { flight = null; next = now + 70 + Math.random() * 40; }
  }
  const height = g0 => settings.calm ? 0 : Math.max(0, 1 - (now - g0.at) / FALL) * 120;
  const landed = () => gift && !height(gift) ? gift : null;
  function take() { gift = null; return FOUND[Math.floor(Math.random() * FOUND.length)]; }
  function drawSleigh(t, high) {                         // t: 0 on the left edge, 1 gone on the right
    const still = settings.calm, x = Math.round(still ? W / 2 - 46 : -122 + t * (W + 160)), y = Math.round(high - (still ? 0 : Math.sin(t * Math.PI) * 14));
    g.save(); if (still) g.globalAlpha = Math.max(0, Math.min(1, t * 6, (1 - t) * 6));
    else for (let i = 0; i < 46; i++) { const n = noise(i, 41), back = i * 3 + n * 6; g.globalAlpha = (1 - i / 46) * (.4 + .6 * Math.abs(Math.sin(now * 5 + i))); rect(g, x - 24 - back, y - 4 + (n - .5) * 9 + back * .07, i % 4 ? 1 : 2, i % 4 ? 1 : 2, i % 3 ? '#ffe98f' : '#ffffff'); }
    if (!still) g.globalAlpha = 1;
    glow(g, x, y - 8, 34, '#ffb84a', .35 * g.globalAlpha); santaSleigh(g, x, y, still ? 0 : now); g.restore();
  }
  function drawSky() { if (flight) drawSleigh((now - flight.at) / OVER, Math.max(66, H * .36)); }

  /* ---------- pictures ---------- */
  function box(p, x, y, c = '#d2433f', ribbon = '#ffd86b') {      // a proper present, with a bow
    x = Math.round(x); y = Math.round(y);
    rect(p, x - 8, y - 12, 17, 13, WOOD.line); rect(p, x - 7, y - 11, 15, 11, c); rect(p, x - 7, y - 11, 4, 11, 'rgba(255,255,255,.18)'); rect(p, x + 5, y - 11, 3, 11, 'rgba(20,10,40,.28)');
    rect(p, x - 9, y - 15, 19, 5, WOOD.line); rect(p, x - 8, y - 14, 17, 3, c); rect(p, x - 8, y - 14, 17, 1, 'rgba(255,255,255,.35)');
    rect(p, x - 1, y - 14, 3, 14, ribbon); rect(p, x - 7, y - 6, 15, 2, ribbon); rect(p, x + 1, y - 14, 1, 14, '#d0912f');
    for (const s of [-1, 1]) { rect(p, x + (s < 0 ? -5 : 2), y - 19, 4, 5, WOOD.line); rect(p, x + (s < 0 ? -4 : 2), y - 18, 3, 3, ribbon); } rect(p, x - 1, y - 17, 3, 3, '#fff0a8');
  }
  function table(p) {                                    // spare candles by the gate
    const [x, y] = TABLE;
    for (const dx of [-11, 9]) { rect(p, x + dx, y - 9, 3, 10, WOOD.line); rect(p, x + dx + 1, y - 9, 1, 9, WOOD.mid); }
    rect(p, x - 14, y - 13, 29, 6, WOOD.line); rect(p, x - 13, y - 12, 27, 4, '#a8323f'); rect(p, x - 13, y - 12, 27, 1, '#e8707a'); for (let i = 0; i < 27; i += 3) rect(p, x - 13 + i, y - 8, 2, 2, '#fffaf0');
    [[-10, 6], [-5, 9], [0, 5], [5, 8], [10, 6]].forEach(([dx, h], i) => { rect(p, x + dx - 1, y - 13 - h, 4, h + 1, WOOD.line); rect(p, x + dx, y - 12 - h, 2, h, '#fff3dc'); rect(p, x + dx, y - 14 - h - (!settings.calm && Math.sin(now * 8 + i * 2) > 0 ? 1 : 0), 2, 3, '#ff9a3c'); rect(p, x + dx, y - 13 - h, 1, 1, '#fff6cf'); glow(p, x + dx, y - 13 - h, 11, '#ff9a3c', .5); });
  }
  // What stands in the village just now: { y, x, box, up, paint }
  function bodies(waiting) {
    if (on) return [];
    const list = [];
    if (day() === 'eve') list.push({ id: TABLE, x: TABLE[0], y: TABLE[1], box: [-24, -40, 48, 46], paint: table });
    if (gift) { const up = height(gift); list.push({ id: gift, x: gift.x, y: gift.y, box: [-22, -150, 44, 160], paint: p => { footShadow(p, Math.round(gift.x), Math.round(gift.y), 7); if (up) parachuteGift(p, Math.round(gift.x), Math.round(gift.y - up), '#4fa36b', true); else { box(p, gift.x, gift.y, '#4fa36b'); glow(p, gift.x, gift.y - 8, 20, '#ffb84a', .4); } } }); }
    if (waiting) list.push({ id: DOORSTEP, x: DOORSTEP[0], y: DOORSTEP[1], box: [-34, -44, 68, 60], paint: p => { footShadow(p, ...DOORSTEP, 10); box(p, ...DOORSTEP); glow(p, DOORSTEP[0], DOORSTEP[1] - 8, 30, '#ffb84a', settings.calm ? .45 : .4 + Math.sin(now * 3) * .12); } });
    return list;
  }

  /* ---------- midnight at the gate: one flame, passed from hand to hand ---------- */
  let on = false, game = null, phase = '', phaseAt = 0, flames = new Map(), sent = [], tolls = 0, drops = [];
  const crowd = () => game.folk.filter(f => SPOTS[f.id]), dark = () => crowd().filter(f => !flames.has(f.id) && !sent.some(s => s.to === f));
  const since = () => now - phaseAt, enter = p => { phase = p; phaseAt = now; };
  function cast(all) {
    return all.filter(v => SPOTS[v.id] || GUESTS[v.id]).map(v => { const [dx, y] = SPOTS[v.id] || GUESTS[v.id]; return { ...v, fixed: false, home: [GATE + dx, y], x: GATE + dx, y, to: null, wait: 9, view: 'down', flip: dx > 0, stride: 0 }; });
  }
  function start(g0) {
    on = true; game = g0; flames = new Map(Object.keys(GUESTS).map(id => [id, -9])); flames.set('me', -9); sent = []; drops = []; tolls = 0; flight = gift = null; enter('flame');
    Sound.playSong('Silent Night'); game.chat('One flame. Pass it on!', game.folk.find(f => f.id === 'wren'));
  }
  function stop() { on = false; game = null; }
  function light(id) {
    const f = dark().find(f => f.id === id); if (!f || phase !== 'flame') return;
    const from = [game.me, ...crowd().filter(f => flames.has(f.id))].sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];      // from the nearest candle that burns
    sent.push({ from, to: f, at: now }); Sound.play('move');
    open('eve', dark()[0]?.id);
  }
  function update() {
    if (phase === 'flame') {
      for (const s of sent.filter(s => now - s.at > (settings.calm ? 0 : .45))) { sent.splice(sent.indexOf(s), 1); flames.set(s.to.id, now); Sound.play('chime', Math.min(8, crowd().filter(f => flames.has(f.id)).length)); game.chat(SPOTS[s.to.id][2], s.to); if (crowd().every(f => flames.has(f.id))) phaseAt = now; }
      if (crowd().every(f => flames.has(f.id)) && since() > 2.4) { enter('hush'); buildControls(); }
    } else if (phase === 'hush') {
      if (tolls < 3 && since() > .8 + tolls * 1.5) { tolls++; Sound.play('toll'); }
      if (since() > 5) { enter('sky'); Sound.play('hoho'); Sound.play('jingle'); game.cheer(11); document.getElementById('say').textContent = 'The sleigh flies over the church. Merry Christmas!'; }
    } else if (phase === 'sky') {
      const t = since() / OVER;
      for (let i = drops.length; i < 5; i++) if (t > .22 + i * .13) { drops.push({ x: GATE - 70 + i * 34, y: i % 2 ? 318 : 320, at: now, c: ['#4fa36b', '#d2433f', '#3f86a8'][i % 3] }); Sound.play('pop'); }
      if (since() > 7.5) { enter('after'); open('eve', 'done'); }
    }
  }
  const bright = id => flames.has(id) ? settings.calm ? 1 : Math.min(1, (now - flames.get(id)) / .6) : 0;
  const beam = () => [...game.folk, { ...game.me, id: 'me' }].filter(f => bright(f.id)).map(f => [f.x, f.y, 38, bright(f.id) * .9]);
  function gloom() { const t = settings.calm ? 1 : Math.min(1, since() / 1.4); return phase === 'flame' ? .84 : phase === 'hush' ? .84 + t * .04 : phase === 'sky' ? .88 - t * .36 : .52; }
  function big(s, y) {
    const n = textWidth(s) * 2 < W - 8 ? 2 : 1, x = Math.round(W / 2 - textWidth(s) * n / 2), wide = textWidth(s) * n / 2 + 40, f = g.createLinearGradient(W / 2 - wide, 0, W / 2 + wide, 0);
    for (const [at, a] of [[0, 0], [.2, .74], [.8, .74], [1, 0]]) f.addColorStop(at, `rgba(20,16,40,${a})`); g.fillStyle = f; g.fillRect(W / 2 - wide, y - 6, wide * 2, 8 * n + 12);
    g.save(); g.translate(x, y); g.scale(n, n); text(g, s, 1, 1, '#4a2a2c'); text(g, s, 0, 0, '#ffe27d'); g.restore();
  }
  function draw(time) {
    game.world(time);
    for (const s of sent) { const t = Math.min(1, (now - s.at) / .45), x = s.from.x + (s.to.x - s.from.x) * t, y = s.from.y + (s.to.y - s.from.y) * t, up = 17 + Math.sin(t * Math.PI) * 12; glow(g, Math.round(View.X(x, y)), Math.round(View.Y(y, up)), 16, '#ff9a3c', .8); View.dot(x - 1, y, 3, 3, '#fff0a8', up); }
    for (const d of drops) { const up = height(d), x = Math.round(View.X(d.x, d.y)), y = Math.round(View.Y(d.y, up)); if (up) parachuteGift(g, x, y, d.c, true); else box(g, x, y, d.c); }
    if (phase === 'sky' && since() < OVER) drawSleigh(since() / OVER, Math.max(58, H * .28));
    const foot = H - (W < 260 ? 60 : 24);
    if (phase === 'flame') { const all = crowd().length, s = dark().length ? `Pass the flame on: ${all - dark().length} of ${all}` : 'Look at that.'; g.fillStyle = 'rgba(20,16,40,.72)'; const w = textWidth(s) + 14; g.fillRect((W - w) >> 1, foot, w, 15); textCentered(g, s, W / 2, foot + 4, '#ffe27d'); }
    if (phase === 'hush') big('Midnight', foot - 8);
    if (phase === 'sky' || phase === 'after') big('Merry Christmas!', foot - 26);
    if (phase === 'flame') game.bubble();
    for (const c of controls) if (c.board) drawBoard(c); else if (isHot(c)) speech(g, 'Light', c.x + (c.w >> 1), c.y - 18);
  }
  function key(e) {
    if (e.code !== 'Escape') return false;
    if (!e.repeat) leave(); return true;
  }
  const leave = () => { Sound.play('select'); game.finish(phase === 'sky' || phase === 'after'); };
  function controlsFor() {
    View.look(game.me.x, game.me.y, World.WIDTH, World.HEIGHT);
    if (phase === 'after') return [{ id: 'done', label: 'Back to the village', board: true, nav: true, x: (W >> 1) - 56, y: H - (W < 260 ? 56 : 24), w: 112, h: 16, click: leave }];
    return [...(phase === 'flame' ? dark().sort((a, b) => a.x - b.x).map(f => ({ id: f.id, label: `Light the candle of ${f.name}`, nav: true, x: Math.round(View.X(f.x, f.y)) - 10, y: Math.round(View.Y(f.y, 36)), w: 20, h: 38, click: () => light(f.id) })) : []),
      { id: 'skip', label: 'Leave', board: true, x: W - 46, y: 8, w: 40, h: 14, click: leave }];
  }
  return {
    TABLE, DOORSTEP, BY_TABLE, BY_DOOR, YOU, TREATS, reset, roam, take, bodies, table, box, drawSky, cast, start, stop, light, update, beam, draw, key, controls: controlsFor,
    carry: f => flames.has(f.id) ? 'flame' : 'candle', bright,
    get on() { return on; }, get day() { return day(); }, get year() { return year(); }, get gift() { return landed(); }, get gloom() { return gloom(); }, get lamps() { return phase === 'flame' || phase === 'hush' ? .25 : 1; }, get phase() { return phase; },
    set clock(v) { clock = v; }, hurry() { next = 0; },
  };
})();

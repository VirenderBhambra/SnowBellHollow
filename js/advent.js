'use strict';
// The advent calendar: fourteen little doors, and behind each one a different kind of game that starts at once.
// Doors are played on a copy of your village (Game.visit); the bells you win come home with you.
const Advent = (() => {
  const KEY = 'snowbell-calendar', PW = 116, PH = 124;     // the pictures are painted twice as fine as the screen
  let kept = { opened: [], best: {}, purse: 0 }, from = 0, pictures = null, going = null, gift = 0;
  try {
    const s = JSON.parse(localStorage.getItem(KEY)), whole = v => Number.isInteger(v) && v >= 0;
    if (s) kept = { opened: Array.isArray(s.opened) ? s.opened.filter(v => typeof v === 'string') : [], best: whole(s.best?.drop) ? { drop: s.best.drop } : {}, purse: whole(s.purse) ? Math.min(s.purse, 999) : 0 };
  } catch { /* storage blocked: every door is new again */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* not kept this time */ } };

  const show = (id, begin, focus) => () => Game.visit(id, () => { begin(); open(id, focus); });
  const ASKS = ['dread', 'dash', 'express'];                // these ask something first, so nothing zooms
  const DOORS = [
    { id: 'dread', name: 'Santa?!', says: 'Horror. He sees you when you are awake', go: () => open('dreadask') },
    { id: 'sled', name: 'Sled Run', says: 'A race down the mountain', go: show('sled', () => Sled.start()) },
    { id: 'drop', name: 'Gift Drop', says: 'Fly the sleigh and drop presents down chimneys', go: show('drop', () => Drop.start()) },
    { id: 'fight', name: 'Snowball', says: 'A snowball fight', go: () => Game.visit('fight') },
    { id: 'night', name: 'Snowmen', says: 'They move when you look away', go: () => Game.midnight() },
    { id: 'cocoa', name: 'Cocoa', says: 'Serve cocoa at the stall', go: show('cocoa', () => Cocoa.start()) },
    { id: 'prism', name: 'Crystals', says: 'Bounce light with mirrors', go: show('prism', () => Prism.start(Math.floor(Math.random() * 3), Math.floor(Math.random() * 3))) },
    { id: 'whistle', name: 'Whistle', says: 'Copy the tune of the train', go: () => Game.visit('whistle') },
    { id: 'mail', name: 'Mail Train', says: 'Pull levers to sort the wagons', go: show('mail', () => Mail.start(), 'near') },
    { id: 'trim', name: 'Big Tree', says: 'Decorate the Christmas tree', go: show('trim', () => Trim.start(false)) },
    { id: 'wardrobe', name: 'Dress Up', says: 'Try on hats and coats', go: show('wardrobe', () => Wardrobe.start()) },
    { id: 'dash', name: 'Tracks', says: 'Hop over the railway in 3D', go: () => open('dashask') },
    { id: 'express', name: 'Express', says: 'Find the snowmen on the night train, in 3D', go: () => open('expressask') },
    { id: 'any', name: '? ? ?', says: 'A surprise', go: () => { const all = DOORS.filter(d => !['any', ...ASKS].includes(d.id)), fresh = all.filter(d => !kept.opened.includes(d.id)), list = fresh.length ? fresh : all; enter(list[Math.floor(Math.random() * list.length)]); } },
  ];
  const today = new Date().getDate() % (DOORS.length - 1);   // one door shines each day and pays extra
  const GIFT = 10;

  const buttons = () => controls.filter(c => c.door !== undefined || c.id === 'back');

  /* ---------- where everything goes ---------- */
  function shape() {
    const cols = W > H ? 7 : 3, rows = Math.ceil(DOORS.length / cols), spare = DOORS.length % cols, gap = 6, top = 27, w = Math.min(58, Math.floor((W - 22 - gap * (cols - 1)) / cols)), h = Math.min(76, Math.floor((H - top - 30 - gap * (rows - 1)) / rows)), wide = cols * w + (cols - 1) * gap, high = rows * h + (rows - 1) * gap, x = (W - wide) >> 1, y = top + Math.max(0, (H - top - 26 - high) >> 1);
    return { cols, w, h, x, y, wide, high, at: i => [x + (i % cols) * (w + gap) + (spare && i >= DOORS.length - spare ? (cols - spare) * (w + gap) >> 1 : 0), y + Math.floor(i / cols) * (h + gap)] };
  }
  function doors() {
    if (going) return [{ id: 'wait', label: 'Opening the door', x: 0, y: 0, w: 1, h: 1, click() {} }];
    const s = shape();
    return [...DOORS.map((d, i) => { const [x, y] = s.at(i); return { id: d.id, label: `${d.name}. ${d.says}`, note: i === today && !done(d) ? `today's door, ${GIFT} extra bells` : '', nav: true, door: i, x, y, w: s.w, h: s.h, click: () => enter(d) }; }),
      { id: 'back', label: 'Back', board: true, x: (W >> 1) - 32, y: Math.min(H - 20, s.y + s.high + 8), w: 64, h: 14, click: () => { Sound.play('select'); open('title', 'calendar'); } }];
  }
  const done = d => kept.opened.includes(d.id);
  function enter(d) {
    if (going) return;
    Sound.play(d.id === 'dread' ? 'thump' : 'star');
    if (settings.calm || d.id === 'any' || ASKS.includes(d.id)) return d.go();
    going = { d, at: now, i: DOORS.indexOf(d) }; buildControls();
  }
  function arrive(won = 0) { from = now; going = null; gift = won;  Sound.play('jingle'); }
  function played(id) {                                    // came home from this door: true when it was today's
    const first = !kept.opened.includes(id), lucky = first && DOORS[today].id === id;
    if (first) { kept.opened.push(id); keep(); }
    return lucky ? GIFT : 0;
  }
  const best = (id, n) => { const record = n > (kept.best[id] || 0); if (record) { kept.best[id] = n; keep(); } return record; };
  const save = n => { kept.purse = Math.min(999, kept.purse + n); keep(); }, spend = () => { const n = kept.purse; kept.purse = 0; keep(); return n; };       // bells won before there is a village to put them in
  function key(e) {                                        // the doors are a grid, so up and down skip a row
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (e.key === 'Escape') { open('title', 'calendar'); return true; }
    if (!step || going) return false;
    const all = buttons(), at = all.findIndex(c => c.el === document.activeElement), to = at < 0 ? 0 : at === DOORS.length ? (step < 0 ? at - 1 : 0) : at + step * shape().cols; e.preventDefault(); Sound.play('move');
    (all[to < 0 ? DOORS.length : Math.min(to, DOORS.length)]).el.focus(); return true;
  }

  /* ---------- the pictures ---------- */
  const night = (p, h = 84, a = '#0d1640', b = '#3a5f98') => { const f = p.createLinearGradient(0, 0, 0, h); f.addColorStop(0, a); f.addColorStop(1, b); p.fillStyle = f; p.fillRect(0, 0, PW, PH); for (let i = 0; i < 26; i++) rect(p, noise(i, 1) * PW, noise(i, 2) * h * .8, 1, 1, i % 4 ? '#8fb0d6' : '#fff6d8'); };
  const snowy = (p, y, seed = 1) => { hill(p, PW, PH, y, 3, seed, SNOW.shade); hill(p, PW, PH, y + 4, 3, seed + 1, SNOW.mid); hill(p, PW, PH, y + 12, 2, seed + 4, SNOW.light); };
  const flecks = (p, n, seed) => { for (let i = 0; i < n; i++) rect(p, noise(i, seed) * PW, noise(i, seed + 1) * PH, 1 + i % 2, 1 + i % 2, '#eaf5ff'); };
  const twice = (p, x, y, paint, k = 2) => { p.save(); p.translate(x, y); p.scale(k, k); paint(p); p.restore(); };
  const under = (p, run) => { const was = g; g = p; try { run(); } finally { g = was; } };                                // some art always paints on g
  const PAINT = {
    dash(p) {                                              // your own boots on a sleeper, and a train that has seen you
      night(p, 62, '#0d1640', '#2f7a78'); snowy(p, 60, 7); for (const [x, h] of [[12, 34], [100, 40], [84, 26]]) pine(p, x, 72, h, PINE_NEAR, SNOW.hi); triangle(p, 50, 60, PH, 4, 112, '#3a3448');
      for (let i = 0; i < 8; i++) { const k = (i + 1) / 8, y = 60 + k * k * 64, w = 7 + k * 50; rect(p, 50 + k * 8 - w / 2, y, w, 2 + k * 5, i % 2 ? '#5b3a30' : '#6b4636'); rect(p, 50 + k * 8 - w / 2, y, w, 1, '#a8c0dc'); }
      for (const e of [-1, 1]) for (let i = 0; i < 64; i++) { const k = Math.sqrt(i / 64); rect(p, 50 + k * 8 + e * (2 + k * 18), 60 + i, 1 + k * 3, 1, '#c9d3e4'); }
      glow(p, 50, 50, 40, '#ffd98a', .8); rect(p, 35, 30, 30, 34, '#120c1c'); disc(p, 50, 40, 15, '#120c1c'); disc(p, 50, 40, 13, '#2f6350'); disc(p, 50, 40, 9, '#1d3f36'); rect(p, 47, 18, 6, 10, '#120c1c'); rect(p, 36, 56, 28, 6, '#b8323a'); disc(p, 50, 34, 5, '#ffd86b'); disc(p, 50, 34, 3, '#fffbe6'); for (let i = 0; i < 4; i++) disc(p, 52 + i * 5, 14 - i * 4, 5 + i * 2, '#c9d3e4', .5);
      for (const x of [40, 68]) { rect(p, x - 1, 103, 14, 19, '#120c1c'); rect(p, x, 104, 12, 17, '#7a4a34'); rect(p, x, 104, 12, 4, '#f7efe2'); rect(p, x, 118, 12, 3, '#3a2420'); } flecks(p, 26, 5);
    },
    express(p) {                                           // a coach, two passengers, and a third who is made of something else
      rect(p, 0, 0, PW, PH, '#6b2430'); for (let x = 0; x < PW; x += 12) rect(p, x, 0, 6, 84, '#7a2c38'); rect(p, 16, 14, 84, 48, '#d8a24a'); p.save(); p.beginPath(); p.rect(19, 17, 78, 42); p.clip(); night(p, 60); snowy(p, 48, 3); for (const [x, h] of [[30, 26], [74, 32]]) pine(p, x, 56, h, PINE_NEAR, SNOW.hi); p.restore(); rect(p, 57, 14, 2, 48, '#d8a24a'); glow(p, 58, 6, 50, '#ffb84a', .7); disc(p, 58, 5, 5, '#fff3c4');
      rect(p, 0, 84, PW, 40, '#4a2a22'); rect(p, 4, 62, 108, 34, '#a8323f'); rect(p, 4, 62, 108, 3, '#d8a24a'); figure(p, 24, 116, LOOKS.posy, { yaw: .3, size: 1.9 }); figure(p, 94, 116, LOOKS.quill, { yaw: -.3, size: 1.9 });
      glow(p, 58, 80, 34, '#8fd8ff', .5); disc(p, 58, 104, 17, '#1a1426'); disc(p, 58, 104, 16, '#5a6a8c'); disc(p, 58, 78, 13, '#1a1426'); disc(p, 58, 78, 12, '#f4f8ff'); disc(p, 54, 74, 6, '#ffffff', .7); rect(p, 46, 88, 24, 5, '#d2433f'); rect(p, 44, 66, 28, 3, '#1d1a28'); rect(p, 49, 52, 18, 15, '#1d1a28'); rect(p, 49, 61, 18, 3, '#d2433f'); rect(p, 53, 75, 2, 3, '#15121c'); rect(p, 62, 75, 2, 3, '#15121c'); for (let i = 0; i < 10; i++) rect(p, 58 + i, 79 + i * .2, 1, 3 - i * .25, '#f08a2c'); for (const e of [-1, 1]) for (let i = 0; i < 12; i++) rect(p, 58 + e * (15 + i), 100 - i * 1.1, 2, 2, '#5b3a30');
      p.strokeStyle = '#ffd86b'; p.lineWidth = 1; p.beginPath(); p.arc(58, 78, 20, 0, Math.PI * 2); p.stroke(); for (const [x, y, w, h] of [[34, 78, 8, 1], [74, 78, 8, 1], [58, 54, 1, 6], [58, 96, 1, 6]]) rect(p, x, y, w, h, '#ffd86b');
    },
    dread(p) {
      const cx = 58; rect(p, 0, 0, PW, PH, '#0b0710'); triangle(p, cx, 52, PH, -20, PW + 20, '#241019');
      for (let i = 0; i < 9; i++) rect(p, 0, 56 + i * i * .85 + i * 2, PW, 1, 'rgba(0,0,0,.35)');
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = cx + s * (56 - i * 11), t = 14 + i * 9, h = 72 - i * 13; rect(p, x - (s > 0 ? 0 : 5 - i), t, 5 - i, h, i % 2 ? '#1c0f1c' : '#26131f'); }
      glow(p, cx, 58, 44, '#ff5a2a', .55); rect(p, cx - 17, 18, 34, 68, '#130a12'); rect(p, cx - 15, 20, 30, 66, '#e2782f'); rect(p, cx - 13, 22, 26, 64, '#ffb350'); glow(p, cx, 50, 28, '#ffd98a', .7);
      const K = '#08040a'; disc(p, cx, 47, 11, K); rect(p, cx - 12, 52, 24, 40, K); for (const s of [-1, 1]) { rect(p, cx + s * 12 - 3, 55, 6, 40, K); for (let f = 0; f < 4; f++) rect(p, cx + s * 12 - 4 + f * 2.4, 94, 1, 9 + f % 2 * 3, K); }
      for (let i = 0; i < 20; i++) rect(p, cx - 9 + i * .75, 36 - i * .85, 18 - i * .8, 1, K); rect(p, cx + 6, 19, 5, 5, '#57424a'); rect(p, cx - 12, 36, 24, 4, '#57424a');
      for (const s of [-1, 1]) { glow(p, cx + s * 5, 46, 9, '#ff2a1c', .9); rect(p, cx + s * 5 - 1, 45, 3, 3, '#ffe0b0'); }
      for (let i = 0; i < 9; i++) rect(p, cx - 8 + i * 2, 53 + (i > 1 && i < 7 ? 1 : 0), 1, 3, '#e9dcc4'); glow(p, cx, 122, 40, '#ff5a2a', .3, .3);
    },
    sled(p) {
      night(p, 70, '#1c1440', '#c06a80'); moon(p, 92, 18); mountain(p, 20, 34, 86, 1); mountain(p, 74, 26, 86, 1.1); snowy(p, 70, 3);
      triangle(p, 62, 62, PH, -34, 134, '#dcebf8'); triangle(p, 62, 62, PH, 14, 100, '#ffffff'); for (const [x, h] of [[8, 46], [106, 52], [24, 26], [92, 24]]) pine(p, x, 84 + h * .3, h, PINE_NEAR, SNOW.mid);
      twice(p, 57, 112, q => { sledArt(q, 0, 0); }, 3); figure(p, 57, 108, LOOKS.player, { yaw: -Math.PI / 2, pose: 'cheer', size: 1.7 }); twice(p, 66, 92, q => catHead(q, 0, 0), 1.6);
      for (let i = 0; i < 16; i++) { const a = noise(i, 4) * 6.28; rect(p, 57 + Math.cos(a) * (30 + noise(i, 5) * 30), 100 + Math.sin(a) * 16, 5, 1, '#ffffff'); } flecks(p, 26, 5);
    },
    drop(p) {
      night(p, 100, '#0a1236', '#40659c'); moon(p, 88, 20); snowy(p, 104, 2); const s = sketch(130, 110), q = s.getContext('2d'), v = HOMES.granny.draw(q, 20, 100); under(q, () => homeLit({ ...v, x: 20, w: 84, base: 100 }, 1, 2)); p.drawImage(s, -6, 22);
      const [cx, cy] = [v.smoke[0] - 6, v.smoke[1] + 22]; twice(p, cx, cy - 6, r => parachuteGift(r, 0, 0, '#d2433f'), 1.7); glow(p, cx, cy - 10, 18, '#ffd86b', .7); santaSleigh(p, 22, 27, 1.1); flecks(p, 24, 7);
    },
    fight(p) {
      night(p, 80); snowy(p, 74, 5); for (const x of [14, 100]) pine(p, x, 84, 40, PINE_NEAR, SNOW.mid); figure(p, 40, 96, LOOKS.kidA, { yaw: Math.PI / 2, pose: 'throw', size: 1.7 }); figure(p, 82, 96, LOOKS.kidB, { yaw: Math.PI / 2, pose: 'cheer', size: 1.7 });
      for (let r = 0; r < 3; r++) for (let i = -1; i < 7; i++) { const x = i * 19 + r % 2 * 9, y = 84 + r * 11; rect(p, x, y, 18, 10, '#7fa2cf'); rect(p, x, y, 17, 8, SNOW.mid); rect(p, x + 1, y, 15, 3, SNOW.hi); }
      for (const [x, y, r] of [[58, 58, 17]]) { glow(p, x, y, 26, '#ffffff', .5); disc(p, x, y, r + 1, '#33508a'); disc(p, x, y, r, SNOW.shade); disc(p, x + 1, y - 1, r - 2, SNOW.mid); disc(p, x + 3, y - 3, r - 6, SNOW.light); disc(p, x + 5, y - 6, 6, SNOW.hi); } for (let i = 0; i < 9; i++) rect(p, 26 + i * 2, 44 - i % 3 * 7 + i, 7, 1, '#ffffff'); flecks(p, 20, 9);
    },
    night(p) {
      rect(p, 0, 0, PW, PH, '#080c26'); for (let x = 0; x < PW; x += 9) pine(p, x, 66, 30 + noise(x, 2) * 24, PINE_FAR); hill(p, PW, PH, 64, 3, 3, '#1b2a58'); glow(p, 58, 104, 70, '#ffb45a', .5, .7);
      for (const [x, y, k, m] of [[24, 74, 1, 1], [94, 78, 1.1, 1], [58, 116, 2.1, 2]]) twice(p, x, y, q => Night.paint(q, 0, 0, { mood: m }), k); for (const [x, y] of [[44, 46], [76, 50]]) for (const d of [0, 4]) rect(p, x + d, y, 2, 2, '#9fe8ff'); flecks(p, 24, 11);
    },
    cocoa(p) {
      rect(p, 0, 0, PW, PH, '#4a2436'); for (let y = 0; y < PH; y += 12) rect(p, 0, y, PW, 1, '#3a1b2c'); glow(p, 58, 46, 76, '#ff9a3c', .6); rect(p, 0, 96, PW, 28, WOOD.mid); rect(p, 0, 96, PW, 2, WOOD.hi); for (let i = 0; i < 9; i++) rect(p, noise(i, 2) * 90, 101 + i * 2.4, 22, 1, WOOD.dark);
      disc(p, 56, 106, 34, 'rgba(20,8,20,.4)', .2); disc(p, 88, 78, 14, WOOD.line); disc(p, 88, 78, 13, '#c9303a'); disc(p, 88, 78, 7, '#5a2a34'); rect(p, 27, 54, 58, 50, WOOD.line); rect(p, 28, 55, 56, 48, '#d2433f'); rect(p, 66, 55, 12, 48, '#e8635a'); rect(p, 28, 55, 7, 48, '#972f3f'); disc(p, 56, 103, 28, '#a8323f', .14);
      for (let i = 0; i < 7; i++) { rect(p, 31 + i * 8, 76 + i % 2 * 3, 4, 4, '#fff3dc'); rect(p, 32 + i * 8, 77 + i % 2 * 3, 2, 2, '#ffd86b'); } disc(p, 56, 55, 28, WOOD.line, .3); disc(p, 56, 55, 26, '#5b3020', .28);
      for (const [x, y, r] of [[42, 48, 11], [68, 49, 11], [55, 42, 14], [56, 32, 9], [57, 25, 5]]) { disc(p, x, y, r + 1, '#c9b8c0'); disc(p, x, y, r, '#fff3dc'); disc(p, x + 2, y - 2, r * .6, '#ffffff'); } rect(p, 76, 16, 5, 36, '#ffffff'); for (let y = 16; y < 52; y += 8) rect(p, 76, y, 5, 4, '#e8483f'); disc(p, 57, 19, 4, '#e8483f');
    },
    prism(p) {
      rect(p, 0, 0, PW, PH, '#0f0c28'); for (let x = 0; x < PW; x += 13) triangle(p, x + 6, 0, 12 + noise(x, 3) * 24, x + 6, x + 6, '#1c1836'); for (let i = 0; i < 9; i++) { const x = i * 14 + 3, h = 10 + noise(i, 5) * 22; rect(p, x - 5, 0, 11, h * .5, '#1f1a40'); rect(p, x - 2, 0, 5, h, '#1f1a40'); } disc(p, 58, 112, 64, '#2a2450', .3);
      const beam = (x0, y0, x1, y1, c) => { for (const [w, a] of [[9, .2], [5, .4], [2, 1]]) { p.globalAlpha = a; limb(p, x0, y0, x1, y1, w, a === 1 ? '#ffffff' : c); } p.globalAlpha = 1; };
      beam(0, 36, 92, 42, GEM_HUES[2].mid); beam(92, 42, 58, 82, GEM_HUES[2].mid); p.save(); p.translate(92, 42); p.rotate(.9); rect(p, -16, -3, 32, 7, WOOD.line); rect(p, -15, -2, 30, 4, '#cfe6ff'); rect(p, -15, -2, 30, 1, '#ffffff'); p.restore();
      twice(p, 58, 112, q => greatCrystal(q, 0, 0, GEM_HUES[2], 1, 0), 1.55); twice(p, 18, 112, q => greatCrystal(q, 0, 0, GEM_HUES[0], 1, 0), .8); twice(p, 100, 114, q => greatCrystal(q, 0, 0, GEM_HUES[1], 1, 0), .8);
    },
    whistle(p) {
      night(p, 90, '#0f1c3e', '#33708a'); snowy(p, 92, 6); figure(p, 34, 112, LOOKS.player, { yaw: .5, pose: 'cheer', size: 2.1 }); twice(p, 82, 104, q => drawDot(q, 0, 0, Math.PI * .75), 1.35);
      [['#67b7ff', 58, 52], ['#ffd86b', 76, 34], ['#ff8a8a', 94, 16], ['#ffd86b', 44, 24]].forEach(([c, x, y]) => { glow(p, x + 4, y + 7, 14, c, .7); twice(p, x, y, q => note(q, 0, 0, c), 3); }); flecks(p, 20, 13);
    },
    mail(p) {
      night(p, 80, '#120f34', '#5a4a86'); for (let x = 0; x < PW; x += 8) pine(p, x, 74, 18 + noise(x, 4) * 14, PINE_FAR); snowy(p, 72, 8); for (const [x0, x1] of [[58, -10], [58, 126]]) { for (let i = 0; i < 9; i++) { const t = i / 8, y = 124 - t * 46, x = x0 + (x1 - x0) * t * t; rect(p, x - 9 + t * 4, y, 18 - t * 8, 2, WOOD.dark); } for (const s of [-1, 1]) for (let t = 0; t < 1; t += .02) rect(p, x0 + (x1 - x0) * t * t + s * (7 - t * 4), 124 - t * 46, 2, 1, '#c3d9ec'); }
      for (const [x, i] of [[20, 0], [96, 2]]) { rect(p, x - 1, 40, 3, 40, WOOD.dark); twice(p, x, 32, q => postSign(q, 0, 0, i), 2); }
      rect(p, 34, 78, 48, 32, WOOD.line); rect(p, 35, 79, 46, 25, '#2f5f96'); rect(p, 35, 79, 46, 3, '#5d8fc4'); rect(p, 33, 74, 50, 6, SNOW.hi); twice(p, 58, 92, q => postSign(q, 0, 0, 1), 1.6); for (const x of [44, 72]) { disc(p, x, 109, 6, WOOD.line); disc(p, x, 109, 3, '#c3d9ec'); } for (const [x, y, a] of [[44, 58, -.3], [66, 50, .4], [58, 66, .1]]) { p.save(); p.translate(x, y); p.rotate(a); rect(p, -8, -5, 16, 11, WOOD.line); rect(p, -7, -4, 14, 9, '#fff3dc'); limb(p, -6, -3, 0, 1, 1, '#c9a98f'); limb(p, 6, -3, 0, 1, 1, '#c9a98f'); disc(p, 0, 1, 2, '#e8483f'); p.restore(); }
    },
    trim(p) {
      night(p, 96, '#14102e', '#54427e'); snowy(p, 98, 4); glow(p, 58, 70, 64, '#ffb84a', .5); const lights = bigTree(p, 58, 112, 104, 42, 7); treeLit(p, 58, 112, lights, 1, 1, 104);
      for (let i = 0; i < 13; i++) { const y = 34 + i * 5.4, half = 6 + (i % 4) * 5 + i * 1.3, x = 58 + Math.sin(i * 2.4) * half; disc(p, x, y, 3, WOOD.line); disc(p, x, y, 2.4, BULBS[i % 4]); rect(p, x, y - 1, 1, 1, '#ffffff'); }
      glow(p, 58, 10, 24, '#ffe27d', .9); sprite(p, ['.....y.....', '....yhy....', '....yhy....', 'yyyyhhhyyyy', '.yhhhhhhhy.', '..yhhhhhy..', '..yhhyhhy..', '.yhyy.yyhy.', '.yy.....yy.'], { y: '#ffc75c', h: '#fff6cf' }, 53, 5); twice(p, 52, 114, q => presents(q, 0, 0), 1.6);
    },
    wardrobe(p) {
      rect(p, 0, 0, PW, PH, '#3b2246'); for (let x = 0; x < PW; x += 14) rect(p, x, 0, 7, 100, '#442a52'); glow(p, 58, 48, 70, '#ffb86b', .45); rect(p, 0, 100, PW, 24, '#6b4632'); rect(p, 0, 100, PW, 2, '#a9764c'); rect(p, 6, 22, 104, 3, '#e0ad72'); disc(p, 58, 112, 40, '#a8323f', .22); disc(p, 58, 111, 34, '#d2433f', .2);
      for (const [x, c, d] of [[18, '#3f86a8', '#2b6480'], [34, '#4fa36b', '#38784f'], [84, '#d8708f', '#a34f6c'], [99, '#f0b03c', '#b8782c']]) { rect(p, x - 1, 21, 2, 6, '#dcebf5'); rect(p, x - 8, 28, 16, 32, WOOD.line); rect(p, x - 7, 29, 14, 30, c); rect(p, x - 7, 29, 4, 30, d); rect(p, x - 11, 30, 4, 20, d); rect(p, x + 7, 30, 4, 20, c); rect(p, x - 7, 56, 14, 3, '#f7efe2'); rect(p, x, 34, 1, 20, d); }
      figure(p, 58, 114, { ...LOOKS.player, coat: '#93343f', light: '#d2433f', hat: 'top', scarf: '#8ff0e0', skin: '#e0a57c' }, { yaw: 1.3, pose: 'cheer', size: 2.5 }); for (const [x, y] of [[32, 70], [86, 66], [40, 12], [78, 94]]) { rect(p, x - 3, y, 7, 1, '#fff6cf'); rect(p, x, y - 3, 1, 7, '#fff6cf'); }
    },
    any(p) {
      rect(p, 0, 0, PW, PH, '#2a1c5a'); for (let i = 0; i < 24; i += 2) { const a = i / 24 * 6.283, b = a + 6.283 / 24; p.fillStyle = '#3c2a7c'; p.beginPath(); p.moveTo(58, 62); p.lineTo(58 + Math.cos(a) * 120, 62 + Math.sin(a) * 120); p.lineTo(58 + Math.cos(b) * 120, 62 + Math.sin(b) * 120); p.fill(); }
      glow(p, 58, 62, 56, '#b98aff', .8); rect(p, 27, 58, 62, 48, WOOD.line); rect(p, 28, 59, 60, 46, '#d2433f'); rect(p, 68, 59, 20, 46, '#e8635a'); rect(p, 53, 59, 11, 46, '#ffd86b'); rect(p, 23, 48, 70, 13, WOOD.line); rect(p, 24, 49, 68, 11, '#e8483f'); rect(p, 53, 49, 11, 11, '#ffe27d'); for (const s of [-1, 1]) { disc(p, 58 + s * 11, 41, 10, WOOD.line, .7); disc(p, 58 + s * 11, 41, 9, '#ffd86b', .7); disc(p, 58 + s * 11, 41, 4, '#b8742c', .7); }
      twice(p, 48, 64, q => text(q, '?', 0, 0, '#5b3128'), 5); twice(p, 47, 63, q => text(q, '?', 0, 0, '#fff6cf'), 5); for (let i = 0; i < 16; i++) rect(p, noise(i, 21) * PW, noise(i, 22) * 40, 3, 3, BULBS[i % 4]);
    },
  };
  function build() {
    pictures = DOORS.map(d => { const c = sketch(PW, PH), p = c.getContext('2d'); p.imageSmoothingEnabled = false; PAINT[d.id](p); const f = p.createLinearGradient(0, 0, 0, 26); f.addColorStop(0, 'rgba(10,6,24,.6)'); f.addColorStop(1, 'rgba(10,6,24,0)'); p.fillStyle = f; p.fillRect(0, 0, PW, 26); p.fillStyle = 'rgba(10,6,24,.35)'; p.fillRect(0, 0, 5, PH); return c; });
  }

  /* ---------- drawing ---------- */
  const PAPER = ['#a8323f', '#2f6350', '#2f5f96', '#b8742c', '#6f3a58', '#38808c'];
  function drawDoor(c, time) {
    const i = c.door, d = DOORS[i], { x, y, w, h } = c, inner = h - 12, hot = isHot(c), lucky = i === today && !done(d), swing = settings.calm ? 1 : Math.max(0, Math.min(1, (now - from - .15 - i * .06) * 3)), o = 1 - (1 - swing) ** 3, pop = hot && !settings.calm ? 1.08 : 1;
    if (lucky || hot) glow(g, x + w / 2, y + inner / 2, w * .85, hot ? '#ffe9a3' : '#ffc75c', hot ? .75 : .45 + (settings.calm ? 0 : Math.sin(time * 3) * .15));
    rect(g, x - 2, y - 2, w + 4, inner + 4, WOOD.line); rect(g, x - 1, y - 1, w + 2, inner + 2, hot ? '#ffe27d' : WOOD.hi);
    g.save(); g.beginPath(); g.rect(x, y, w, inner); g.clip(); g.imageSmoothingEnabled = Q % 2 === 1;
    const sw = w * 2, sh = inner * 2, k = Math.min(1, PW / sw, PH / sh) / pop; g.drawImage(pictures[i], (PW - sw * k) / 2, (PH - sh * k) * .6, sw * k, sh * k, x, y, w, inner); g.imageSmoothingEnabled = false;
    if (d.id === 'dread' && !settings.calm && time % 3.1 < .12) rect(g, x, y, w, inner, '#08040a');
    const leaf = Math.round((1 - o) * w); if (leaf > 0) { const paper = PAPER[i % 6]; rect(g, x, y, leaf, inner, paper); rect(g, x, y, leaf, 1, 'rgba(255,255,255,.3)'); rect(g, x + leaf - 2, y, 2, inner, 'rgba(0,0,0,.3)'); if (leaf > 20) { const n = String(i + 1), size = 2; g.save(); g.translate(x + leaf / 2 - textWidth(n), y + inner / 2 - 7); g.scale(size, size); text(g, n, 0, 0, '#ffe27d'); g.restore(); } }
    g.restore();
    if (o > .9) { rect(g, x - 4, y - 1, 3, inner + 2, WOOD.line); rect(g, x - 3, y, 2, inner, PAPER[i % 6]); }       // the door itself, folded back
    for (let k2 = 0; k2 < w + 4; k2++) { const n = noise((k2 + x) >> 2, y); if (n > .25) rect(g, x - 2 + k2, y - 4, 1, n > .7 ? 4 : 3, SNOW.hi); }
    textCentered(g, d.name, x + w / 2 + 1, y + inner + 5, '#170f28'); textCentered(g, d.name, x + w / 2, y + inner + 4, hot ? '#ffe27d' : '#fff3dc');
    if (lucky) sprite(g, ['...y...', '..yhy..', 'yyhhhyy', '.yhhhy.', '.yhyhy.', '.y...y.'], { y: '#e08a2c', h: '#ffe27d' }, x + w - 5, y - 6);
    else if (done(d)) { disc(g, x + w - 4, y + 4, 4, WOOD.line); disc(g, x + w - 4, y + 4, 3, '#4f9a62'); limb(g, x + w - 6, y + 4, x + w - 5, y + 5, 1, '#ffffff'); limb(g, x + w - 5, y + 5, x + w - 2, y + 2, 1, '#ffffff'); }
  }
  function draw(time) {
    if (!pictures) build();
    const s = shape(); g.fillStyle = 'rgba(8,10,34,.66)'; g.fillRect(0, 0, W, H);
    const title = gift ? `You brought home ${gift} bells!` : 'Pick a door. Play right now!', big = W > 330 ? 2 : 1, tw = textWidth(title) * big, ty = Math.max(5, s.y - 13 - big * 7);
    g.save(); g.translate(Math.round((W - tw) / 2), ty); g.scale(big, big); text(g, title, 1, 1, '#3a1a2c'); text(g, title, 0, 0, '#ffe27d'); g.restore();
    controls.forEach(c => { if (c.door !== undefined) drawDoor(c, time); });
    controls.filter(c => c.board).forEach(drawBoard);
    if (going) {                                           // fly into the picture
      const t = Math.min(1, (now - going.at) / .42), e = t * t * (3 - 2 * t), [x, y] = s.at(going.i), ih = s.h - 12, k = Math.max(W / PW, H / PH) * 1.05, tw2 = PW * k, th = PH * k;
      for (let i = 0; i < DOORS.length; i++) { const [dx, dy] = s.at(i); if (i !== going.i) drawDoor({ door: i, x: dx, y: dy, w: s.w, h: s.h, el: document.body }, time); }
      g.imageSmoothingEnabled = false; g.drawImage(pictures[going.i], x + ((W - tw2) / 2 - x) * e, y + ((H - th) / 2 - y) * e, s.w + (tw2 - s.w) * e, ih + (th - ih) * e);
      if (t > .6) { g.fillStyle = `rgba(255,246,220,${(t - .6) * 2.5})`; g.fillRect(0, 0, W, H); }
      if (t >= 1) { const { d } = going; going = null; d.go(); }
    }
  }
  return { arrive, controls: doors, draw, key, played, best, save, spend, DOORS };
})();

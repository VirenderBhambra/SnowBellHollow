'use strict';
// The clothes stall. Try anything on in front of the mirror, buy it with bells, and it is yours to change into for good.
// A piece is [id, name, price, how it is made]. The first of each kind is what you start with and costs nothing.
const Wardrobe = (() => {
  const RED_INK = '#a8323f', BROWN = '#4a2a2c';
  const KINDS = [['hat', 'Hats'], ['coat', 'Coats'], ['scarf', 'Scarves'], ['legs', 'Trousers'], ['boots', 'Boots'], ['extra', 'Extras']];
  const STOCK = {
    hat: [
      ['moss', 'Mossy pom-pom', 0, { shape: 'pom', c: '#3f9a6a', t: LINEN }], ['berry', 'Berry beanie', 8, { shape: 'beanie', c: '#d2433f', t: '#f0a0a0', pat: 'stripes', p: '#93343f' }], ['navy', 'Night pom-pom', 10, { shape: 'pom', c: '#26457a', t: LINEN, pat: 'knit', p: '#ffffff' }],
      ['rose', 'Rosy pom-pom', 10, { shape: 'pom', c: '#d8708f', t: '#ffe3ea', pom: '#ff9ab8' }], ['candy', 'Candy cane knit', 14, { shape: 'pom', c: '#fffaf0', t: '#d2433f', pat: 'swirl', p: '#e8483f', pom: '#e8483f' }], ['muffs', 'Fluffy earmuffs', 14, { shape: 'muffs', c: '#ff9ab8', t: '#ffe3ea' }],
      ['beret', 'Painter beret', 18, { shape: 'beret', c: '#a8323f' }], ['flaps', 'Pilot flaps', 20, { shape: 'flaps', c: '#8a5638', t: '#f7e6c8' }], ['bucket', 'Snowman bucket', 20, { shape: 'bucket', c: IRON, t: '#5c678a' }], ['bear', 'Bear ears', 24, { shape: 'bear', c: '#8a5638', t: '#e0ad72' }],
      ['santa', 'Santa hat', 30, { shape: 'santa', c: '#d2333f', t: '#ffffff' }], ['elf', 'Elf hat', 30, { shape: 'elf', c: '#3a9a52', t: '#e8483f' }], ['peak', 'Railway cap', 32, { shape: 'peak', c: '#26345e', t: '#ffd86b' }], ['cowboy', 'Prairie hat', 34, { shape: 'cowboy', c: '#a86c40', t: '#d2433f' }], ['chef', 'Baker hat', 34, { shape: 'chef', c: '#ffffff' }],
      ['wreath', 'Holly wreath', 40, { shape: 'wreath', c: '#2f8a5a', t: '#ff4b3e' }], ['antlers', 'Reindeer antlers', 45, { shape: 'antlers', c: ['#4f3a30', '#7c5c42', '#b08a5c', '#dcbb86'], t: '#d2433f' }], ['top', 'Top hat', 50, { shape: 'top', c: '#2b3558', t: '#d2433f' }],
      ['gift', 'Wrapped up', 55, { shape: 'gift', c: '#4fa36b', t: '#ffd86b' }], ['fir', 'Tiny Christmas tree', 70, { shape: 'fir', c: '#2f8a5a' }], ['wizard', 'Stargazer hat', 75, { shape: 'wizard', c: '#4a3f8c', t: '#ffd86b', pat: 'stars' }], ['candles', 'Candle crown', 80, { shape: 'candles', c: '#2f8a5a', t: '#fffaf0' }], ['crown', 'Golden crown', 150, { shape: 'crown', c: GOLD, t: '#e8483f' }],
    ],
    coat: [
      ['ember', 'Ember coat', 0, { c: '#c2553d', t: LINEN }], ['frost', 'Frost coat', 10, { c: '#3f86a8', t: LINEN }], ['plum', 'Plum coat', 10, { c: '#7a4a8c', t: LINEN }], ['forest', 'Forest coat', 10, { c: '#3a7a52', t: '#e0ad72' }], ['butter', 'Rain coat', 14, { c: '#f0b93c', t: '#d0912f', b: '#fffaf0' }],
      ['jumper', 'Striped jumper', 16, { c: '#f7efe2', style: 'plain', pat: 'wide', p: '#d2433f' }], ['fair', 'Snowflake jumper', 22, { c: '#2f5f96', style: 'plain', t: '#ffffff', pat: 'knit', p: '#ffffff', q: '#d2433f' }], ['puffer', 'Puffer jacket', 24, { c: '#ff8a5c', style: 'puffer', pat: 'puff', p: '#b8502f' }],
      ['tartan', 'Tartan coat', 28, { c: '#a8323f', t: '#2b3558', pat: 'tartan', p: '#2b3558', q: '#ffd86b' }], ['dress', 'Winter dress', 30, { c: '#c9486c', t: '#ffffff', style: 'dress', pat: 'dots', p: '#ffd3df' }], ['duffle', 'Long duffle', 32, { c: '#b08a5c', t: '#8a5638', b: '#fffaf0', style: 'long' }],
      ['ugly', 'Awfully festive jumper', 36, { c: '#3a9a52', style: 'plain', t: '#e8483f', sleeve: '#d2433f', pat: 'dots', p: '#ffd86b' }], ['elf', 'Elf tunic', 40, { c: '#3a9a52', t: '#e8483f', style: 'dress', sleeve: '#e8483f' }], ['gingerbread', 'Gingerbread suit', 45, { c: '#b8713a', style: 'coal', sleeve: '#b8713a', pat: 'icing', p: '#fffaf0' }],
      ['snowman', 'Snowman suit', 45, { c: WHITE, style: 'coal' }], ['santa', 'Santa coat', 60, { c: '#d2333f', t: '#ffffff', style: 'santa' }], ['tux', 'Midnight tuxedo', 70, { c: '#2b2f4a', style: 'tux' }], ['robe', 'Starry robe', 90, { c: '#3a3478', t: '#ffd86b', style: 'long', pat: 'stars' }], ['gold', 'Coat of gold', 150, { c: GOLD, t: '#ffffff' }],
    ],
    scarf: [
      ['sun', 'Sunny scarf', 0, { c: '#ffd86b' }], ['snow', 'Snowy scarf', 6, { c: '#fffaf0' }], ['mint', 'Mint scarf', 6, { c: '#8ff0e0' }], ['berry', 'Berry scarf', 6, { c: '#d2433f' }], ['moss', 'Mossy scarf', 6, { c: '#4fa36b', t: '#ffffff' }], ['sky', 'Sky fringe', 8, { c: '#67b3cf', t: '#ffffff' }],
      ['candy', 'Candy cane', 12, { c: '#fffaf0', pat: 'swirl', p: '#e8483f' }], ['bee', 'Bumblebee', 12, { c: '#ffc83c', pat: 'stripes', p: '#3a2a3c' }], ['house', 'Winter stripes', 14, { c: '#93343f', t: '#ffc83c', pat: 'wide', p: '#ffc83c' }], ['tartan', 'Tartan scarf', 16, { c: '#a8323f', pat: 'tartan', p: '#2b3558', q: '#ffd86b' }],
      ['cowl', 'Cosy cowl', 18, { c: '#e9dcc4', style: 'cowl' }], ['plumcowl', 'Plum cowl', 18, { c: '#8b4c8c', style: 'cowl', pat: 'dots', p: '#ffd3df' }], ['bow', 'Red bow tie', 20, { c: '#d2433f', t: '#8f2436', style: 'bow' }], ['dotbow', 'Dotty bow tie', 24, { c: '#3f86a8', t: '#26457a', style: 'bow', pat: 'dots', p: '#ffffff' }],
      ['bell', 'Jingle collar', 30, { c: '#d2433f', style: 'bell' }], ['night', 'Night sky scarf', 40, { c: '#3a3478', t: '#ffd86b', pat: 'stars' }], ['gold', 'Golden scarf', 80, { c: GOLD }],
    ],
    legs: [
      ['night', 'Evening blue', 0, { c: '#3b3a5e' }], ['navy', 'Navy', 5, { c: '#26457a' }], ['bark', 'Bark brown', 5, { c: '#6b4632' }], ['moss', 'Moss green', 5, { c: '#3a7a52' }], ['plum', 'Plum', 5, { c: '#5c3a78' }], ['snow', 'Snow white', 8, { c: '#e6edfa' }], ['denim', 'Baggy denim', 10, { c: '#4f78b0', style: 'baggy' }],
      ['candy', 'Candy stripes', 14, { c: '#fffaf0', pat: 'stripes', p: '#e8483f' }], ['elf', 'Elf tights', 14, { c: '#fffaf0', pat: 'stripes', p: '#3a9a52' }], ['dots', 'Dotty pyjamas', 16, { c: '#67b3cf', style: 'baggy', pat: 'dots', p: '#ffffff' }], ['pin', 'Pinstripes', 18, { c: '#2b2f4a', pat: 'upright', p: '#5c678a' }],
      ['tartan', 'Tartan trews', 20, { c: '#a8323f', pat: 'tartan', p: '#2b3558', q: '#ffd86b' }], ['patch', 'Patchwork', 20, { c: '#8a5638', style: 'baggy', pat: 'patch', p: '#e0ad72' }], ['knit', 'Snowflake leggings', 24, { c: '#2f5f96', pat: 'knit', p: '#ffffff', q: '#ffffff' }], ['ginger', 'Gingerbread legs', 26, { c: '#b8713a', pat: 'icing', p: '#fffaf0' }],
      ['santa', 'Santa trousers', 30, { c: '#d2333f', style: 'baggy' }], ['stars', 'Starry trousers', 40, { c: '#3a3478', pat: 'stars' }], ['gold', 'Golden trousers', 80, { c: GOLD }],
    ],
    boots: [
      ['trail', 'Trail boots', 0, { c: '#5a3a40' }], ['tan', 'Tan boots', 6, { c: '#a86c40' }], ['coal', 'Coal boots', 6, { c: '#2b2740' }], ['berry', 'Berry boots', 8, { c: '#b8323f' }], ['mint', 'Mint boots', 8, { c: '#5fc0a8' }], ['fur', 'Furry tops', 12, { c: '#7a4a34', t: '#f7e6c8' }], ['wool', 'Woolly slippers', 12, { c: '#c9b8c0', style: 'low', t: '#ffffff' }],
      ['wellies', 'Yellow wellies', 14, { c: '#f0b93c', style: 'tall' }], ['frog', 'Pond wellies', 14, { c: '#4fa36b', style: 'tall', t: '#8ff08a' }], ['candy', 'Candy boots', 18, { c: '#fffaf0', style: 'tall', pat: 'stripes', p: '#e8483f' }], ['dots', 'Dotty wellies', 18, { c: '#3f86a8', style: 'tall', pat: 'dots', p: '#ffffff' }],
      ['bunny', 'Bunny slippers', 26, { c: '#fff3f6', style: 'bunny' }], ['santa', 'Santa boots', 28, { c: '#26202f', style: 'tall', t: '#ffffff' }], ['elf', 'Curly elf boots', 32, { c: '#3a9a52', t: '#e8483f', style: 'curl' }], ['skates', 'Ice skates', 36, { c: '#f7f4ff', t: '#ff9ab8', style: 'skate' }], ['snow', 'Snowshoes', 36, { c: '#6b4632', t: '#f7e6c8', style: 'snow' }], ['gold', 'Golden boots', 80, { c: GOLD, style: 'tall' }],
    ],
    extra: [
      ['none', 'Nothing extra', 0, null], ['glasses', 'Round glasses', 12, { shape: 'glasses', c: '#3a2a3c' }], ['goldglasses', 'Gold glasses', 20, { shape: 'glasses', c: GOLD }], ['shades', 'Snow shades', 24, { shape: 'shades', c: ['#1c1a30', '#2b2f4a', '#3f4c78', '#b8e2ff'] }], ['nose', 'Shiny red nose', 25, { shape: 'nose', c: ['#c9303a', '#ff4b3e', '#ff7a5e', '#ffd0b0'] }],
      ['pack', 'Trail backpack', 25, { shape: 'pack', c: '#3a7a52', t: '#e0ad72' }], ['redpack', 'Berry backpack', 25, { shape: 'pack', c: '#c9486c', t: '#ffe3ea' }], ['sash', 'Mayor sash', 28, { shape: 'sash', c: '#3f86a8' }], ['tail', 'Fox tail', 30, { shape: 'tail', c: '#e0703a', t: '#fff3e2' }], ['balloon', 'Red balloon', 35, { shape: 'balloon', c: '#e8483f' }], ['cape', 'Hero cape', 40, { shape: 'cape', c: '#c9303a' }],
      ['bulbs', 'Wrapped in lights', 45, { shape: 'bulbs' }], ['teddy', 'Teddy on your back', 45, { shape: 'teddy', c: '#a86c40' }], ['sack', 'Sack of presents', 50, { shape: 'sack', c: '#a8323f', t: '#ffd86b' }], ['fairy', 'Fairy wings', 70, { shape: 'fairy', c: '#8ff0e0', t: '#c0b0ff' }], ['starcape', 'Night sky cape', 80, { shape: 'cape', c: '#3a3478', pat: 'stars' }], ['wings', 'Snow angel wings', 120, { shape: 'wings', c: WHITE }],
    ],
  };
  const START = Object.fromEntries(KINDS.map(([k]) => [k, STOCK[k][0][0]])), SKIN = LOOKS.player.skin;
  const find = (kind, id) => STOCK[kind].find(p => p[0] === id), free = (kind, id) => STOCK[kind][0][0] === id, owns = (kind, id) => free(kind, id) || Game.state.closet.includes(`${kind}:${id}`);
  const lookOf = wear => ({ skin: SKIN, ...Object.fromEntries(KINDS.map(([k]) => [k, find(k, wear[k])[3]])) });

  /* ---------- saved games ---------- */
  const OLD = { frost: { coat: 'frost', scarf: 'snow', hat: 'navy', legs: 'navy' }, plum: { coat: 'plum', scarf: 'mint', hat: 'rose', legs: 'plum' }, santa: { coat: 'santa', scarf: 'snow', hat: 'santa', legs: 'santa', boots: 'santa' } };       // the three coats sold before there was a clothes stall
  function check(s) {
    const closet = new Set(Array.isArray(s.closet) ? s.closet.filter(v => { const [k, id] = String(v).split(':'); return Object.hasOwn(STOCK, k) && find(k, id) && !free(k, id); }) : []), wear = { ...START };
    if (Array.isArray(s.owned)) for (const o of s.owned) if (Object.hasOwn(OLD, o)) for (const [k, id] of Object.entries(OLD[o])) closet.add(`${k}:${id}`);
    const put = s.wear && typeof s.wear === 'object' ? s.wear : Object.hasOwn(OLD, s.outfit) ? OLD[s.outfit] : {};
    for (const [k] of KINDS) if (closet.has(`${k}:${put[k]}`)) wear[k] = put[k];
    return { closet: [...closet], wear };
  }

  /* ---------- in the shop ---------- */
  const FRONT = Math.PI / 2 - .3, BACK = -Math.PI / 2 + .5, onBack = made => ['pack', 'cape', 'wings', 'fairy', 'sack', 'teddy', 'tail'].includes(made?.shape);
  let kind = 'hat', trying = {}, spin = FRONT, aim = null, vel = 0, drag = null, turn = 0, glad = 0, line = '', until = 0, look, shown = '';
  const pics = new Map();
  function start() { trying = { ...Game.state.wear }; spin = FRONT; aim = null; vel = 0; drag = null; turn = 0; glad = 0; line = ''; }
  const unpaid = () => KINDS.filter(([k]) => !owns(k, trying[k])).map(([k]) => find(k, trying[k])), cost = () => unpaid().reduce((n, p) => n + p[2], 0);
  const say = s => { line = s; until = now + 1.6; document.getElementById('say').textContent = s; };
  function pick(id) {
    trying[kind] = id; Sound.play('pop');
    if (owns(kind, id)) Game.wear({ ...Game.state.wear, [kind]: id });
    aim = onBack(find(kind, id)[3]) ? BACK : FRONT; vel = 0;         // turn round to show it off
    say(find(kind, id)[1]); buildControls();
  }
  function buy() {
    const n = cost(); if (!n) return leave();
    if (n > Game.state.bells) { say(`${n - Game.state.bells} more bells needed`); Sound.play('tap'); return; }
    Game.buyClothes(n, KINDS.filter(([k]) => !owns(k, trying[k])).map(([k]) => `${k}:${trying[k]}`), { ...trying });
    glad = now + 1.8; aim = FRONT; vel = 0; Sound.play('tree'); say('It suits you!'); buildControls();
  }
  function leave() { Sound.play('select'); open('village'); }
  function box() {
    const wide = W > H, w = wide ? Math.min(160, Math.round(W * .5)) : W - 16, h = wide ? Math.min(H - 20, 176) : 178, x = wide ? W - w - 9 : 8, y = wide ? (H - h) >> 1 : H - h - 10;
    const room = wide ? x - 6 : W, floor = wide ? H - 20 : y - 24, size = Math.max(1.5, Math.min(4, Math.floor(Math.min((floor - 24) / 40, room / 40) * 2) / 2));
    return { wide, x, y, w, h, mid: Math.round(room / 2), room, floor, size };
  }
  function controlsFor() {
    const b = box(), cols = 6, cw = Math.floor((b.w - 10) / cols), tab = Math.floor((b.w - 10) / 6), top = b.y + 38, rh = 21, low = b.y + b.h - 19, half = (b.w - 14) >> 1, n = cost(), poor = n > Game.state.bells;
    return [...KINDS.map(([k, name], i) => ({ id: 'tab-' + k, label: name, tab: k, pressed: () => kind === k, x: b.x + 5 + i * tab, y: b.y + 17, w: tab - 1, h: 18, click: () => { kind = k; Sound.play('move'); buildControls(); } })),
      ...STOCK[kind].map(([id, name, price], i) => ({ id: 'piece-' + id, piece: id, label: name, note: trying[kind] === id ? 'on' : owns(kind, id) ? 'yours' : `${price} bells`, pressed: () => trying[kind] === id, x: b.x + 5 + i % cols * cw, y: top + Math.floor(i / cols) * rh, w: cw - 1, h: rh - 1, click: () => pick(id) })),
      { id: 'leave', label: 'Done', board: true, x: b.x + 5, y: low, w: half, h: 15, click: leave }, { id: 'buy', label: n ? `Buy: ${n}` : 'All yours', board: true, disabled: !n || poor, note: poor ? 'not enough bells yet' : '', x: b.x + 9 + half, y: low, w: half, h: 15, click: buy }];
  }
  function update(dt) {
    if (turn || drag) aim = null;
    if (aim !== null) { const d = Math.atan2(Math.sin(aim - spin), Math.cos(aim - spin)); spin += settings.calm ? d : d * Math.min(1, dt * 6); return; }
    if (turn) vel += (turn * 3 - vel) * Math.min(1, dt * 8); else if (!drag) { vel *= Math.exp(-dt * 1.6); if (Math.abs(vel) < .05) vel = 0; }
    if (!drag) spin += vel * dt;
  }
  function key(e) {
    if (e.code === 'Escape') { if (!e.repeat) leave(); return true; }
    if (e.code === 'KeyA' || e.code === 'KeyD' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') { turn = e.code === 'KeyA' || e.code === 'ArrowLeft' ? 1 : -1; e.preventDefault(); return true; }
    return false;
  }
  function listen() {
    canvas.addEventListener('pointerdown', e => { if (screen === 'wardrobe' && !e.button) drag = { x: e.clientX / css, at: now }; });
    addEventListener('pointermove', e => { if (!drag || screen !== 'wardrobe') return; const x = e.clientX / css, by = -(x - drag.x) / 28; spin += by; vel = vel * .6 + by / Math.max(.008, now - drag.at) * .4; drag = { x, at: now }; });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { drag = null; });
    addEventListener('keyup', () => { turn = 0; }); addEventListener('blur', () => { turn = 0; drag = null; });
  }

  /* ---------- drawing ---------- */
  function picture(k, id) {                              // the piece by itself, cut out of the same model you wear
    const key = `${k}:${id}`; if (pics.has(key)) return pics.get(key);
    const made = find(k, id)[3]; if (!made) return null;
    const size = k === 'extra' ? .9 : k === 'coat' ? 1.1 : k === 'scarf' ? 1.5 : k === 'boots' ? 1.5 : 1.15;
    const c = figureFrame({ skin: SKIN, hat: null, coat: '#000000', scarf: null, legs: '#000000', boots: '#000000', [k]: made }, { yaw: onBack(made) ? BACK : Math.PI / 2 - .5, size, only: k }), a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (a[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cut = sketch(x1 - x0 + 1, y1 - y0 + 1); cut.getContext('2d').drawImage(c, -x0, -y0); pics.set(key, cut); return cut;
  }
  function stamp(c, x, y, w, h) { if (!c) return; const s = Math.min(1, w / c.width, h / c.height), cw = c.width * s, ch = c.height * s; g.drawImage(c, Math.round((x + (w - cw) / 2) * Q) / Q, Math.round((y + (h - ch) / 2) * Q) / Q, cw, ch); }
  let room, roomKey = '';
  function buildRoom(b) {                                // inside the stall: boards, a window, shelves full of hats, a mirror and a round rug
    room = sketch(W, H); const p = room.getContext('2d'), wall = b.floor - 26;
    rect(p, 0, 0, W, H, '#6b4030');
    for (let x = 0; x < W; x += 14) { rect(p, x, 0, 14, wall, noise(x, 2) > .5 ? '#734634' : '#6b4030'); rect(p, x, 0, 1, wall, '#54302a'); rect(p, x + 1, 0, 1, wall, '#83523c'); for (let y = 6; y < wall; y += 23) if (noise(x, y) > .6) rect(p, x + 5, y, 3, 2, '#5a342c'); }
    for (let y = wall, h = 5; y < H; y += h, h += 2) { rect(p, 0, y, W, h, (h & 2) ? '#a06a44' : '#96603e'); rect(p, 0, y, W, 1, '#7c4c34'); for (let x = noise(y, 3) * 60; x < W; x += 70) rect(p, x, y, 1, h, '#7c4c34'); }
    rect(p, 0, wall - 5, W, 5, '#4a2a26'); rect(p, 0, wall - 5, W, 1, '#8a5a40');
    const wx = Math.max(6, b.mid - 74), wy = Math.max(26, wall - 98);                   // a window with the night in it
    rect(p, wx - 3, wy - 3, 40, 48, WOOD.line); rect(p, wx - 2, wy - 2, 38, 46, WOOD.light); rect(p, wx, wy, 34, 42, '#1d2f5e'); rect(p, wx, wy + 24, 34, 18, '#35588a'); for (let i = 0; i < 9; i++) rect(p, wx + noise(i, 1) * 33, wy + noise(i, 2) * 22, 1, 1, '#fff6cf'); pine(p, wx + 9, wy + 42, 20, PINE_NEAR, SNOW.mid); pine(p, wx + 25, wy + 42, 15, PINE_NEAR, SNOW.mid); rect(p, wx + 16, wy, 2, 42, WOOD.light); rect(p, wx, wy + 20, 34, 2, WOOD.light); rect(p, wx - 4, wy + 43, 42, 4, WOOD.mid); rect(p, wx, wy + 40, 34, 3, SNOW.hi);
    const sx = b.mid + 36;                               // shelves
    for (const [i, y] of [wall - 78, wall - 52, wall - 26].entries()) { rect(p, sx, y + 1, 46, 4, WOOD.line); rect(p, sx, y, 46, 3, WOOD.light); const row = [['hat', 'candy'], ['hat', 'top'], ['hat', 'santa'], ['boots', 'candy'], ['boots', 'fur'], ['scarf', 'cowl'], ['hat', 'elf'], ['hat', 'flaps'], ['hat', 'berry']].slice(i * 3, i * 3 + 3); row.forEach(([k, id], n) => { const c = picture(k, id), s = Math.min(1, 14 / c.width, 20 / c.height); p.drawImage(c, sx + 1 + n * 15, Math.round(y - c.height * s), Math.round(c.width * s), Math.round(c.height * s)); }); }
    const R = Math.round(17 * b.size), up = Math.round(R * .3); for (const [r, c] of [[1, '#7a2436'], [.93, '#c9454c'], [.74, '#f0dcb8'], [.66, '#a8323f'], [.3, '#ffd86b'], [.24, '#a8323f']]) for (let y = -Math.round(up * r); y <= Math.round(up * r); y++) { const w = Math.round(R * r * Math.sqrt(1 - (y / (up * r)) ** 2)); rect(p, b.mid - w, b.floor + y, w * 2, 1, c); }
  }
  function draw(time) {
    const b = box(), k = [W, H].join(); if (roomKey !== k) { buildRoom(b); roomKey = k; }
    g.drawImage(room, 0, 0);
    for (let i = 0, n = Math.ceil(b.room / 14); i < n; i++) { const x = i * 14 + 6, y = 17 + Math.round(Math.sin(i / n * Math.PI * 3) ** 2 * 5), on = settings.calm || Math.sin(time * 2 + i * 1.7) > -.5; rect(g, x - 7, y - 2, 14, 1, '#1f3a34'); rect(g, x, y, 2, 3, on ? BULBS[i % 4] : '#5a6480'); if (on) glow(g, x, y + 1, 9, BULBS[i % 4], .5); }
    glow(g, b.mid, b.floor - Math.round(20 * b.size), Math.round(34 * b.size), '#ffb45c', .3);
    const id = Object.values(trying).join(); if (shown !== id) { shown = id; look = lookOf(trying); }
    const happy = now < glad; footShadow(g, b.mid, b.floor + 2, Math.round(7 * b.size));
    figure(g, b.mid, b.floor + 2 - (happy && !settings.calm ? Math.round(Math.abs(Math.sin(now * 8)) * 5) : 0), look, { yaw: spin, size: b.size, pose: happy ? 'cheer' : 'idle', k: Math.floor(now * (happy ? 7 : 1.3)) % 2, blink: now % 3.7 < .13 });
    drawSparks();
    if (now < until) speech(g, line, b.mid - (textWidth(line) >> 1), 24);
    const purse = String(Game.state.bells); g.fillStyle = 'rgba(20,16,40,.72)'; g.fillRect(5, 5, textWidth(purse) + 21, 14); bellIcon(g, 9, 7); text(g, purse, 21, 9, '#ffe27d');

    panel(g, b.x, b.y, b.w, b.h); text(g, 'Clothes stall', b.x + 6, b.y + 6, RED_INK); const have = STOCK[kind].filter(p => owns(kind, p[0])).length, tally = `${have} of ${STOCK[kind].length}`; text(g, tally, b.x + b.w - textWidth(tally) - 6, b.y + 6, BROWN);
    for (const c of controls) {
      const hot = isHot(c);
      if (c.tab) { const on = c.tab === kind; rect(g, c.x, c.y, c.w, c.h, WOOD.line); rect(g, c.x + 1, c.y + 1, c.w - 2, c.h - (on ? 1 : 2), on ? '#fff3c4' : hot ? '#d49a60' : '#b8794c'); stamp(picture(c.tab, c.tab === 'extra' ? 'wings' : STOCK[c.tab][1][0]), c.x + 2, c.y + 2, c.w - 4, c.h - 4); }
      else if (c.piece) {
        const on = trying[kind] === c.piece, mine = owns(kind, c.piece); rect(g, c.x, c.y, c.w, c.h, on ? RED_INK : WOOD.mid); rect(g, c.x + 1, c.y + 1, c.w - 2, c.h - 2, on ? '#fff3c4' : hot ? '#fbe6bd' : mine ? '#efd9a6' : '#d9bd8e');
        const pic = picture(kind, c.piece); if (pic) stamp(pic, c.x + 2, c.y + 2, c.w - 4, c.h - 4); else textCentered(g, 'None', c.x + c.w / 2, c.y + 4, BROWN);
        if (mine) sprite(g, ['....a', '...aa', 'a.aa.', 'aaa..', '.a...'], { a: '#3c8a52' }, c.x + c.w - 7, c.y + c.h - 7);
      }
    }
    const hot = controls.find(c => c.piece && isHot(c)), [pid, name, price] = find(kind, hot ? hot.piece : trying[kind]), y = b.y + b.h - 34;
    text(g, name, b.x + 6, y, BROWN); const tag = owns(kind, pid) ? 'yours' : String(price), tx = b.x + b.w - textWidth(tag) - 6; text(g, tag, tx, y, owns(kind, pid) ? '#3c8a52' : RED_INK); if (!owns(kind, pid)) bellIcon(g, tx - 10, y - 2);
    for (const c of controls) if (c.board) drawBoard(c);
  }
  return { START, check, lookOf, start, update, draw, key, listen, controls: controlsFor, STOCK };
})();

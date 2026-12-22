'use strict';
// The crystal puzzle: turn the mirrors until light reaches every crystal. Every board is new, and built from its own answer.
const Prism = (() => {
  const COLS = 8, ROWS = 6, BEAMS = GEM_HUES;
  // One entry per difficulty: mirrors on each beam's way, crystals per beam, spare mirrors, rocks, bells.
  const LEVELS = [{ beams: [3], gems: 2, spare: 0, rocks: 3, bells: 8 }, { beams: [5], gems: 3, spare: 2, rocks: 4, bells: 12 }, { beams: [3, 3], gems: 2, spare: 2, rocks: 3, bells: 16 }, { beams: [4, 4], gems: 2, spare: 4, rocks: 3, bells: 20 }];
  const HINT_COST = 3;
  let game;

  const pick = list => list[Math.floor(Math.random() * list.length)];
  const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
  const bounce = ([dx, dy], turn) => turn ? [dy, dx] : [-dy, -dx];      // turn 0 leans /, turn 1 leans \
  // Follow a beam from its lamp. Returns every cell it crosses, in order.
  function trace(cells, source) {
    let { x, y } = source, dir = source.dir;
    const way = [];
    for (let n = 0; n < 200; n++) {
      x += dir[0]; y += dir[1];
      if (!inGrid(x, y)) { way.push({ x, y, out: true }); break; }
      const c = cells[y * COLS + x];
      if (c?.kind === 'rock') { way.push({ x, y, rock: true }); break; }
      way.push({ x, y });
      if (c?.kind === 'mirror') dir = bounce(dir, c.turn);
    }
    return way;
  }
  function layBeam(cells, crossed, hue, mirrors, gems) {               // lay a winding beam; false if it paints itself into a corner
    const right = hue > 0, source = { x: right ? COLS : -1, y: Math.floor(Math.random() * ROWS), dir: [right ? -1 : 1, 0], hue };
    let { x, y } = source, dir = source.dir;
    const mine = [];
    for (let m = 0; m <= mirrors; m++) {
      const stops = [], line = [];
      for (let i = 1; ; i++) {
        const cx = x + dir[0] * i, cy = y + dir[1] * i, c = inGrid(cx, cy) && cells[cy * COLS + cx];
        if (!inGrid(cx, cy) || c?.kind === 'mirror') break;
        line.push(cy * COLS + cx);
        if (!c && !crossed.has(cy * COLS + cx) && !mine.includes(cy * COLS + cx)) stops.push(i);
      }
      if (!stops.length) return null;
      const far = pick(stops);
      for (const at of line.slice(0, far)) mine.push(at);
      x += dir[0] * far; y += dir[1] * far;
      const turn = Math.floor(Math.random() * 2);
      if (m === mirrors) cells[y * COLS + x] = { kind: 'gem', hue };
      else { cells[y * COLS + x] = { kind: 'mirror', turn, answer: turn }; dir = bounce(dir, turn); }
    }
    for (let i = 1; i < gems; i++) {
      const open = mine.filter(at => !cells[at] && !crossed.has(at));
      if (!open.length) return null;
      cells[pick(open)] = { kind: 'gem', hue };
    }
    mine.forEach(at => crossed.add(at));
    return source;
  }
  function deal(level) {
    const { beams, gems, spare, rocks } = LEVELS[level];
    for (;;) {
      const cells = Array(COLS * ROWS).fill(null), crossed = new Set();
      const sources = beams.map((n, hue) => layBeam(cells, crossed, hue, n, gems));
      if (sources.includes(null)) continue;
      const open = cells.map((c, at) => at).filter(at => !cells[at] && !crossed.has(at));
      if (open.length < spare + rocks) continue;
      for (let i = 0; i < spare + rocks; i++) cells[open.splice(Math.floor(Math.random() * open.length), 1)[0]] = i < spare ? { kind: 'mirror' } : { kind: 'rock' };
      const path = cells.filter(c => c && 'answer' in c);
      cells.forEach(c => { if (c?.kind === 'mirror') c.turn = Math.floor(Math.random() * 2); });
      if (path.filter(c => c.turn !== c.answer).length < path.length / 2) continue;
      const board = { cells, sources };
      if (shine(board).lit.size < cells.filter(c => c?.kind === 'gem').length) return board;
    }
  }
  function shine({ cells, sources }) {
    const ways = sources.map(s => trace(cells, s)), lit = new Set();
    ways.forEach((way, i) => way.forEach(p => { const at = p.y * COLS + p.x; if (!p.out && cells[at]?.kind === 'gem' && cells[at].hue === sources[i].hue) lit.add(at); }));
    return { ways, lit };
  }

  function start(crystal, level) {
    const board = deal(level);
    game = { crystal, level, board, ...shine(board), total: board.cells.filter(c => c?.kind === 'gem').length, turns: 0, hints: 0, solvedAt: null, done: false, bells: 0, spun: new Map(), wake: 0 };
  }
  const announce = s => { document.getElementById('say').textContent = s; };
  const reward = () => Math.max(4, LEVELS[game.level].bells - game.hints * HINT_COST);
  function turn(at) {
    if (game.solvedAt !== null) return;
    const c = game.board.cells[at], before = game.lit.size;
    c.turn = 1 - c.turn; game.turns++; game.spun.set(at, now);
    Object.assign(game, shine(game.board));
    Sound.play('tap');
    if (game.lit.size > before) Sound.play('chime', Math.min(8, game.lit.size + 1));
    announce(`${game.lit.size} of ${game.total} crystals lit`);
    if (game.lit.size === game.total) {
      game.solvedAt = now; game.bells = reward(); game.first = Game.finishPuzzle(game.crystal, game.bells);
      Sound.play('tree'); announce(`Solved! You earned ${game.bells} bells`);
    }
    buildControls();
  }
  function hint() {
    const at = game.board.cells.findIndex(c => c && 'answer' in c && c.turn !== c.answer);
    if (at < 0 || game.solvedAt !== null) return;
    game.hints++; turn(at);
  }
  function update() {
    if (game.solvedAt !== null && !game.done && now - game.solvedAt > 2) { game.done = true; open('prism', 'home'); }
  }
  function quit() { Sound.play('select'); open('village'); }
  function key(e) {
    if (e.code === 'Escape') { if (!e.repeat) quit(); return true; }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (!dir || game.done) return false;
    e.preventDefault();                                  // the arrows move to the nearest button that way
    const middle = c => [c.x + c.w / 2, c.y + c.h / 2], from = controls.find(c => c.el === document.activeElement);
    if (!from) { controls[0].el.focus(); return true; }
    const [x, y] = middle(from);
    const next = controls.filter(c => c !== from).map(c => { const [cx, cy] = middle(c), along = (cx - x) * dir[0] + (cy - y) * dir[1], across = Math.abs((cx - x) * dir[1]) + Math.abs((cy - y) * dir[0]); return { c, along, cost: along + across * 2.5 }; }).filter(n => n.along > 2).sort((a, b) => a.cost - b.cost)[0];
    if (next) { next.c.el.focus(); Sound.play('move'); }
    return true;
  }

  /* ---------- the stone table: x and y run over its top, in cells of u, and h is the height above it ---------- */
  const FLOOR = -10, SIDE = .95, END = .45, LIGHT_UP = 8;         // how far down the cave floor is, the rim of the table in cells, and how high the light travels
  function box() {
    const tall = H > W, slant = tall ? .88 : .78, u = Math.max(12, Math.min(30, Math.floor((W - 10) / 11.2), Math.floor((H - (tall ? 170 : 84)) / (6.9 * slant))));
    View.shoot({ x: COLS * u / 2, y: ROWS * u / 2, sx: W / 2, sy: Math.round(H * (tall ? .47 : .53)), depth: u * 28, slant });
    return { tall, slant, u, z: u / (tall ? 19 : 24) };
  }
  const X = View.X, Y = View.Y;
  function controlsFor() {
    const { tall, u, z } = box();
    if (game.done) {
      const p = card(), y = p.y + p.h - 22;
      return [{ id: 'home', label: 'To the caves', board: true, x: (W >> 1) - 86, y, w: 82, h: 16, click: quit }, { id: 'again', label: 'Another one', board: true, x: (W >> 1) + 4, y, w: 82, h: 16, click: () => { Sound.play('select'); start(game.crystal, 3); open('prism'); } }];
    }
    const list = game.board.cells.flatMap((c, at) => {
      if (c?.kind !== 'mirror') return [];
      const cx = (at % COLS + .5) * u, cy = (Math.floor(at / COLS) + .5) * u, w = u * View.s(cy), top = Y(cy, 14 * z);
      return [{ id: 'm' + at, mirror: at, label: `Mirror, row ${Math.floor(at / COLS) + 1}, column ${at % COLS + 1}, leaning ${c.turn ? 'left' : 'right'}`, x: X(cx, cy) - w / 2, y: top, w, h: Y(cy + u * .46) - top, click: () => turn(at) }];
    });
    return [...list, { id: 'hint', label: 'Hint', board: true, x: tall ? (W >> 1) - 21 : W - 92, y: tall ? H - 24 : 8, w: 42, h: tall ? 16 : 14, click: hint }, { id: 'quit', label: 'Leave', board: true, x: W - 44, y: 8, w: 38, h: 14, click: quit }];
  }
  const card = () => { const w = Math.min(W - 12, 200), h = 72; return { x: (W - w) >> 1, y: (H - h) >> 1, w, h }; };

  /* ---------- the cave around it, painted once ---------- */
  const STONE = ['#2f2a52', '#4d4778', '#6f689f', '#9a94c8'];
  let room, roomKey = '';
  function paintRoom({ u, z }) {
    const mid = COLS * u / 2, back = -2.5 * u, wall = Math.round(Y(back, FLOOR * z)), wide = Math.ceil(W * 1.5) + 60, deep = Math.ceil(View.ground(0, H)[1] - back) + 40;
    const ground = sketch(wide, deep), p = ground.getContext('2d');
    for (let y = 0; y < deep; y++) for (let x = 0; x < wide; x++) { const v = Math.sin(x * .05 + Math.sin(y * .06) * 2) * .5 + Math.sin(y * .09 + x * .02) * .5 + (bayer(x, y) - .5) * .9; rect(p, x, y, 1, 1, v > .55 ? '#3a3463' : v > -.3 ? '#302b56' : '#262147'); }
    for (let i = 0; i < 90; i++) { const x = noise(i, 41) * wide, y = noise(i, 42) * deep, w = 2 + Math.floor(noise(i, 43) * 4); rect(p, x, y + 1, w, 2, '#1c1836'); rect(p, x, y, w, 1, '#6d678f'); }
    // rock face: broken columns that catch a little light on their right side
    for (let x = 0, w; x < W; x += w) {
      w = 5 + Math.floor(noise(x, 51) * 11); const shade = noise(x, 52), top = wall - 4 - Math.floor(noise(x, 53) * 7);
      rect(g, x, 0, w, wall + 2, shade > .6 ? '#29244a' : shade > .25 ? '#231e41' : '#1d1937'); rect(g, x + w - 2, 0, 1, top, '#3a3463'); rect(g, x, 0, 1, wall, '#14102a');
      for (let y = Math.floor(noise(x, 54) * 20); y < wall; y += 11 + Math.floor(noise(x, y) * 14)) { rect(g, x + 1, y, w - 3, 1, '#14102a'); rect(g, x + 1, y + 1, w - 3, 1, '#352f5b'); }
    }
    for (let i = 0, x = 4; x < W; i++, x += 13 + noise(i, 61) * 26) { const h = 7 + noise(i, 62) * 20, w = 3 + noise(i, 63) * 3; for (let k = 0; k < h; k++) { const n = Math.max(1, Math.round(w * (1 - k / h))); rect(g, x - n, k, n * 2, 1, '#14102a'); if (n > 1) rect(g, x, k, n - 1, 1, '#443f70'); } }
    View.plane(ground, mid - wide / 2, back, FLOOR * z);
    for (let i = 0; i < 12; i++) { const x = mid + ((i + .5 + (noise(i, 71) - .5) * .5) / 12 - .5) * W * 1.3, y = back + 5 + (i * 5 % 12) / 12 * u; if (Math.abs(x - mid) < u * 2.4) continue; const hue = GEM_HUES[i % 3], sx = X(x, y), sy = Y(y, FLOOR * z); shards(g, sx, sy, [[-5, 8, 4], [0, 14 + i % 5 * 2, 6], [6, 10, 4]], hue); glow(g, sx, sy - 7, 24, hue.mid, .4); }
    // the table: its shadow, its front and its top
    const x0 = -SIDE * u, x1 = (COLS + SIDE) * u, y0 = -END * u, y1 = (ROWS + END) * u, f = FLOOR * z, w = Math.round(x1 - x0), h = Math.round(y1 - y0);
    g.fillStyle = 'rgba(10,8,26,.55)'; g.beginPath(); for (const [x, y] of [[x0 - 5, y0], [x1 + 5, y0], [x1 + 9, y1 + 7], [x0 - 9, y1 + 7]]) g.lineTo(X(x, y), Y(y, f)); g.fill();
    const l = Math.round(X(x0, y1)), r = Math.round(X(x1, y1)), t = Math.round(Y(y1)), foot = Math.round(Y(y1, f));
    rect(g, l - 1, t - 1, r - l + 2, foot - t + 2, '#14102a'); rect(g, l, t, r - l, foot - t, '#453f70'); rect(g, l, t, r - l, 2, '#8b84bd'); rect(g, l, foot - 2, r - l, 2, '#2f2a52');
    for (let x = l + 16, i = 0; x < r - 4; x += 22 + noise(i++, 81) * 12) { rect(g, x, t + 2, 1, foot - t - 3, '#2f2a52'); rect(g, x + 1, t + 2, 1, foot - t - 4, '#5d578c'); }
    const top = sketch(w, h), c = top.getContext('2d'), gx = Math.round(SIDE * u), gy = Math.round(END * u), gw = COLS * u, gh = ROWS * u;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rect(c, x, y, 1, 1, noise(x >> 1, y >> 1) + (bayer(x, y) - .5) * .5 > .72 ? '#7d77b4' : '#6d67a0');
    rect(c, 0, 0, w, 1, '#14102a'); rect(c, 0, 0, 1, h, '#a09ad0'); rect(c, w - 1, 0, 1, h, '#a09ad0'); rect(c, 0, h - 2, w, 2, '#a9a3d8');
    rect(c, gx - 4, gy - 4, gw + 8, gh + 8, '#8f5a22'); rect(c, gx - 3, gy - 3, gw + 6, gh + 6, '#ffd86b'); rect(c, gx - 2, gy - 2, gw + 4, gh + 4, '#1c1836');
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const a = gx + x * u, b = gy + y * u, odd = (x + y) % 2; rect(c, a, b, u, u, '#28234a'); rect(c, a + 1, b + 1, u - 2, u - 2, odd ? '#4f4a80' : '#454072'); rect(c, a + 1, b + u - 2, u - 2, 1, '#66609a'); rect(c, a + 1, b + 1, u - 2, 1, '#38335f');
      for (let i = 0; i < 5; i++) rect(c, a + 3 + noise(x * 9 + i, y + 90) * (u - 6), b + 3 + noise(x + 90, y * 9 + i) * (u - 6), 1, 1, odd ? '#5c578f' : '#393463');
    }
    View.plane(top, x0, y0);
  }

  /* ---------- what stands on it: solid models, each made once per heading ---------- */
  const models = new Map();
  function model(key, z, slant, make) {
    const id = [key, z, slant].join();
    if (!models.has(id)) { if (models.size > 400) models.clear(); const { parts = [], ...rest } = make(), half = Math.ceil(14 * z), top = Math.ceil(27 * z); models.set(id, { half, top, art: Solid.paint(parts, { half, top, low: Math.ceil(11 * z), size: z, rise: slant, ink: '#1c1226', ...rest }) }); }
    return models.get(id);
  }
  function place({ art, half, top }, x, y, up = 0) { const k = View.s(y); g.drawImage(art, X(x, y) - (half + .5) * k, Y(y, up) - (top + .5) * k, art.width * k, art.height * k); }
  const GLASS = ['#5f8fc0', '#8cc4e6', '#b8e2f7', '#dcf4ff'], SHEEN = ['#ffffff', '#ffffff', '#ffffff', '#ffffff'];
  const mirrorAt = yaw => ({ yaw, faces: [
    ...Solid.drum(9, 0, 1.4, STONE), ...Solid.drum(6.6, 1.4, 2.6, GOLD),
    ...Solid.box([-8.6, 2.6, -1], [8.6, 4.4, 1], GOLD), ...Solid.box([-8.6, 15.4, -1], [8.6, 17.2, 1], GOLD), ...Solid.box([-8.6, 2.6, -1], [-6.8, 17.2, 1], GOLD), ...Solid.box([6.8, 2.6, -1], [8.6, 17.2, 1], GOLD),
    [[[-7, 4, .3], [7, 4, .3], [7, 16, .3], [-7, 16, .3]], GLASS], [[[-1, 4.4, .6], [1.6, 4.4, .6], [5.4, 15.4, .6], [2.8, 15.4, .6]], SHEEN], [[[-4.6, 4.4, .6], [-3.6, 4.4, .6], [.2, 15.4, .6], [-.8, 15.4, .6]], SHEEN],
  ], parts: [[[0, 18.4, 0], [0, 18.4, 0], 1.5, 1.5, GOLD]] });
  const gemAt = (hue, lit, yaw) => { const c = GEM_HUES[hue], tones = lit ? [c.dark, c.mid, c.light, '#ffffff'] : [blend(c.dark, '#1c1836', .72), blend(c.dark, '#2b2650', .5), blend(c.mid, '#4a4577', .5), blend(c.light, '#7f7aae', .5)]; return { yaw, faces: [...Solid.drum(8.5, 0, 1.4, STONE), ...Solid.crystal(0, 0, 4.4, 22, tones), ...Solid.crystal(-5, 1.5, 2.8, 12, tones, -2, .5), ...Solid.crystal(4.4, 2.6, 2.7, 14, tones, 2, 1), ...Solid.crystal(1.4, -5, 2.5, 11, tones, .5, -2)] }; };
  const lampAt = (hue, yaw) => { const c = GEM_HUES[hue]; return { yaw, faces: [...Solid.drum(6, 0, 1.4, TIMBER), ...Solid.box([-1, 1, -1], [1, 4, 1], IRON), ...Solid.box([-4.4, 4, -6], [4.4, 13, 3.4], GOLD), ...Solid.box([-5, 13, -6.6], [5, 14.2, 4], TIMBER)], parts: [[[0, 8.4, 4], [0, 8.4, 5], 3.7, 3.7, IRON], [[0, 8.4, 6], [0, 8.4, 6.6], 2.8, 2.6, [c.mid, c.light, '#ffffff', '#ffffff']], [[0, 15, -1.4], [0, 16.4, -1.4], 1.6, .9, GOLD]] }; };
  const rockAt = n => ({ yaw: n * 1.3, parts: [[[-2, 4, 0], [2.4, 4.6, 0], 6, 5.4, STONE], [[1, 8, -1], [2, 9, 0], 4.6, 3.6, STONE], [[-5, 2, 3], [-5, 2, 3], 3, 3, STONE], [[5.4, 2, 3.4], [5.4, 2, 3.4], 2.5, 2.5, STONE]] });

  /* ---------- light ---------- */
  // A stretch of light between two spots, wide and soft around a bright core.
  function ray([x0, y0], [x1, y1], c, up, z, alpha) {
    const a = [X(x0, y0), Y(y0, up)], b = [X(x1, y1), Y(y1, up)], ka = View.s(y0) * z, kb = View.s(y1) * z, flat = y0 === y1;
    for (const [w, ink, o] of [[3.6, c.mid, .3], [2.1, c.mid, 1], [1.1, c.light, 1], [.4, '#ffffff', .9]]) {
      g.globalAlpha = o * alpha; g.fillStyle = ink; g.beginPath();
      for (const [[x, y], k, s] of [[a, ka, 1], [b, kb, 1], [b, kb, -1], [a, ka, -1]]) flat ? g.lineTo(x, y + w * k * s) : g.lineTo(x + w * k * s, y);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  // Each step of a beam is cut in half at the edge of the cell, so that every half can go in front of a mirror or behind it.
  function rays(way, source, { u, z }, add) {
    const spots = [source, ...way], hue = GEM_HUES[source.hue], mid = p => [(p.x + .5) * u, (p.y + .5) * u], up = LIGHT_UP * z;
    const half = (cell, side, from, to, gone, alpha = 1) => {
      const c = game.board.cells[cell.y * COLS + cell.x], [cx, cy] = mid(cell), spot = t => [cx + side[0] * u * t, cy + side[1] * u * t], mirror = inGrid(cell.x, cell.y) && c?.kind === 'mirror';
      const depth = mirror ? ((c.turn ? -side[0] : side[0]) + side[1] < 0 ? -1 : 1) : side[1] ? side[1] * u * .25 : -1;
      add(cy + depth, () => {
        ray(spot(from), spot(to), hue, up, z, alpha);
        if (settings.calm) return;
        for (let d = Math.ceil((gone - now * 4) / 2.5) * 2.5 + now * 4; d < gone + .5; d += 2.5) { const [x, y] = spot(from + (to - from) * (d - gone) * 2); glow(g, X(x, y), Y(y, up), 7, '#ffffff', .5 * alpha); }
      });
    };
    for (let k = 1; k < spots.length; k++) {
      const a = spots[k - 1], b = spots[k], d = [b.x - a.x, b.y - a.y];
      half(a, d, k === 1 ? .3 : 0, .5, k - 1);
      if (b.out) half(b, [-d[0], -d[1]], .5, d[0] ? .1 : .3, k - .5, .4); else half(b, [-d[0], -d[1]], .5, b.rock ? .3 : 0, k - .5);
    }
  }

  function draw(time) {
    const b = box(), { u, z, tall, slant } = b, { cells, sources } = game.board, key = [W, H, Q].join(), solved = game.solvedAt !== null;
    if (roomKey !== key) { room = View.picture(W, H, 1, () => paintRoom(b)); roomKey = key; }
    g.drawImage(room, 0, 0, W, H);
    const goal = solved ? 1 : game.lit.size / game.total * .5; game.wake += settings.calm ? goal - game.wake : (goal - game.wake) * .06;
    const list = [], add = (y, paint) => list.push({ y, paint }), centre = at => [(at % COLS + .5) * u, (Math.floor(at / COLS) + .5) * u];
    // the great crystal you are waking, behind the table
    const gy = -1.35 * u, gx = COLS * u / 2, big = View.s(gy) * (tall ? 1.5 : Math.min(1.15, z)); g.save(); g.translate(Math.round(X(gx, gy)), Math.round(Y(gy, FLOOR * z))); g.scale(big, big); greatCrystal(g, 0, 0, GEM_HUES[game.crystal], game.wake, time); g.restore();
    g.fillStyle = `rgba(12,8,34,${(.34 * (1 - game.wake)).toFixed(3)})`; g.fillRect(0, 0, W, H);

    game.ways.forEach((way, i) => {
      const s = sources[i], hue = GEM_HUES[s.hue], right = s.x < 0, x = (s.x + .5) * u, y = (s.y + .5) * u;
      for (const p of way) if (!p.out) glow(g, X((p.x + .5) * u, (p.y + .5) * u), Y((p.y + .5) * u), Math.round(u * .8), hue.mid, .26, .6);      // its shine on the stone
      rays(way, s, b, add);
      add(y - .5, () => { place(model('lamp' + s.hue, z, slant, () => lampAt(s.hue, right ? 0 : Math.PI)), x, y); });
      add(y + 2, () => glow(g, X(x + (right ? 6 : -6) * z, y), Y(y, LIGHT_UP * z), Math.round(13 * z), hue.mid, .7));
      const end = way[way.length - 1]; if (end.rock) add((end.y + .5) * u + 2, () => { const d = way.length > 1 ? way[way.length - 2] : s, ex = (end.x + .5 + (d.x - end.x) * .3) * u, ey = (end.y + .5 + (d.y - end.y) * .3) * u; glow(g, X(ex, ey), Y(ey, LIGHT_UP * z), Math.round(9 * z), hue.light, .7); });
    });
    cells.forEach((c, at) => {
      if (!c) return;
      const [x, y] = centre(at);
      if (c.kind === 'rock') add(y, () => place(model('rock' + at % 5, z, slant, () => rockAt(at % 5)), x, y));
      if (c.kind === 'mirror') {
        const spin = game.spun.has(at) && !settings.calm ? Math.min(1, (now - game.spun.get(at)) / .2) : 1, step = Math.round((c.turn ? spin : 1 - spin) * 8), hot = controls.find(k => k.mirror === at && isHot(k));
        if (hot) { g.strokeStyle = '#ffd86b'; g.lineWidth = 1; g.beginPath(); for (const [dx, dy] of [[-.46, -.46], [.46, -.46], [.46, .46], [-.46, .46]]) g.lineTo(X(x + dx * u, y + dy * u), Y(y + dy * u)); g.closePath(); g.stroke(); glow(g, X(x, y), Y(y), Math.round(u * .7), '#ffd86b', .35, .6); }
        add(y, () => place(model('mirror' + step, z, slant, () => mirrorAt(Math.PI / 4 + step / 8 * Math.PI / 2)), x, y));
      }
      if (c.kind === 'gem') {
        const lit = game.lit.has(at), hop = lit && solved && !settings.calm ? Math.abs(Math.sin((now - game.solvedAt) * 6 + at)) * 5 : 0, step = lit && !settings.calm ? Math.floor(now * 5 + at) % 24 : at % 6;
        add(y, () => { place(model(['gem', c.hue, lit, step].join(), z, slant, () => gemAt(c.hue, lit, step / 24 * Math.PI * 2)), x, y, hop); if (lit) glow(g, X(x, y), Y(y, 9 * z + hop), Math.round(17 * z), GEM_HUES[c.hue].mid, .7); });
      }
    });
    // you and Opal look on from beside the table, or from in front of it on a tall screen
    const rim = X(-SIDE * u, 4.6 * u), py = tall ? (ROWS + END) * u + 34 : 4.6 * u, room4 = tall || rim > 20;
    if (room4) for (const [side, look] of [[-1, LOOKS.player], [1, LOOKS.miner]]) { const sx = tall ? W / 2 + side * 22 : side < 0 ? rim / 2 : W - rim / 2, sy = Y(py, FLOOR * z); add(py, () => { footShadow(g, sx, sy); figure(g, sx, sy, look, { yaw: solved ? Math.PI / 2 : tall ? -Math.PI / 2 - side * .5 : side < 0 ? -.35 : Math.PI + .35, pose: solved ? 'cheer' : 'idle', k: Math.floor(now * (solved ? 7 : 1.3) + (side > 0 ? .5 : 0)) % 2, blink: (now + side) % 3.7 < .13 }); }); }
    list.sort((a, b) => a.y - b.y).forEach(o => o.paint());
    drawSparks();

    const back = (s, y, ink) => { g.fillStyle = 'rgba(20,16,40,.72)'; g.fillRect(5, y, textWidth(s) + 10, 14); text(g, s, 10, y + 4, ink); };
    back(`Crystals lit: ${game.lit.size} of ${game.total}`, 7, '#fff3dc');
    if (!game.turns) back('Click a mirror to turn it', 23, '#ffe27d');
    if (game.done) {
      const p = card(); g.fillStyle = 'rgba(8,12,34,.45)'; g.fillRect(0, 0, W, H); panel(g, p.x, p.y, p.w, p.h);
      textCentered(g, game.first ? 'The great crystal wakes!' : 'Every crystal is lit!', W / 2, p.y + 9, '#a8323f');
      const s = `You earned ${game.bells} bells`, w = textWidth(s); bellIcon(g, W / 2 - w / 2 - 11, p.y + 25); text(g, s, Math.round(W / 2 - w / 2) + 2, p.y + 27, '#4a2a2c');
    }
    controls.filter(c => c.board).forEach(drawBoard);
  }
  return { start, update, draw, key, controls: controlsFor, deal, shine, turn, get game() { return game; } };
})();

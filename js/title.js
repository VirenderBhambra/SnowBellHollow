'use strict';
const canvas = document.getElementById('game');
let g = sharpen(canvas.getContext('2d'), () => Q > 1);                          // view.js points this at a sheet while something paints itself
const controlsEl = document.getElementById('controls');
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- settings ---------- */
const SETTINGS_KEY = 'snowbell-settings';
const settings = { music: 3, sound: 3, calm: reducedQuery.matches };
try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
  for (const k of ['music', 'sound']) if (Number.isInteger(saved[k]) && saved[k] >= 0 && saved[k] <= 5) settings[k] = saved[k];
  if (typeof saved.calm === 'boolean') settings.calm = saved.calm;
} catch { /* storage blocked or damaged: defaults are fine */ }
function applySettings() {
  Sound.setVolume('music', settings.music / 5); Sound.setVolume('sound', settings.sound / 5);
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* not saved this time */ }
}

const { stage } = Surprises;

/* ---------- layout: whole-number scaling, so every art pixel stays square ---------- */
let sharpest = 9;                                           // slower computers get fewer real pixels; see easeOff
let W, H, S, Q, css, L, village, layers, sceneTime = 8;
const logo = makeLogo();
function layout() {
  const dpr = devicePixelRatio || 1, dw = Math.round(innerWidth * dpr), dh = Math.round(innerHeight * dpr);
  const wide = dw / dh >= 1.3;
  const fit = (w, h) => Math.max(1, Math.floor(Math.min(dw / w, dh / h)));
  S = wide ? fit(400, 225) : fit(180, 240);
  if (wide && S / dpr < 2) S = fit(320, 180);                 // small screens: buttons must stay big enough to tap
  W = Math.ceil(dw / S); H = Math.ceil(dh / S); css = S / dpr;
  Q = 1; for (let n = 2; n <= Math.min(S, sharpest); n++) if (S % n === 0 && W * H * n * n < 5.5e6) Q = n;                          // real pixels per art pixel, so depth can be smoother than the art
  canvas.width = W * Q; canvas.height = H * Q; g.setTransform(Q, 0, 0, Q, 0, 0); g.imageSmoothingEnabled = false;
  canvas.style.width = W * css + 'px'; canvas.style.height = H * css + 'px';
  const ground = wide ? H - 42 : Math.max(134, Math.round(H * .56));
  L = wide
    ? { wide, ground, village: Math.round(W * .675), signX: Math.max(72, Math.round(W * .24)), signBase: H - 8, logoY: Math.round(H * .04) }
    : { wide, ground, village: W >> 1, signX: W >> 1, signBase: Math.min(H - 16, ground + 150), logoY: Math.max(0, (ground - 134) >> 1) };
  aimCamera();
  paintBackground();
  Life.layout();
  buildControls();
}
const EDGE = 45;                                            // how far behind the ground line the snow ends
function aimCamera() {
  const y = L.ground + (L.wide ? 20 : 34);
  View.shoot({ x: L.village, y, sx: L.village, sy: L.wide ? H - 34 : y - 6, depth: L.wide ? 117 : 130, slant: 1.3 });
  L.far = Math.round(View.Y(L.ground - EDGE)) + 11;           // scenery beyond the village is placed from here
}
// Sky and mountains are flat pictures. The snow is a real floor, and everything on it stands there on its own.
function paintBackground() {
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  layers = { sky: layer(W, H), land: layer(W, H), tree: layer(60, TREE_H + 2), props: [] };
  const s = layers.sky.getContext('2d'), b = layers.land.getContext('2d'), { ground: gy, village: cx, far } = L, land = far - 11;
  sky(s, W, H, far);
  L.moon = [Math.min(W - 18, cx + 72), far - 84];
  L.stars = Array.from({ length: Math.round(W * far / 600) }, (_, i) => [Math.floor(noise(i, 1) * W), Math.floor(noise(i, 2) * far * .62), noise(i, 3)]).filter(([sx, sy]) => Math.hypot(sx - L.moon[0], sy - L.moon[1]) > 15);
  moon(s, L.moon[0], L.moon[1]);
  for (let i = -1, x = -20; x < W + 40; i++, x += 44) mountain(b, x + noise(i, 4) * 22, land - 46 + Math.round(noise(i, 6) * 26), far, 1.05);
  hill(b, W, H, land - 8, 4, 2, '#1c3a5e');
  for (let x = 0; x < W; x += 6) pine(b, x + noise(x) * 4, land - 3 + noise(x, 2) * 4, 13 + noise(x, 3) * 8, PINE_FAR);
  hill(b, W, H, land - 1, 2, 5, SNOW.deep);

  const back = gy - EDGE, [left] = View.ground(-20, View.Y(back)), [right] = View.ground(W + 20, View.Y(back)), [, front] = View.ground(0, H);
  const floor = layers.ground = layer(Math.ceil(right - left), Math.ceil(front - back) + 4), f = floor.getContext('2d');
  layers.left = Math.floor(left); layers.back = back;
  groundSnow(f, floor.width, floor.height, -6, 420);
  path(f, cx - layers.left, gy + 5 - back, floor.height);

  const still = (y, x, top, art) => { const o = { y, x, top, w: art.width, h: art.height, art, still: true }; layers.props.push(o); return o; };
  const firs = Array.from({ length: 9 }, (_, i) => { const h = 24 + i * 2, c = layer(27, h + 3); pine(c.getContext('2d'), 13, h, h, PINE_NEAR, SNOW.mid); return c; });
  const fir = (x, y, n) => still(y, Math.round(x) - 13, y - firs[n].height + 3, firs[n]);
  for (let row = 0; row < 4; row++) for (let x = layers.left + row * 5; x < right; x += 14 - row) if (row < 2 || Math.abs(x - cx) > 104 + (row - 2) * 12) fir(x + noise(x, row) * 7, back + 3 + row * 8 + Math.floor(noise(x, 9 + row) * 5), Math.floor(noise(x, 5 + row) * 9));
  if (L.wide) for (const [sx, y] of [[W - 4, gy + 25], [W - 26, gy + 9], [6, gy + 1], [W + 14, gy + 14], [-8, gy + 12]]) fir(View.local(sx, 0, y)[0], y, 8);       // a few close by, to frame the view

  village = BUILDINGS.map((d, i) => {
    const x = cx + d.dx, base = gy + d.dy, art = layer(d.w + 20, d.h + 12), p = art.getContext('2d'); p.translate(10 - x, d.h + 9 - base);
    const v = { ...d.draw(p, x, base), x, y: base - d.h, w: d.w, h: d.h, base };
    layers.props.push({ y: base, x: x - 10, artX: x - 10, artTop: base - d.h - 9, art, house: v, level: () => lit[i].level * stage.power, glow: level => buildingLit(g, v, level) });
    return v;
  });
  L.treeBase = gy + 6;
  L.treeLights = bigTree(layers.tree.getContext('2d'), 30, TREE_H);
  L.lamp = [cx + 37, gy + 17];
  const post = layer(16, 40); lampPost(post.getContext('2d'), 7, 37);
  const lamp = still(L.lamp[1], L.lamp[0] - 7, L.lamp[1] - 37, post); lamp.still = false; lamp.draw = () => { g.drawImage(post, lamp.x, lamp.top); lampLit(g, L.lamp, lit[LAMP].level * stage.power); };
  layShadows(floor, [...layers.props, { art: layers.tree, y: L.treeBase, x: cx - 30, top: L.treeBase - TREE_H }], layers.left, back);
}
// Where something that stands at y (its box given in the flat world) is on the screen.
const onScreen = (x, top, w, h, y) => { const k = View.s(y); return [View.X(x, y), View.Y(y, y - top), w * k, h * k]; };
const seen = c => { const [x, y, w, h] = c.place().map(Math.round); return { ...c, x, y, w, h }; };
/* ---------- lights: the villagers work them, and so can the player ---------- */
const TREE = 5, LAMP = 6;
const lit = Life.lightsAt(Life.time).map(on => ({ on, level: +on }));
let happyUntil = 0, pets = 0, now = 0;
const sparks = [];
function setLight(i, on, quiet) {
  if (lit[i].on === on) return;
  lit[i].on = on;
  if (!quiet) Sound.play(!on ? 'dark' : i === TREE ? 'tree' : 'light');
  if (!on || settings.calm) return;
  const v = village[i] || (i === TREE ? { x: L.village - 18, y: L.treeBase - 70, w: 36, h: 50, base: L.treeBase } : { x: L.lamp[0] - 4, y: L.lamp[1] - 34, w: 10, h: 10, base: L.lamp[1] });
  for (let k = 0; k < (i === TREE ? 26 : 10); k++) sparks.push({ x: v.x + Math.random() * v.w, y: v.y + Math.random() * v.h, foot: v.base, vx: 0, vy: -6 - Math.random() * 12, drag: 0, grav: 0, life: 1 + Math.random() });
}
function updateLights(dt) {
  for (const l of lit) l.level += Math.sign(l.on - l.level) * Math.min(Math.abs(l.on - l.level), dt * 1.8);
}

/* ---------- screens and controls ---------- */
let screen = 'title', controls = [];
const PANEL_W = 168;
const CREDIT = { by: 'Created by Virender Bhambra', href: 'https://github.com/VirenderBhambra', mark: ['#.......#', '##.....##', '#########', '#########', '##.###.##', '#########', '.#######.', '#..###...', '.#####...', '...###...'] };
function open(next, focusId) {
  if (next === 'village' && Game.visiting && !Game.visiting.over && !['fight', 'whistle'].includes(Game.visiting.id)) return Game.comeBack();      // a calendar door leads back to the calendar
  screen = next;
  buildControls();
  canvas.style.cursor = '';
  // In the village the keys walk, so no button should be holding them.
  (next === 'village' || (next === 'sled' && !focusId) ? controlsEl : (controls.find(c => c.id === focusId) || controls[0]).el).focus({ preventScroll: true });
}
const toggle = (id, label, get, set) => ({ id, label, pressed: get, click: () => { set(); Sound.play('select'); } });

function describeControls() {
  if (screen === 'title') {
    aimCamera();                                              // coming back from the village, it still looks at that
    const w = 82, h = 17, x = L.signX - (w >> 1), top = L.signBase - 91;
    const sign = [
      { id: 'new', label: 'New Game', click: () => { Sound.play('select'); if (Game.saved) open('restart'); else Game.begin(); } },
      { id: 'continue', label: 'Continue', note: Game.saved ? '' : 'no saved game yet', disabled: !Game.saved, click: () => { if (Game.saved) { Sound.play('select'); Game.begin(Game.saved); } } },
      { id: 'calendar', label: 'Mini Games', click: () => { Sound.play('select'); Surprises.stop(); Advent.arrive(); open('calendar', 'sled'); } },
      { id: 'settings', label: 'Settings', click: () => { Sound.play('select'); open('settings'); } },
    ].map((c, i) => ({ ...c, board: true, x: x + [0, 3, -2, 2][i], y: top + i * 20, w, h }));
    const scene = [...Life.controls(), ...village.map((v, i) => ({ id: 'light' + i, label: `Light the ${BUILDINGS[i].name}`, pressed: () => lit[i].on, click: () => setLight(i, !lit[i].on), place: () => onScreen(v.x, v.y, v.w, v.h, v.base) })),
      { id: 'tree', label: 'Light the Christmas tree', pressed: () => lit[TREE].on, click: () => setLight(TREE, !lit[TREE].on), place: () => onScreen(L.village - 18, L.treeBase - 78, 36, 66, L.treeBase) },
      { id: 'lamp', label: 'Light the street lamp', pressed: () => lit[LAMP].on, click: () => setLight(LAMP, !lit[LAMP].on), place: () => onScreen(L.lamp[0] - 5, L.lamp[1] - 36, 12, 36, L.lamp[1]) },
      { id: 'cat', label: 'Pet the cat', click: () => { happyUntil = now + 1.8; Sound.play('meow'); if (++pets % 3 === 0) Surprises.start('kitten'); }, x: L.signX + 21, y: L.signBase - 15, w: 18, h: 17 }];
    const wide = textWidth(CREDIT.by) + 21 + (L.wide ? textWidth('GitHub') + 4 : 0);      // a narrow screen has room for the GitHub cat only
    const credit = { id: 'credit', label: `${CREDIT.by}. Open GitHub in a new tab`, href: CREDIT.href, nav: true, x: L.wide ? W - wide - 4 : (W - wide) >> 1, y: H - 16, w: wide, h: 14 };
    return [...sign, credit, ...scene.map(c => c.place ? seen(c) : c)];
  }
  if (!PANELS[screen]) return SOLO[screen] ? SOLO[screen].controls() : screen === 'calendar' ? Advent.controls() : Game.controls();
  const { rows = () => [], buttons } = PANELS[screen], list = rows(), lines = linesOf(screen);
  const h = 29 + list.length * 18 + lines.length * 11 + buttons.length * 21, x = (W - PANEL_W) >> 1, y = (H - h) >> 1, first = y + 24 + lines.length * 11;
  L.panel = { x, y, w: PANEL_W, h };
  return [...list.map((r, i) => ({ ...r, row: true, x: x + 8, y: first + i * 18, w: PANEL_W - 16, h: 16 })),
    ...buttons.map((c, i) => ({ ...c, board: true, x: x + 34, y: first + 5 + list.length * 18 + i * 21, w: PANEL_W - 68, h: 16 }))];
}
// The games in the first person draw the whole screen themselves. Each has a screen of its own name, and panels name + ask, pause, over.
const SOLO = { dread: Dread, dash: Dash, express: Express }, solo = () => Object.values(SOLO).find(x => x.on);
function leaveRail(id) {                                   // back to the platform, or to the calendar door it was opened from
  SOLO[id].leave(); if (Game.active) return open('village');
  const extra = Advent.played(id); if (extra) Game.bank(extra); Advent.arrive(extra); open('calendar', id);
}
const railPanels = (id, title, lines, levels, over) => ({
  [id + 'ask']: { title, lines, get buttons() { return [...levels.map((l, i) => ({ id: 'level' + i, label: l.name, click: () => { Sound.play('select'); SOLO[id].start(i); } })), { id: 'back', label: 'Not now', click: closePanel }]; } },
  [id + 'pause']: { title: over, buttons: [{ id: 'resume', label: 'Keep going', click: closePanel }, { id: 'settings', label: 'Settings', click: () => { Sound.play('select'); open('settings'); } }, { id: 'leave', label: 'Give up', click: () => { Sound.play('select'); leaveRail(id); } }] },
  [id + 'over']: { get title() { return SOLO[id].result.title; }, lines: () => SOLO[id].result.lines, buttons: [{ id: 'again', label: 'Again!', click: () => { Sound.play('select'); SOLO[id].start(); } }, { id: 'home', label: 'Done', click: closePanel }] },
});
const goHomeAwake = () => { Dread.leave(); Advent.played('dread'); Advent.arrive(); open('calendar', 'dread'); };
const back = { id: 'back', label: 'Back', click: closePanel };
const linesOf = name => { const { lines = [] } = PANELS[name]; return typeof lines === 'function' ? lines() : lines; };
const PANELS = {
  settings: { title: 'Settings', buttons: [back], rows() {
    const rows = [
      { id: 'song', label: 'Song', value: () => Sound.song, click: () => Sound.nextSong() },
      { id: 'music', label: 'Music', range: 'music' }, { id: 'sound', label: 'Sounds', range: 'sound' },
      toggle('calm', 'Less motion', () => settings.calm, () => { settings.calm = !settings.calm; applySettings(); }),
    ];
    if (document.fullscreenEnabled) rows.push(toggle('full', 'Full screen', () => !!document.fullscreenElement,
      () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }));
    return rows;
  } },
  restart: { title: 'New Game', lines: ['You already have a village.', 'Starting again replaces it.'], buttons: [
    { id: 'keep', label: 'Keep my village', click: closePanel }, { id: 'again', label: 'Start again', click: () => { Sound.play('select'); Game.begin(); } }] },
  shop: { title: 'Toy workshop', lines: () => Game.ware ? [`A ${Game.ware.name}: ${Game.ware.price} bells.`, `You have ${Game.state.bells}.`] : [], get buttons() {
    if (!Game.ware) return [];
    const poor = Game.state.bells < Game.ware.price;
    return [{ id: 'buy', label: `Buy the ${Game.ware.short}`, disabled: poor, note: poor ? 'not enough bells yet' : '', click: () => Game.buy() }, { id: 'back', label: 'Not now', click: closePanel }];
  } },
  midnight: { title: 'One minute to midnight', lines: ['The snowmen look closer', 'than they did before.'], buttons: [
    { id: 'stay', label: 'Stay up', click: () => { Sound.play('select'); Game.midnight(); } }, { id: 'back', label: 'Not tonight', click: closePanel }] },
  dreadask: { title: 'He Sees You', lines: ['He only sees you when you', 'are AWAKE. Shut your eyes', 'and you can see sounds.', 'Very scary. Best in the dark.'], buttons: [
    { id: 'brave', label: "I'm not scared", click: () => { Sound.play('select'); Dread.start(); } }, { id: 'back', label: 'I am scared', click: closePanel }] },
  dreadpause: { title: 'Holding your breath', buttons: [{ id: 'resume', label: 'Keep going', click: closePanel }, { id: 'settings', label: 'Settings', click: () => { Sound.play('select'); open('settings'); } }, { id: 'leave', label: 'Give up', click: () => { Sound.play('select'); goHomeAwake(); } }] },
  dreadover: { get title() { return Dread.result.title; }, lines: () => Dread.result.lines, buttons: [{ id: 'again', label: 'Again!', click: () => { Sound.play('select'); Dread.start(); } }, { id: 'home', label: 'Go home', click: closePanel }] },
  ...railPanels('dash', 'Mind the Trains', ['Hop over every line to the', 'far platform. Trains do not', 'stop. Santa does.'], Dash.LEVELS, 'Standing very still'),
  ...railPanels('express', 'The Pole Express', ['In every wagon sits one', 'snowman dressed as a person.', 'Find it. Melt it. Stop', 'the train.'], Express.LEVELS, 'Between two stations'),
  nightover: { get title() { return Night.result.title; }, lines: () => Night.result.lines, get buttons() {
    return [{ id: 'again', label: Night.result.won ? 'Next night' : 'Try again', click: () => { Sound.play('select'); Game.midnight(Night.result.won ? Night.n + 1 : 1); } }, { id: 'home', label: 'Go home', click: closePanel }];
  } },
  menu: { title: 'Paused', get buttons() { return Night.on || Game.visiting ? [{ id: 'resume', label: 'Keep going', click: closePanel }, { id: 'settings', label: 'Settings', click: () => { Sound.play('select'); open('settings'); } }, { id: 'leave', label: 'Give up', click: () => { Sound.play('select'); Game.leave(); } }] : [
    { id: 'resume', label: 'Keep playing', click: closePanel }, { id: 'map', label: 'Map', click: () => Game.openMap() },
    { id: 'settings', label: 'Settings', click: () => { Sound.play('select'); open('settings'); } }, { id: 'leave', label: 'Save and leave', click: () => { Sound.play('select'); Game.leave(); } }]; } },
};
function closePanel() {
  const from = screen; Sound.play('select');
  if (from === 'nightover') Game.goHome();
  else if (from === 'dreadpause') open('dread');
  else if (from === 'dreadover') goHomeAwake();
  else if (from === 'dreadask') open('calendar', 'dread');
  else if (from === 'settings' && solo()) open(solo() === Dread ? 'dreadpause' : solo().screen + 'pause', 'settings');
  else if (/^(dash|express)/.test(from)) { const [, id, kind] = from.match(/^(dash|express)(.+)/); if (kind === 'pause') open(id); else if (kind === 'over') leaveRail(id); else if (Game.active) open('village'); else open('calendar', id); }
  else if (['menu', 'shop', 'midnight'].includes(from)) open('village');
  else open(from === 'settings' && Game.active ? 'menu' : 'title', from === 'settings' ? 'settings' : 'new');
}

function buildControls() {
  const focused = controls.find(c => c.el === document.activeElement)?.id;
  controls = describeControls();
  controlsEl.replaceChildren(...controls.map(c => {
    const el = c.el = document.createElement(c.range ? 'input' : c.href ? 'a' : 'button');
    if (c.range) {
      Object.assign(el, { type: 'range', min: 0, max: 5, step: 1, value: settings[c.range] });
      el.setAttribute('aria-label', c.label);
      el.addEventListener('input', () => { settings[c.range] = +el.value; applySettings(); Sound.play('move'); });
    } else if (c.href) {
      Object.assign(el, { href: c.href, target: '_blank', rel: 'noopener', textContent: c.label });
    } else {
      el.type = 'button';
      el.textContent = c.label + (c.note ? `, ${c.note}` : '');
      if (c.disabled) el.setAttribute('aria-disabled', 'true');
      if (c.pressed) el.setAttribute('aria-pressed', c.pressed());
      el.addEventListener('click', () => { c.click(); });
    }
    if (c.hold) el.style.touchAction = 'none';                 // a thumb rests here: the page must not take it for a scroll
    // Sliders cover only their pips so a click lands on the value under the pointer.
    const box = c.range ? { x: c.x + 84, y: c.y, w: 64, h: c.h } : c;
    Object.assign(el.style, { left: box.x * css + 'px', top: box.y * css + 'px', width: box.w * css + 'px', height: box.h * css + 'px' });
    el.addEventListener('pointerenter', () => { c.hover = true; if (c.board && !c.disabled) Sound.play('move'); });
    el.addEventListener('pointerleave', () => { c.hover = false; });
    return el;
  }));
  if (focused) controls.find(c => c.id === focused)?.el.focus({ preventScroll: true });
}

// People walk in front of the buildings, so a click on a person counts for them, not the wall behind.
controlsEl.addEventListener('click', e => {
  if (e.detail && screen === 'title' && !controls.some(c => c.el === e.target && (c.board || c.href)) && Life.greet(e.clientX / css, e.clientY / css)) e.stopPropagation();
}, true);
canvas.addEventListener('mousedown', e => e.preventDefault());   // a click beside the buttons must not take the keyboard away from them
addEventListener('pointerdown', () => Sound.start());
addEventListener('keydown', e => {
  Sound.start();
  if (solo()?.key(e)) return;
  if (screen === 'calendar' && Advent.key(e)) return;
  if (Game.key(e)) return;
  if (e.key === 'Escape' && PANELS[screen]) return closePanel();
  const step = { ArrowDown: 1, ArrowUp: -1, ...(controls.some(c => c.range) ? {} : { ArrowRight: 1, ArrowLeft: -1 }) }[e.key];
  if (!step) return;
  const menu = controls.filter(c => (c.board || c.row || c.nav) && !c.disabled), at = menu.findIndex(c => c.el === document.activeElement);
  if (!menu.length) return;                                   // someone is talking: nothing to move between
  e.preventDefault();
  menu[at < 0 ? (step > 0 ? 0 : menu.length - 1) : (at + step + menu.length) % menu.length].el.focus();
  Sound.play('move');
});

/* ---------- drawing ---------- */
const flakes = Array.from({ length: 260 }, (_, i) => ({ x: noise(i, 11), y: noise(i, 12), depth: i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0, phase: noise(i, 13) * 6 }));
function snowfall(time, driftX = 0, driftY = 0) {             // drift keeps the flakes still while the camera moves
  const wrap = (v, size) => ((v % size) + size) % size;
  const count = Math.min(flakes.length, Math.round(W * H / 420));
  for (let i = 0; i < count; i++) {
    const f = flakes[i], speed = [9, 15, 24][f.depth];
    const y = wrap(f.y * H + time * speed + stage.gustY + driftY, H + 4) - 2;
    const x = wrap(f.x * W - time * speed * .35 + stage.gustX * (1 + f.depth * .4) + Math.sin(time * .8 + f.phase) * 4 + driftX, W);
    rect(g, x, y, f.depth === 2 ? 2 : 1, f.depth === 2 ? 2 : 1, ['#7f9fc6', '#c3d9ec', '#f2f9ff'][f.depth]);
  }
}
const isHot = c => c.hover || (c.el === document.activeElement && c.el.matches(':focus-visible'));
function drawBoard(c) { board(g, c.x + (isHot(c) && !c.disabled ? 2 : 0) + (screen === 'title' ? Math.round(stage.swing * (1 + c.y % 3 * .3)) : 0), c.y, c.w, c.h, c.label, { hot: isHot(c), disabled: c.disabled }); }

function drawCredit() {
  const c = controls.find(c => c.href), ink = isHot(c) ? '#ffe27d' : '#f2f9ff', y = c.y + 4, cat = c.x + 5 + textWidth(CREDIT.by) + 5;
  g.fillStyle = 'rgba(20,16,40,.72)'; g.fillRect(c.x, c.y, c.w, c.h);
  text(g, CREDIT.by, c.x + 5, y, ink);
  CREDIT.mark.forEach((row, j) => [...row].forEach((dot, i) => { if (dot === '#') rect(g, cat + i, c.y + 2 + j, 1, 1, ink); }));
  if (L.wide) text(g, 'GitHub', cat + 13, y, ink);
  if (isHot(c)) rect(g, c.x + 5, c.y + c.h - 2, c.w - 10, 1, ink);
}
function drawTitle(time) {
  const bob = settings.calm ? 0 : Math.round(Math.sin(time * 1.1));
  const lx = L.signX - (logo.canvas.width >> 1), ly = L.logoY + bob;
  g.drawImage(logo.canvas, lx, ly);
  lanternLit(g, lx + logo.lantern[0], ly + logo.lantern[1], time);

  const x = L.signX, b = L.signBase;
  disc(g, x, b, 20, SNOW.shade, .2);
  rect(g, x - 4, b - 99, 8, 99, WOOD.line); rect(g, x - 3, b - 98, 6, 98, WOOD.dark); rect(g, x + 1, b - 98, 2, 98, WOOD.mid);
  rect(g, x - 5, b - 101, 10, 3, SNOW.hi);
  controls.filter(c => c.board).forEach(drawBoard);
  drawCredit();
  Life.drawRobin();
  disc(g, x, b + 1, 9, SNOW.light, .3); disc(g, x + 2, b, 6, SNOW.hi, .3);
  cat(g, x + 24, b, time, now < happyUntil);
  if (now < happyUntil) heart(g, x + 25, b - 20 - Math.round((1.8 - happyUntil + now) * 5));
}
function drawPanel() {
  g.fillStyle = 'rgba(8,12,34,.62)'; g.fillRect(0, 0, W, H);
  const { x, y, w, h } = L.panel, ink = '#4a2a2c';
  panel(g, x, y, w, h);
  const { title } = PANELS[screen], lines = linesOf(screen);
  textCentered(g, title, W / 2, y + 9, '#a8323f');
  lines.forEach((l, i) => textCentered(g, l, W / 2, y + 24 + i * 11, ink));
  for (const c of controls) {
    if (c.board) { drawBoard(c); continue; }
    if (isHot(c)) rect(g, c.x, c.y, c.w, c.h, '#e6c890');
    text(g, c.label, c.x + 5, c.y + 5, ink);
    if (c.value) { text(g, c.value(), c.x + 40, c.y + 5, '#a8323f'); text(g, '>', c.x + c.w - 9, c.y + 5, ink); }
    else if (c.range) for (let i = 0; i < 5; i++) {
      const px = c.x + 90 + i * 11;
      rect(g, px, c.y + 3, 9, 10, WOOD.line); rect(g, px + 1, c.y + 4, 7, 8, i < settings[c.range] ? '#ffb347' : '#b99b78');
      if (i < settings[c.range]) rect(g, px + 1, c.y + 4, 7, 3, '#ffdc86');
    } else {
      const on = c.pressed(), px = c.x + 90;
      rect(g, px, c.y + 3, 20, 10, WOOD.line); rect(g, px + 1, c.y + 4, 18, 8, on ? '#4f9a62' : '#b99b78');
      rect(g, px + (on ? 11 : 1), c.y + 4, 8, 8, '#fff3dc');
      text(g, on ? 'On' : 'Off', px + 26, c.y + 5, ink);
    }
  }
}

const treeSheet = {};
function drawTree(time) {
  const { treeDy, treeRising, power } = stage, x = L.village - 30, top = L.treeBase - TREE_H + treeDy, level = lit[TREE].level * power;
  const tall = treeRising ? L.treeBase - top + 8 : TREE_H + 12;     // hidden until it clears the snow
  if (tall > 0) View.live(treeSheet, [x, top - 8, 60, tall], L.treeBase, () => {
    g.drawImage(layers.tree, x, top); g.save(); g.translate(x, top); treeLit(g, 30, TREE_H, L.treeLights, level, time); glow(g, 30, 0, 20, '#ffc65c', level * .5); g.restore();
    if (Math.abs(treeDy) < 8) glow(g, L.village, L.treeBase + 3, 42, '#d9772e', level * .3, .25);
  });
}

function drawSparks() {                                   // foot: the ground line a spark is above; without one it is simply on the screen
  const dt = frameTime;
  for (let i = sparks.length; i--;) {
    const s = sparks[i]; s.life -= dt; s.vy += s.grav * dt;
    s.vx *= Math.exp(-s.drag * dt); s.vy *= Math.exp(-s.drag * dt); s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    const [x, y] = s.foot === undefined ? [s.x, s.y] : [View.X(s.x, s.foot), View.Y(s.foot, s.foot - s.y)];
    if (s.note) { note(g, Math.round(x + Math.sin(s.life * 5) * 2), Math.round(y), s.c); continue; }
    if (s.trail) sparks.push({ x: s.x, y: s.y, foot: s.foot, vx: 0, vy: 0, drag: 0, grav: 3, life: .5, c: '#ffe98f' });
    if (s.life < .4 && Math.random() < .4) continue;                // burn out with a flicker
    rect(g, x, y, s.size || 1, s.size || 1, s.c || (s.life > .6 ? '#fff0a8' : '#ff9a3c'));
  }
}

let last = performance.now(), calmed = false;
// If frames keep coming late, draw fewer real pixels instead of stuttering. Never below 2, where the finer art still shows.
// The least time between two pictures. A machine that cannot keep up 60 a second is asked for a steady 30 instead, and so are the
// 3D games: same look, half the work, and a laptop that stays cool.
let rest = 13;
const pacing = { late: 0, seen: 0 };
function easeOff(gap) {
  if (gap <= 0 || gap > 150 || document.hidden) { pacing.late = pacing.seen = 0; return; }        // a hidden or just opened page says nothing about speed
  pacing.seen++; if (gap > (rest > 20 ? 45 : 24)) pacing.late++;
  if (pacing.seen < 150) return;
  const slow = pacing.late > 75; pacing.late = pacing.seen = 0;
  if (!slow) return; if (rest < 20) rest = 30; else if (Q > 2) { sharpest = Q - 1; layout(); }
}
function frame(ms) {
  if (last && ms - last < (solo() ? 30 : rest) && ms >= last) { requestAnimationFrame(frame); return; }
  const dt = Math.max(0, Math.min(.1, (ms - last) / 1000));   // the first frame can be stamped before the page's own clock
  if (last && !solo()) easeOff(ms - last);
  last = ms; now += dt;
  if (!settings.calm) sceneTime += dt;
  if (settings.calm) Life.lightsAt(44).forEach((on, i) => { if (!calmed) lit[i].on = on; });
  calmed = settings.calm;
  for (const c of controls) if (c.value) c.el.setAttribute('aria-label', `Song: ${c.value()}. Play the next one`);
  for (const c of controls) if (c.pressed) { const v = String(c.pressed()); if (c.el.getAttribute('aria-pressed') !== v) c.el.setAttribute('aria-pressed', v); }

  frameTime = dt;
  if (solo()) solo().frame(dt); else if (Game.active) Game.frame(dt, sceneTime); else drawTitleScene(dt);
  if (PANELS[screen]) drawPanel();
  requestAnimationFrame(frame);
}
let frameTime = 0;
function drawTitleScene(dt) {
  Life.update(dt);
  updateLights(dt);
  Surprises.update(dt);
  g.save();
  if (stage.shake) g.translate(Math.round((Math.random() * 2 - 1) * stage.shake), Math.round((Math.random() * 2 - 1) * stage.shake));
  aimCamera();
  g.drawImage(layers.sky, 0, 0);
  Surprises.drawSky(sceneTime);
  for (const [x, y, n] of L.stars) if (Math.sin(sceneTime * (1 + n) + n * 40) > -.7) rect(g, x, y, 1, 1, n > .7 ? '#fff6d8' : '#8fb0d6');
  const fly = sceneTime % 34 - 10;
  if (fly > 0 && fly < 16 && Surprises.kind !== 'santa') sleigh(g, -45 + fly / 16 * (W + 90), L.moon[1] + 4 - Math.sin(fly / 16 * Math.PI) * 8, sceneTime);
  Surprises.drawBehindMountains();
  g.drawImage(layers.land, 0, 0);
  View.drawGround(layers.ground, layers.left, layers.back, layers.back, null);
  Life.drawPrints();
  Surprises.drawOverMountains();
  Life.draw();
  if (stage.power < 1) { g.fillStyle = `rgba(6,9,30,${(1 - stage.power) * .5})`; g.fillRect(-2, -2, W + 4, H + 4); }
  drawSparks();
  Life.drawFront();
  Surprises.drawFront();
  // In the snow globe the snow stays behind the glass; otherwise it falls in front of the sign too.
  if (Surprises.kind === 'globe') { snowfall(sceneTime); Surprises.drawGlobe(); }
  if (screen === 'title') drawTitle(sceneTime);
  if (screen === 'calendar') { g.restore(); Advent.draw(sceneTime); return; }
  if (Surprises.kind !== 'globe') snowfall(sceneTime);
  g.restore();
}

applySettings();
layout();
Life.listen();
Game.listen();
Sound.start();
addEventListener('resize', layout);
requestAnimationFrame(frame);

'use strict';
// The map: a model of the place you are in, and of the valley beyond it. What you can pick comes from PLACES and REGIONS.
const MapView = (() => {
  const INK = '#4a2a2c', RED = '#a8323f';
  const VALLEY = [540, 400], AROUND = 170;               // the valley model, and the spare snow around it
  let tab = 'here', picked = null, shots = {}, snow;      // shots: the model of each tab, photographed when the map opens

  // The valley as a model on snow. Each region adds what stands there: add(y, x, top, w, h, paint, more).
  const REGION_ART = {
    hollow(x, y, { add }) {
      for (const d of BUILDINGS) {
        const at = x + d.dx, base = y + d.dy; let v;
        const o = add(base, at - 10, base - d.h - 9, d.w + 20, d.h + 12, p => { v = d.draw(p, at, base); });
        Object.assign(o, { artX: o.x, artTop: o.top, house: { ...v, x: at, y: base - d.h, w: d.w, h: d.h, base }, level: () => 1, glow: level => buildingLit(g, o.house, level) });
      }
      let lights; const top = y + 6 - TREE_H, o = add(y + 6, x - 30, top, 60, TREE_H + 2, p => { p.save(); p.translate(x - 30, top); lights = bigTree(p, 30, TREE_H); p.restore(); });
      Object.assign(o, { still: false, draw: () => { g.drawImage(o.art, o.x, o.top); g.save(); g.translate(o.x, o.top); treeLit(g, 30, TREE_H, lights, 1, 0); glow(g, 30, 0, 20, '#ffc65c', .6); g.restore(); } });
    },
    woods(x, y, { fir }) { for (let i = 0; i < 46; i++) fir(x + (noise(i, 81) - .5) * 170, y - 22 + noise(i, 82) * 44, 40 + noise(i, 83) * 22); },
    caves(x, y, { add }) {
      add(y - 10, x - 90, y - 100, 170, 96, p => { mountain(p, x - 34, y - 78, y - 6, .8); mountain(p, x + 22, y - 96, y - 6, .8); });
      add(y + 4, x - 40, y - 40, 80, 48, p => { mountain(p, x, y - 38, y + 5, 1.1); disc(p, x, y - 1, 13, WOOD.line); disc(p, x, y, 11, '#1d1a38'); rect(p, x - 15, y + 4, 31, 5, SNOW.mid); GEM_HUES.forEach((hue, i) => shards(p, x - 7 + i * 7, y + 5, [[0, 9 + i % 2 * 4, 4]], hue)); });
    },
    station(x, y, { add, f, at }) {
      for (let i = -150; i <= 150; i += 9) rect(f, ...at(x + i, y + 4), 4, 9, WOOD.dark);
      for (const dy of [6, 11]) rect(f, ...at(x - 154, y + dy), 312, 1, '#9fb0d0');
      const o = add(y + 10, x - 50, y - 34, 104, 46, p => {
        p.save(); p.translate(x, y); p.scale(2, 2);
        rect(p, -23, -6, 15, 9, '#7c2740'); rect(p, -22, -4, 13, 6, '#a8323f'); for (const i of [-20, -15]) rect(p, i, -3, 3, 3, '#ffd86b'); rect(p, -23, -7, 15, 1, SNOW.hi);
        rect(p, -6, -9, 10, 12, '#26314f'); rect(p, -4, -6, 5, 4, '#ffd86b'); rect(p, -7, -10, 12, 1, SNOW.hi); rect(p, 4, -4, 12, 7, '#a8323f'); rect(p, 4, -5, 12, 1, SNOW.hi); rect(p, 12, -10, 3, 5, '#26314f'); rect(p, 11, -11, 5, 1, SNOW.hi);
        for (const i of [-19, -12, -3, 2, 7, 13]) disc(p, i, 3, 2, WOOD.line); p.restore();
      });
      o.deep = 14;
    },
    lake(x, y, { f, at }) {
      const [a, b] = at(x, y); disc(f, a, b, 62, SNOW.hi, .56); disc(f, a, b, 58, '#4f83b8', .55); disc(f, a, b + 1, 53, '#6fa6d2', .55);
      for (const [dx, dy, w] of [[-34, -9, 24], [6, -14, 30], [-12, 4, 40], [14, 14, 18], [-30, 17, 16]]) rect(f, a + dx, b + dy, w, 1, '#c9e3f2');
    },
  };
  const spots = r => [r.at[0] * VALLEY[0], r.at[1] * VALLEY[1]].map(Math.round);
  function paintValley() {
    const size = [VALLEY[0] + AROUND * 2, VALLEY[1] + 100];
    if (!snow) { snow = sketch(...size); groundSnow(snow.getContext('2d'), ...size, -8, 1600); }
    const floor = sketch(...size), f = floor.getContext('2d'), objects = [], taken = []; f.drawImage(snow, 0, 0);
    const at = (x, y) => [Math.round(x) + AROUND, Math.round(y)];                                    // a spot in the valley, on the picture of the ground
    const add = (y, x, top, w, h, paint) => { const art = sketch(w, h), p = art.getContext('2d'); p.translate(-x, -top); paint(p); const o = { y, x, top, w, h, art, still: true }; objects.push(o); return o; };
    const fir = (x, y, h) => { x = Math.round(x); y = Math.round(y); h = Math.round(h); add(y, x - 20, y - h, 40, h + 3, p => pine(p, x, y, h, PINE_NEAR, SNOW.mid)); };
    const [hx, hy] = spots(REGIONS[0]);
    for (const r of REGIONS) if (r.exit) {                // trails: trodden where you can go, only marked out where you cannot yet
      const [x, y] = spots(r), n = Math.round(Math.hypot(x - hx, y - hy) / 3), open = Game.isOpen(r);
      for (let i = 0; i < n; i++) { const a = hx + (x - hx) * i / n + Math.sin(i * .13) * 6, b = hy + (y - hy) * i / n + Math.sin(i * .1) * 5; taken.push([a, b, 16]); if (open || i % 5 < 2) { disc(f, ...at(a, b), 5, open ? SNOW.shade : SNOW.deep, .5); if (open && i % 3 === 0) rect(f, ...at(a - 3 + i % 5, b), 3, 1, SNOW.deep); } }
    }
    for (const r of REGIONS) { const [x, y] = spots(r); taken.push([x, y, r.id === 'hollow' ? 118 : 76]); REGION_ART[r.id]?.(x, y, { add, fir, f, at }); }
    for (let i = 0; i < 520; i++) { const x = noise(i, 60) * (VALLEY[0] + 300) - 150, y = 4 + noise(i, 61) * (VALLEY[1] + 40), edge = Math.min(x, VALLEY[0] - x) < 6 || y < 26; if ((edge || i % 3 === 0) && taken.every(([a, b, r]) => Math.hypot(a - x, (b - y) * 1.5) > r)) fir(x, y, 24 + noise(i, 62) * 20); }
    layShadows(floor, objects, -AROUND, 0);
    View.drawGround(floor, -AROUND, 0, 0);
    objects.sort((a, b) => a.y - b.y).forEach(o => View.object(o, null, 0));
  }
  function paintArea() {                                 // the very place you are walking in, from high above
    View.drawGround(); if (World.indoors) Church.walls();
    for (const o of World.objects) if (!o.overhead && View.sees(o)) View.object(o, Game.levels, 0);
  }

  function box() {
    const wide = W > H, w = Math.min(W - 22, 400), ratio = wide ? .57 : .8, mw = Math.round(wide ? Math.min(w - 104, (H - 48) / ratio) : w - 8), mh = Math.round(mw * ratio);
    const all = wide ? mw + 104 : w, h = wide ? mh + 26 : Math.min(H - 40, mh + 114), x = (W - all) >> 1, y = (H - h) >> 1, map = { x: x + 4, y: y + 22, w: mw, h: mh };
    return { x, y, w: all, h, map, info: wide ? { x: map.x + mw + 6, y: y + 24, w: 88, bottom: y + h - 6 } : { x: x + 6, y: map.y + mh + 6, w: w - 12, bottom: y + h - 6 } };
  }
  // The model is seen whole: its front edge fills the window, and `room` is left above it for mountains and sky.
  function aim(m) {
    const [w, h] = tab === 'here' ? [World.WIDTH, World.HEIGHT] : VALLEY, far = h * 1.6, y = h * .55, room = World.roofed && tab === 'here' ? 10 : 80, near = 1 / (1 + (y - h + 14) / far), back = 1 / (1 + (y + 20) / far);
    const wide = (w - 60) * near, zoom = m.w / wide, tall = m.h / zoom, slant = (tall - room) / (far * (near - back));
    View.shoot({ x: w / 2, y, sx: wide / 2, sy: tall - slant * far * (near - 1), depth: far, slant });
    return zoom;
  }
  const seen = p => Game.state.seen.includes(p.id);
  const entries = () => tab === 'here' ? PLACES.filter(p => p.area === World.id) : REGIONS;
  const inMap = ([x, y], m) => { const zoom = aim(m); return [Math.round(m.x + View.X(x, y) * zoom), Math.round(m.y + View.Y(y) * zoom)]; };
  const spot = (e, m) => inMap(tab === 'here' ? e.spot : spots(e), m);
  const nameOf = e => tab === 'here' && !seen(e) ? 'Somewhere new' : e.name;
  const canGo = () => picked && (tab === 'here' ? seen(picked) : Game.isOpen(picked) && World.has(picked.id) && picked.id !== World.id);

  function model(m) {
    const key = `${tab} ${m.w} ${m.h} ${Q}`, zoom = aim(m);
    return shots[key] ||= View.picture(m.w, m.h, zoom, tab === 'here' ? paintArea : paintValley);
  }
  function pin(x, y, c) { rect(g, x - 3, y - 11, 7, 7, WOOD.line); rect(g, x - 2, y - 12, 5, 9, WOOD.line); rect(g, x - 2, y - 11, 5, 7, c); rect(g, x - 1, y - 10, 2, 2, '#fffaf0'); rect(g, x, y - 4, 1, 4, WOOD.line); }
  function cloud(x, y) {                                 // over what you have not found yet
    const drift = settings.calm ? 0 : Math.round(Math.sin(now * .7 + x)); x += drift;
    for (const [dx, dy, r, c] of [[-9, 0, 6, SNOW.mid], [9, 0, 6, SNOW.mid], [0, -2, 9, SNOW.mid], [-8, -1, 5, SNOW.light], [8, -1, 5, SNOW.light], [0, -4, 8, SNOW.hi]]) disc(g, x + dx, y - 6 + dy, r, c, .75);
    textCentered(g, '?', x + .5, y - 13, INK);
  }
  function lock(x, y) { rect(g, x - 1, y - 1, 9, 8, WOOD.line); rect(g, x, y, 7, 6, '#ffd86b'); rect(g, x + 1, y - 4, 5, 1, WOOD.line); rect(g, x, y - 3, 2, 3, WOOD.line); rect(g, x + 5, y - 3, 2, 3, WOOD.line); rect(g, x + 3, y + 2, 1, 2, WOOD.line); }
  function tag(s, x, y, m) { const w = textWidth(s) + 7; x = Math.max(m.x + 2, Math.min(m.x + m.w - w - 2, x - (w >> 1))); y = Math.max(m.y + 2, y); rect(g, x - 1, y - 1, w + 2, 13, WOOD.line); rect(g, x, y, w, 11, '#fffaf0'); text(g, s, x + 4, y + 2, RED); }
  function youAreHere(x, y) { sprite(g, ['...ooo...', '..owwwo..', '.oggggo..', 'oggggggo.', 'owwwwwwo.', 'offkfkfo.', 'offffffo.', '.oooooo..', '...oo....'], { o: WOOD.line, w: '#fffaf0', g: '#3f9a6a', f: '#f0c4a0', k: WOOD.line }, x - 4, y - 8); }
  function draw() {
    const b = box(), m = b.map;
    g.fillStyle = 'rgba(8,12,34,.62)'; g.fillRect(0, 0, W, H);
    panel(g, b.x, b.y, b.w, b.h);
    rect(g, m.x - 1, m.y - 1, m.w + 2, m.h + 2, WOOD.line);
    g.save(); g.beginPath(); g.rect(m.x, m.y, m.w, m.h); g.clip();
    g.drawImage(model(m), m.x, m.y, m.w, m.h);
    if (!settings.calm && !(World.roofed && tab === 'here')) for (let i = 0; i < 34; i++) rect(g, m.x + (noise(i, 1) * m.w + now * -3 + m.w * 99) % m.w, m.y + (noise(i, 2) * m.h + now * (5 + i % 4 * 2)) % m.h, 1, 1, i % 3 ? '#c3d9ec' : '#f2f9ff');
    const blink = settings.calm || now % 1 < .7, hot = controls.find(c => c.entry && isHot(c))?.entry || picked;
    for (const e of [...entries()].sort((a, b) => (a.spot || a.at)[1] - (b.spot || b.at)[1])) {
      const [x, y] = spot(e, m);
      if (tab === 'valley') { if (!Game.isOpen(e)) lock(x - 3, y + 9); } else if (seen(e)) pin(x, y, e === hot ? '#ffd86b' : '#e8483f'); else cloud(x, y);
    }
    for (const c of controls) if (c.entry && (c.entry === picked || isHot(c))) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = c.x + dx * (c.w - 1), y = c.y + dy * (c.h - 1); rect(g, dx ? x - 4 : x, y, 5, 1, '#ffd86b'); rect(g, x, dy ? y - 4 : y, 1, 5, '#ffd86b'); }
    if (tab === 'here') {
      const goal = Game.questSpot();
      if (goal) { const [x, y] = inMap(goal, m); sprite(g, ['..o..', '.oyo.', 'oyyyo', '.oyo.', '..o..'], { o: WOOD.line, y: '#ffd86b' }, x - 2, y - 21 + (settings.calm ? 0 : Math.round(Math.sin(now * 5)))); }
      if (blink) youAreHere(...inMap([Game.me.x, Game.me.y], m));
    } else if (blink) { const [x, y] = spot(regionOf(World.id), m); youAreHere(x, y + 6); }
    if (hot) { const c = controls.find(c => c.entry === hot); if (c) tag(nameOf(hot), c.x + (c.w >> 1), c.y - 13, m); }
    g.restore();
    const i = b.info;
    let y = i.y;
    const lines = (s, c) => { for (const l of wrapText(s, i.w)) { text(g, l, i.x, y, c); y += 9; } };
    if (picked) { lines(nameOf(picked), RED); y += 3; lines(tab === 'valley' ? Game.aboutRegion(picked) : !seen(picked) ? 'You have not been here yet. Follow the paths and take a look.' : picked.about, INK); }
    else lines(tab === 'here' ? 'Pick a place to hop there.' : 'The valley around the Hollow. Pick a place to read about it.', INK);
    controls.filter(c => c.board).forEach(c => { drawBoard(c); if (c.tab === tab) rect(g, c.x + 3, c.y + c.h - 2, c.w - 6, 1, '#ffd86b'); });
  }
  function controlsFor() {
    const b = box(), pick = e => () => { picked = e; Sound.play('move'); buildControls(); };
    const tabs = [['here', { hollow: 'Village', woods: 'Woods', caves: 'Caves', station: 'Station', church: 'Church' }[World.id], 48], ['valley', 'Valley', 42]].map(([id, label, w], i) => ({ id, tab: id, label, board: true, pressed: () => tab === id, x: b.x + 4 + i * 53, y: b.y + 3, w, h: 14, click: () => { tab = id; picked = null; Sound.play('select'); buildControls(); } }));
    const list = [...tabs, { id: 'close', label: 'Close', board: true, x: b.x + b.w - 41, y: b.y + 3, w: 37, h: 14, click: Game.closeMap }];
    for (const e of entries()) { const [x, y] = spot(e, b.map), big = tab === 'valley', half = W > H ? 10 : 8; list.push({ id: e.id, entry: e, nav: true, label: nameOf(e), x: x - (big ? 22 : half), y: y - (big ? 22 : 16), w: big ? 45 : half * 2 + 1, h: big ? 30 : 19, click: pick(e) }); }
    if (canGo()) list.push({ id: 'go', label: 'Go there', board: true, x: b.info.x, y: b.info.bottom - 16, w: Math.min(b.info.w, 92), h: 15, click: () => tab === 'here' ? Game.goTo(picked) : Game.travel(picked.id) });
    return list;
  }
  return { draw, controls: controlsFor, reset() { tab = 'here'; picked = null; shots = {}; } };
})();

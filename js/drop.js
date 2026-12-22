'use strict';
// Gift drop: you fly the sleigh over the roofs, and one button lets go of a present.
// Every house wants one, down the chimney. A house with a red cross wants to be left alone. Later on some of them get up and walk.
const Drop = (() => {
  const HEARTS = 3, FALL = 300, PUSH = .34, KINDS = ['home', 'granny', 'ranger', 'post', 'workshop'], WRAPS = ['#d2433f', '#3f86a8', '#4fa36b', '#f0b03c'];
  let run, art = {}, scene = null;
  const sleighAt = () => [W > H ? Math.round(W * .2) : 34, Math.round(H * (W > H ? .26 : .3)) + (settings.calm ? 0 : Math.round(Math.sin(now * 1.6) * 3))];
  const ground = () => H - (W > H ? 16 : Math.round(H * .16));

  function start() {
    run = { x: 0, speed: 58, homes: [], next: W > H ? W * .75 : W, gifts: [], notes: [], met: 0, good: 0, combo: 0, bells: 0, hearts: HEARTS, ready: 0, slips: 0, shake: 0, done: false, record: false, shown: 0 };
    Sound.play('jingle');
  }
  function homeArt(id, lit) {                            // each house twice: asleep, and lit once it has its present
    const key = id + lit; if (art[key]) return art[key];
    const h = HOMES[id], c = sketch(h.w + 40, h.h + 34), p = c.getContext('2d'), v = h.draw(p, 20, h.h + 24);
    if (lit) { const was = g; g = p; homeLit({ ...v, x: 20, w: h.w, base: h.h + 24 }, 1, 3); g = was; } else { p.globalCompositeOperation = 'source-atop'; p.fillStyle = 'rgba(22,28,74,.34)'; p.fillRect(0, 0, c.width, c.height); }
    return art[key] = { c: settle(c), base: h.h + 24, w: h.w, hole: [v.smoke[0] - 20, h.h + 24 - v.smoke[1]] };
  }
  function addHome() {
    const n = run.met++; let id; do id = KINDS[Math.floor(Math.random() * KINDS.length)]; while (id === run.last); run.last = id;
    const no = n > 4 && !run.wasNo && Math.random() < .28; run.wasNo = no;
    run.homes.push({ id, x: run.next, no, walks: !no && n > 9 && Math.random() < .3, w: HOMES[id].w });
    run.next += HOMES[id].w + 62 + Math.random() * 70 + run.speed * .35;
  }
  const chimney = h => { const a = homeArt(h.id, false); return [h.x + a.hole[0], ground() - a.hole[1] - lift(h)]; };
  const lift = h => h.walks ? 9 + (settings.calm ? 0 : Math.abs(Math.sin(now * 7)) * 3) : 0;
  function shout(s, x, y, c = '#ffe27d') { run.notes.push({ s, x, y, c, at: now }); }
  function drop() {
    if (run.done || now < run.ready) return;
    const [x, y] = sleighAt(); run.ready = now + .38; run.shown++;
    run.gifts.push({ x: run.x + x - 9, y: y + 4, vx: run.speed * PUSH, vy: 0, c: WRAPS[run.shown % 4] }); Sound.play('pop');
  }
  function lose(s, h) {
    run.combo = 0; if (run.good || run.slips++ > 1) run.hearts--;                     // the first misses are free, until you know how
    run.shake = settings.calm ? 0 : .35; const [x, y] = chimney(h); shout(s, x, y - 12, '#ff9a9a'); Sound.play(run.hearts ? 'crunch' : 'powerdown');
    if (run.hearts > 0) return;
    run.done = true; run.record = Advent.best('drop', run.good); Game.finishEarly(run.bells); open('drop', 'again');
    document.getElementById('say').textContent = `You delivered ${run.good} presents`;
  }
  function update(dt) {
    run.notes = run.notes.filter(n => now - n.at < 1.3);
    if (run.done) return;
    run.speed = Math.min(150, run.speed + dt * 1.15); run.x += run.speed * (settings.calm ? .8 : 1) * dt; run.shake = Math.max(0, run.shake - dt);
    while (run.next < run.x + W + 60) addHome();
    const [sx] = sleighAt();
    for (const h of run.homes) {
      if (h.walks) { h.x += 26 * dt; if (!run.told && h.x < run.x + W * .8) { run.told = true; shout('That house is WALKING!', run.x + W / 2, H * .42, '#fff3dc'); Sound.play('meow'); } }
      if (h.fed || h.gone) continue;
      if (chimney(h)[0] < run.x + sx - 26 && !run.gifts.some(f => Math.abs(f.x - h.x - h.w / 2) < h.w)) { h.gone = true; if (h.no) { shout('Phew!', h.x + h.w / 2, ground() - 96, '#8ff0a8'); } else lose('Missed!', h); if (run.done) return; }
    }
    run.homes = run.homes.filter(h => h.x + h.w > run.x - 40);
    for (const f of run.gifts) {
      const was = f.y; f.vy += FALL * dt; f.y += f.vy * dt; f.x += f.vx * dt;
      for (const h of run.homes) {
        const [cx, cy] = chimney(h);
        if (was <= cy + 2 && f.y >= cy - 2 && Math.abs(f.x - cx) < 11) {
          f.hit = true; if (h.fed) { shout('Another one?!', cx, cy - 14); break; }
          h.fed = true; if (h.no) { lose('NO PRESENTS!', h); break; }
          run.good++; run.combo++; const pay = run.combo > 9 ? 3 : run.combo > 4 ? 2 : 1; run.bells += pay;
          Sound.play('chime', Math.min(8, run.combo - 1)); if (run.combo % 5 === 0) Sound.play('star');
          shout(run.combo % 5 ? ['Bullseye!', 'Ho ho!', 'Thank you!', 'Plop!'][run.good % 4] : `${run.combo} in a row!`, cx, cy - 14);
          if (!settings.calm) for (let i = 0; i < 16; i++) sparks.push({ x: cx - run.x, y: cy, vx: (Math.random() - .5) * 70, vy: -20 - Math.random() * 60, drag: 1.4, grav: 90, life: .5 + Math.random() * .4, c: BULBS[i % 4] });
          break;
        }
      }
      if (run.done) return;
      if (!f.hit && f.y > ground() - 3) { f.hit = true; run.combo = 0; Sound.play('crunch'); if (!settings.calm) for (let i = 0; i < 9; i++) sparks.push({ x: f.x - run.x, y: ground() - 4, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 40, drag: 1.5, grav: 170, life: .4, c: '#dcebf5' }); }
    }
    run.gifts = run.gifts.filter(f => !f.hit);
  }

  /* ---------- controls: everything drops ---------- */
  function quit() { Sound.play('select'); sparks.length = 0; if (!run.done && run.bells) Game.finishEarly(run.bells); open('village'); }
  function key(e) {
    if (e.code === 'Escape') { if (!e.repeat) quit(); return true; }
    if (run.done || !['Space', 'Enter', 'ArrowDown', 'KeyS', 'KeyE'].includes(e.code) || document.activeElement?.closest('#controls > button')?.textContent === 'Leave') return false;
    e.preventDefault(); if (!e.repeat) drop(); return true;
  }
  function listen() { canvas.addEventListener('pointerdown', e => { if (screen === 'drop' && e.button === 0) drop(); }); }
  const box = () => { const w = Math.min(W - 20, 190), h = 88; return { x: (W - w) >> 1, y: (H - h) >> 1, w, h }; };
  function boards() {
    if (!run.done) return [{ id: 'quit', label: 'Leave', board: true, x: W - 44, y: 8, w: 38, h: 14, click: quit }];
    const b = box(), y = b.y + b.h - 23;
    return [{ id: 'home', label: 'Land', board: true, x: (W >> 1) - 78, y, w: 74, h: 16, click: quit }, { id: 'again', label: 'Fly again', board: true, x: (W >> 1) + 4, y, w: 74, h: 16, click: () => { start(); open('drop'); } }];
  }

  /* ---------- drawing ---------- */
  function build() {
    const layer = (w, h) => sketch(w, h), gy = ground(), back = layer(W, H), b = back.getContext('2d'); sky(b, W, H, gy); moon(b, W - 74, 24);
    const far = layer(W * 2, H), f = far.getContext('2d'), near = layer(W * 2, H), n = near.getContext('2d');
    for (const [k, x] of Array.from({ length: Math.ceil(W / 60) }, (_, i) => [i, i * 60])) for (const wrap of [0, W, W * 2]) mountain(f, x + wrap + noise(k, 4) * 20, gy - 70 + Math.round(noise(k, 6) * 26), gy, 1.05);
    for (let x = 0; x < W; x += 6) for (const wrap of [0, W]) pine(n, x + wrap + noise(x) * 3, gy + 2, 16 + noise(x, 3) * 14, PINE_FAR);
    for (let x = 0; x < W; x += 21) for (const wrap of [0, W]) pine(n, x + wrap + noise(x, 8) * 6, gy + 4, 24 + noise(x, 9) * 14, PINE_NEAR, SNOW.mid);
    const snow = layer(W * 2, H - gy + 6), s = snow.getContext('2d'); groundSnow(s, W * 2, H - gy + 6, 2, 900);
    return scene = { back, far, near, snow, w: W, h: H };
  }
  const roll = (c, y, by) => { const x = Math.round((run.x * by % W) * Q) / Q; g.drawImage(c, -x, y); };
  function draw(time) {
    if (!scene || scene.w !== W || scene.h !== H) build();
    const gy = ground(), [sx, sy] = sleighAt(); g.save();
    if (run.shake > 0) g.translate(Math.round((Math.random() - .5) * run.shake * 14), Math.round((Math.random() - .5) * run.shake * 14));
    g.drawImage(scene.back, 0, 0); roll(scene.far, 0, .12); roll(scene.near, 0, .4); roll(scene.snow, gy - 5, 1);
    for (const h of run.homes) {
      const a = homeArt(h.id, !!h.fed && !h.no), x = h.x - run.x, y = gy - lift(h);
      disc(g, x + a.w / 2, gy, a.w * .55, '#33508a', .14);
      if (h.walks) for (const [k, dx] of [[0, .28], [1, .68]]) { const step = settings.calm ? 0 : Math.sin(now * 7 + k * Math.PI), fx = x + a.w * dx + step * 7, fy = gy - Math.max(0, Math.cos(now * 7 + k * Math.PI)) * 5; rect(g, x + a.w * dx, y - 3, 4, Math.max(2, fy - y + 2), WOOD.dark); rect(g, fx - 2, fy - 3, 11, 5, WOOD.line); rect(g, fx - 1, fy - 3, 9, 3, '#d2433f'); }
      g.drawImage(a.c, x - 20, y - a.base);
      const cx = x + a.hole[0], cy = y - a.hole[1];
      if (h.no) { rect(g, cx - 9, cy - 18, 17, 17, WOOD.line); rect(g, cx - 8, cy - 17, 15, 15, '#fffaf0'); for (let i = 0; i < 9; i++) { rect(g, cx - 5 + i, cy - 14 + i, 2, 2, '#d2433f'); rect(g, cx + 4 - i, cy - 14 + i, 2, 2, '#d2433f'); } }
      else if (!h.fed && !h.gone) { glow(g, cx, cy, 16, '#ffd86b', .5); sprite(g, ['ooooooo', '.oyyyo.', '..oyo..', '...o...'], { o: '#5b3128', y: '#ffd86b' }, cx - 3, cy - 10 + (settings.calm ? 0 : Math.round(Math.sin(time * 6) * 1.5))); }
      else if (h.fed) smoke(g, cx, cy + 4, 1, 1, time, h.w);
    }
    if (run.good < 5 && !run.done) {                     // where a present would land, for beginners
      for (let t = .1; t < 1.4; t += .1) { const y = sy + 4 + FALL * t * t / 2; if (y > gy - 88) break; rect(g, sx - 9 + run.speed * (PUSH - 1) * t, y, 2, 2, '#ffe27d'); }
    }
    for (const f of run.gifts) parachuteGift(g, Math.round(f.x - run.x), Math.round(f.y) + 4, f.c, false);
    santaSleigh(g, sx, sy, settings.calm ? 0 : time); drawSparks(); snowfall(time, -run.x * .5);
    for (const n of run.notes) textCentered(g, n.s, Math.max(40, Math.min(W - 40, n.x - run.x)), Math.round(n.y - (now - n.at) * 14), n.c);
    g.restore();
    const back = (x, y, w, h) => { g.fillStyle = 'rgba(20,16,40,.72)'; g.fillRect(x, y, w, h); }, score = String(run.good);
    back(5, 5, 20 + textWidth(score) + HEARTS * 8, 14); for (let i = 0; i < HEARTS; i++) { g.globalAlpha = i < run.hearts ? 1 : .2; heart(g, 9 + i * 8, 10); } g.globalAlpha = 1; text(g, score, 16 + HEARTS * 8, 9, '#ffe27d');
    if (!run.done && run.shown < 2) { const tip = 'Press SPACE or tap to drop!', w = textWidth(tip) + 14; back((W - w) >> 1, H - 24, w, 15); textCentered(g, tip, W / 2, H - 20, '#ffe27d'); }
    if (run.done) { const b = box(); g.fillStyle = 'rgba(8,12,34,.5)'; g.fillRect(0, 0, W, H); panel(g, b.x, b.y, b.w, b.h); textCentered(g, run.record ? 'New best flight!' : 'Out of presents!', W / 2, b.y + 9, '#a8323f'); textCentered(g, `Delivered: ${run.good}`, W / 2, b.y + 26, '#4a2a2c'); textCentered(g, `You earned ${run.bells} bells`, W / 2, b.y + 39, '#4a2a2c'); }
    controls.filter(c => c.board).forEach(drawBoard);
  }
  return { start, draw, update, key, controls: boards, listen, drop, get run() { return run; } };
})();

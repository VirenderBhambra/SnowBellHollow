'use strict';
// A shift at the cocoa stall. Nobody is ever turned away; quick, correct cups simply earn more bells.
const Cocoa = (() => {
  const DRINKS = [['Cocoa', '#7a4630', '#9a5d3f'], ['Vanilla', '#ecd6a4', '#fff0c8'], ['Mint', '#6fb98c', '#97d8ae']];
  const TOPPINGS = ['Mallow', 'Cream', 'Star'], CUSTOMERS = 6;
  const FACES = ['postie', 'kidA', 'granny', 'singerA', 'kidB', 'singerB', 'lamplighter'];
  const THANKS = ['Mmm, perfect!', 'So warm!', 'Just right!', 'Thank you!', 'Lovely!'];
  const RED_INK = '#a8323f';
  const FOOT = 200, REAR = FOOT - 78, GAP = 23;          // the stall stands at x 0, on the ground line FOOT; the forest begins at REAR
  let shift, scene;
  const aim = gy => View.shoot({ x: W / 2 - Math.max(8, (W >> 1) - 104), y: FOOT, sx: W / 2, sy: gy + 8, depth: 130, slant: 1.05 });
  function build(gy) {                                   // made once per screen size: the village, seen from beside the stall
    if (scene?.w === W && scene.h === H && scene.gy === gy) return scene;
    const set = villageStage({ rear: REAR, homes: [['home', -104, 172], ['granny', 96, 158], ['post', 240, 170], ['ranger', 340, 156], ['tower', -190, 136], ['stall', 0, FOOT]], lamps: [[-18, 190], [228, 190]], props: [['barrels', -20, 203], ['crates', -52, 190]],
      trodden(tread) { for (let i = 0; i < 9; i += .25) tread(...place(i)); for (let x = -140; x < 80; x += 5) tread(x, FOOT + 14); } });
    const { stall } = set.homes; stall.glow = () => {                                      // you stand between the shelves and the counter
      figure(g, 31, FOOT - 5, LOOKS.player, { view: 'side', pose: shift.phase === 'leave' ? 'wave' : 'idle', k: Math.floor(now * (shift.phase === 'leave' ? 7 : 1.3)) % 2, blink: now % 3.7 < .13 });
      const row = stall.art.height - 25; g.drawImage(stall.art, 0, row, stall.w, 25, stall.artX, stall.artTop + row, stall.w, 25);
      homeLit(stall.house, 1, sceneTime);
    };
    const tree = sketch(60, TREE_H + 2), lights = bigTree(tree.getContext('2d'), 30, TREE_H), ty = 160, tx = 182;
    set.still(ty, tx, ty - TREE_H, tree, { still: false, h: TREE_H + 8, draw: (_, time) => { g.drawImage(tree, tx, ty - TREE_H); g.save(); g.translate(tx, ty - TREE_H); treeLit(g, 30, TREE_H, lights, 1, time); glow(g, 30, 0, 20, '#ffc65c', .5); g.restore(); glow(g, tx + 30, ty + 3, 42, '#d9772e', .3, .25); } });
    set.shadows();
    return scene = { w: W, h: H, gy, set };
  }
  // The queue starts at the counter and curls away towards the village.
  const place = i => [80 + i * GAP - Math.max(0, i - 3) ** 2 * 1.5, FOOT + 3 - Math.max(0, i - 1) ** 1.5 * 3];

  function start() {
    const faces = [...FACES].sort(() => Math.random() - .5), orders = [];
    for (let i = 0; i < CUSTOMERS; i++) {                // two toppings once you have the hang of it, and never the same order twice running
      let order;
      do { const first = Math.floor(Math.random() * 3); order = { drink: Math.floor(Math.random() * 3), tops: i < 2 ? [first] : [first, (first + 1 + Math.floor(Math.random() * 2)) % 3].sort() }; }
      while (i && JSON.stringify(order) === JSON.stringify(orders[i - 1]));
      orders.push(order);
    }
    shift = { faces, orders, n: 0, t: 0, phase: 'arrive', cup: empty(), earned: 0, line: '', lineUntil: 0 };
  }
  const empty = () => ({ drink: null, tops: [] });
  const order = () => shift.orders[shift.n];
  function speak(s) { shift.line = s; shift.lineUntil = now + 1.3; document.getElementById('say').textContent = s; }
  const describe = o => `${DRINKS[o.drink][0]} with ${o.tops.map(t => TOPPINGS[t].toLowerCase()).join(' and ')}`;

  function update(dt) {
    shift.t += dt;
    if (shift.phase === 'arrive' && shift.t > .9) { shift.phase = 'order'; shift.t = 0; Sound.play('hello'); document.getElementById('say').textContent = `Customer ${shift.n + 1} would like ${describe(order())}`; }
    if (shift.phase === 'leave' && shift.t > 1.3) {
      shift.t = 0; shift.cup = empty();
      if (++shift.n < CUSTOMERS) shift.phase = 'arrive';
      else { shift.phase = 'done'; Game.finishShift(shift.earned); Sound.play('tree'); open('cocoa', 'home'); }
    }
  }
  function pour(i) { if (shift.phase === 'leave') return; shift.cup.drink = i; Sound.play('pop'); }
  function top(i) {
    if (shift.phase === 'leave') return;
    if (shift.cup.drink === null) return speak('Pour a drink first');
    const { tops } = shift.cup, at = tops.indexOf(i);
    if (at < 0) tops.push(i); else tops.splice(at, 1);
    tops.sort(); Sound.play('chime', i * 2);
  }
  function serve() {
    if (shift.phase !== 'order') return;
    if (shift.cup.drink === null) return speak('The cup is empty');
    if (shift.cup.drink !== order().drink || String(shift.cup.tops) !== String(order().tops)) { Sound.play('dark'); shift.cup = empty(); shift.missed = true; return speak('Not quite! Try again'); }
    const tip = shift.missed ? 1 : shift.t < 6 ? 3 : shift.t < 12 ? 2 : 1;
    shift.earned += tip; shift.tip = tip; shift.missed = false; shift.phase = 'leave'; shift.t = 0;
    Sound.play('jingle'); speak(THANKS[shift.n % THANKS.length]);
  }
  function quit() {                                      // leaving early keeps what you earned
    Sound.play('select');
    if (shift.phase !== 'done' && shift.earned) Game.finishEarly(shift.earned);
    open('village');
  }
  function key(e) {
    if (e.code === 'Escape') { if (!e.repeat) quit(); return true; }
    const n = shift.phase === 'done' ? 0 : Number(/^(?:Digit|Numpad)([1-6])$/.exec(e.code)?.[1]);
    if (!n) return false;
    if (n < 4) pour(n - 1); else top(n - 4);
    return true;
  }

  function box() {
    const w = Math.min(W - 16, 250), h = 84, x = (W - w) >> 1, y = W > H ? H - h - 8 : Math.min(H - h - 24, (H >> 1) + 10);
    return { x, y, w, h, cup: 44, ground: y - 22 };
  }
  function controlsFor() {
    const b = box(), bx = b.x + b.cup + 4, bw = Math.floor((b.w - b.cup - 8 - 8) / 3);
    if (shift.phase === 'done') return [{ id: 'home', label: 'To the village', board: true, x: b.x + (b.w >> 1) - 88, y: b.y + b.h - 22, w: 84, h: 16, click: quit }, { id: 'again', label: 'Another shift', board: true, x: b.x + (b.w >> 1) + 4, y: b.y + b.h - 22, w: 84, h: 16, click: () => { Sound.play('select'); start(); open('cocoa'); } }];
    return [...DRINKS.map(([label], i) => ({ id: 'drink' + i, label, board: true, pressed: () => shift.cup.drink === i, x: bx + i * (bw + 4), y: b.y + 6, w: bw, h: 15, click: () => pour(i) })),
      ...TOPPINGS.map((label, i) => ({ id: 'top' + i, label, board: true, pressed: () => shift.cup.tops.includes(i), x: bx + i * (bw + 4), y: b.y + 27, w: bw, h: 15, click: () => top(i) })),
      { id: 'serve', label: 'Serve', board: true, x: bx, y: b.y + 50, w: bw * 2 + 4, h: 17, click: serve }, { id: 'quit', label: 'Leave', board: true, x: bx + (bw + 4) * 2, y: b.y + 50, w: bw, h: 17, click: quit }];
  }

  function topping(i, x, y) {
    if (i === 0) { rect(g, x, y, 3, 3, '#fffaf0'); rect(g, x + 3, y - 1, 3, 3, '#f4d3d6'); }
    if (i === 1) { rect(g, x, y + 1, 6, 2, '#fffaf0'); rect(g, x + 1, y - 1, 4, 2, '#fffaf0'); rect(g, x + 2, y - 2, 2, 1, '#dcebf5'); }
    if (i === 2) sprite(g, ['..s..', 'sssss', '.sss.', '.s.s.'], { s: '#ffc83c' }, x, y - 1);
  }
  function mug(x, y, cup) {                              // the big cup you are filling; x, y = top left
    rect(g, x - 1, y, 24, 21, WOOD.line); rect(g, x, y - 1, 22, 23, WOOD.line); rect(g, x + 22, y + 4, 6, 11, WOOD.line); rect(g, x + 22, y + 7, 3, 5, '#f3dfb6');
    rect(g, x, y, 22, 21, '#d2433f'); rect(g, x + 16, y, 6, 21, '#e8635a'); rect(g, x, y + 10, 22, 3, '#fffaf0'); rect(g, x + 1, y + 1, 20, 4, '#5b2a30');
    if (cup.drink === null) return;
    rect(g, x + 1, y + 1, 20, 4, DRINKS[cup.drink][1]); rect(g, x + 4, y + 2, 9, 1, DRINKS[cup.drink][2]);
    if (cup.tops.includes(1)) { disc(g, x + 11, y, 9, '#fffaf0', .35); disc(g, x + 11, y - 3, 6, '#fffaf0', .5); disc(g, x + 12, y - 6, 2, '#dcebf5'); }
    if (cup.tops.includes(0)) for (const [dx, dy] of [[2, -1], [15, -1], [8, 1]]) { rect(g, x + dx, y + dy, 5, 4, '#fffaf0'); rect(g, x + dx, y + dy + 3, 5, 1, '#f4d3d6'); }
    if (cup.tops.includes(2)) sprite(g, ['...s...', '..sss..', 'sssssss', '.sssss.', '..sss..', '.ss.ss.'], { s: '#ffc83c' }, x + 8, y - 9);
    if (!settings.calm) for (let i = 0; i < 3; i++) { const p = (now * .5 + i / 3) % 1; g.globalAlpha = (1 - p) * .5; rect(g, x + 5 + i * 6 + Math.sin(p * 6 + i) * 2, y - 8 - p * 12, 2, 3, '#fffaf0'); g.globalAlpha = 1; }
  }
  const guests = Array.from({ length: CUSTOMERS }, () => ({}));
  function draw(time) {
    const b = box(), gy = b.ground; aim(gy);
    const { set } = build(gy), list = [];
    const person = (i, x, y, pose, k) => list.push({ y, draw: () => View.stand(guests[i], x, y, [-16, -36, 32, 42], () => { footShadow(g, Math.round(x), Math.round(y)); figure(g, Math.round(x), Math.round(y), LOOKS[shift.faces[i]], { view: 'side', flip: true, pose, k }); }) });
    const arriving = shift.phase === 'arrive', leaving = shift.phase === 'leave', cx = Math.round(View.X(...place(0)));
    if (shift.phase !== 'done') {
      for (let i = CUSTOMERS - 1; i >= shift.n; i--) {
        if (i === shift.n && leaving) person(i, 80 - shift.t * 70, FOOT + 3 + Math.min(1, shift.t * 3) * 9, 'walk', Math.floor(shift.t * 26) % 8);         // past the front of the stall, cup in hand
        else person(i, ...place(i - shift.n + (arriving ? 1 - Math.min(1, shift.t / .9) : 0)), arriving && !settings.calm ? 'walk' : 'idle', arriving ? Math.floor(shift.t * 11) % 8 : Math.floor(now * 1.3 + i) % 2);
      }
    }
    set.draw(list, time);
    if (leaving) { heart(g, cx - 2, gy - 34 - Math.round(shift.t * 8)); text(g, `+${shift.tip}`, cx + 8, gy - 34 - Math.round(shift.t * 8), '#ffe27d'); }
    if (shift.line && now < shift.lineUntil) speech(g, shift.line, cx, gy - 48);
    else if (shift.phase === 'order') {                  // the order, as a picture and in words
      const words = [DRINKS[order().drink][0], ...order().tops.map(t => TOPPINGS[t])].join(' + '), w = textWidth(words) + 12, x = Math.max(4, Math.min(W - w - 4, cx - 12)), y = gy - 60;
      rect(g, x - 1, y, w + 2, 29, WOOD.line); rect(g, x, y - 1, w, 31, WOOD.line); rect(g, x, y, w, 29, '#fffaf0'); rect(g, cx - 1, y + 29, 5, 2, '#fffaf0'); rect(g, cx - 1, y + 31, 2, 2, '#fffaf0');
      text(g, words, x + 6, y + 4, RED_INK);
      rect(g, x + 6, y + 15, 11, 10, WOOD.line); rect(g, x + 17, y + 17, 2, 5, WOOD.line); rect(g, x + 7, y + 16, 9, 8, DRINKS[order().drink][1]); rect(g, x + 7, y + 16, 9, 2, DRINKS[order().drink][2]);
      order().tops.forEach((t, i) => { text(g, '+', x + 23 + i * 18, y + 17, WOOD.line); rect(g, x + 29 + i * 18, y + 15, 10, 10, '#7a5a78'); topping(t, x + 31 + i * 18, y + 19); });
    }
    snowfall(time);
    panel(g, b.x, b.y, b.w, b.h);
    if (shift.phase === 'done') {
      textCentered(g, 'Shift finished!', W / 2, b.y + 9, RED_INK);
      const s = `You earned ${shift.earned} bells`, w = textWidth(s); bellIcon(g, W / 2 - w / 2 - 12, b.y + 24); text(g, s, Math.round(W / 2 - w / 2) + 2, b.y + 26, '#4a2a2c');
      textCentered(g, `Best shift: ${Game.state.best}`, W / 2, b.y + 40, '#4a2a2c');
    } else {
      mug(b.x + 9, b.y + 30, shift.cup);
      text(g, `Customer ${Math.min(shift.n + 1, CUSTOMERS)} of ${CUSTOMERS}`, b.x + 5, b.y + b.h - 11, '#4a2a2c');
      const e = String(shift.earned); text(g, e, b.x + b.w - 6 - textWidth(e), b.y + b.h - 11, RED_INK); bellIcon(g, b.x + b.w - 19 - textWidth(e), b.y + b.h - 13);
    }
    for (const c of controls) { drawBoard(c); if (c.pressed?.()) { rect(g, c.x + 2, c.y + c.h - 3, c.w - 4, 1, '#ffd86b'); rect(g, c.x + 2, c.y + 2, c.w - 4, 1, '#ffd86b'); } }
  }
  return { start, update, draw, key, controls: controlsFor };
})();

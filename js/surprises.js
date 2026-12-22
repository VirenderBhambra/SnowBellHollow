'use strict';
// Big moments that interrupt the title screen. title.js calls update() and the draw hooks each frame.
const Surprises = (() => {
  const LENGTH = { kitten: 13.5, rocket: 9.2, santa: 12, cake: 14, parade: 12.5, garland: 13, globe: 13 };
  const bag = shuffleBag(Object.keys(LENGTH), 'snowbell-surprises');
  let show = null, nextAt = 10 + Math.random() * 6;
  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / css; pointer.y = e.clientY / css; });

  const clamp = v => Math.max(0, Math.min(1, v));
  const ramp = (u, from, to) => { const t = clamp((u - from) / (to - from)); return t * t * (3 - 2 * t); };
  const stage = { power: 1, shake: 0, swing: 0, treeDy: 0, treeRising: false, gustX: 0, gustY: 0 };

  function start(kind) {
    if (show || settings.calm) return;
    bag.take(kind);
    show = { kind, t: 0, done: new Set(), gifts: [] };
  }
  function finish() {
    show = null; Sound.hush(false);
    Object.assign(stage, { power: 1, shake: 0, swing: 0, treeDy: 0, treeRising: false });
    nextAt = now + 20 + Math.random() * 22;
  }
  function cue(at, fn) { if (show.t >= at && !show.done.has(at)) { show.done.add(at); fn(); } }

  function firework(x, y, shape) {
    Sound.play('boom');
    if (shape) for (const [dx, dy, c] of shape) sparks.push({ x, y, vx: dx * 3, vy: dy * 3, drag: 3, grav: 5, life: 2 + Math.random() * .8, c });
    else {
      const c = BULBS[Math.floor(Math.random() * 4)], size = 60 + Math.random() * 50;
      for (let i = 0; i < 64; i++) { const a = i / 32 * Math.PI, v = size * (i < 32 ? 1 : .55); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.6, grav: 14, life: 1 + Math.random() * .8, c: i < 32 ? c : '#fff3c4' }); }
    }
  }
  const treeShape = () => {
    const out = [];
    for (const [top, half] of [[-30, 14], [-15, 21], [2, 28]]) for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) out.push([s * half * i / 10, top + i * 2, '#7dff9b']);
    for (let x = -28; x <= 28; x += 3) out.push([x, 23, '#7dff9b']);
    for (let y = 25; y < 34; y += 3) out.push([-3, y, '#e0ad72'], [3, y, '#e0ad72']);
    for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, r = i % 2 ? 3 : 7; out.push([Math.sin(a) * r, -36 - Math.cos(a) * r, '#ffe98f']); }
    for (let i = 0; i < 14; i++) out.push([(noise(i, 40) - .5) * 26, noise(i, 41) * 28 - 8, BULBS[i % 4]]);
    return out;
  };

  function kitten(u, dt) {
    cue(0, () => { Sound.hush(true); Sound.play('powerdown'); });
    cue(1, () => Sound.play('rumble'));
    cue(3.9, () => { Sound.hush(false); Sound.playSong('Carol of the Bells'); Sound.play('tree'); });
    cue(4.6, () => Sound.play('bigmeow'));
    cue(6.6, () => Sound.play('inhale'));
    cue(8, () => Sound.play('sneeze'));
    // The lights stutter once, die, then come back to show who is there.
    stage.power = u < .25 ? .35 : u < .5 ? .9 : u < 3.9 ? 1 - ramp(u, .5, 1) : ramp(u, 3.9, 4.4);
    stage.shake = u > 1.2 && u < 2.9 ? 1 : u > 8 && u < 8.5 ? 2 : 0;
    const gust = u > 8 ? Math.exp(-(u - 8) * 2) : 0;
    stage.gustX -= gust * 420 * dt; stage.gustY += gust * 160 * dt;
    stage.swing = u > 8 ? Math.sin((u - 8) * 13) * 5 * Math.exp(-(u - 8) * 1.3) : 0;
  }
  function rocket(u, dt) {
    const cx = L.village, base = L.treeBase;
    cue(0, () => Sound.play('rumble'));
    cue(1.7, () => Sound.play('launch'));
    cue(3.7, () => firework(cx, L.far - 66, treeShape()));
    [4.9, 5.4, 5.8, 6.3, 6.6].forEach((at, i) => cue(at, () => firework(cx + (noise(i, now) - .5) * Math.min(W * .7, 200), L.far - 56 - noise(now, i) * 40)));
    cue(7.6, () => { Sound.play('pop'); for (let i = 0; i < 24; i++) sparks.push({ x: cx + (Math.random() - .5) * 20, y: base, foot: base, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 50, drag: 1, grav: 120, life: .9, c: SNOW.hi, size: 2 }); });
    cue(8.1, () => Sound.play('tree'));
    stage.shake = u < 1.7 ? .6 : u < 2.2 ? 1 : u > 3.7 && u < 3.9 ? 1 : 0;
    stage.treeRising = u >= 3.7;
    if (u < 1.7) stage.treeDy = -Math.round(ramp(u, .8, 1.7) * 3 * Math.random());
    else if (u < 3.7) stage.treeDy = -Math.round(95 * (u - 1.7) ** 2) - 3;
    else if (u < 7.6) stage.treeDy = TREE_H + 12;
    else stage.treeDy = Math.round((TREE_H + 12) * Math.exp(-(u - 7.6) * 7) * Math.cos((u - 7.6) * 9));
    if (u > .7 && u < 3 && stage.treeDy > -260) for (let i = 0; i < 3; i++) {
      const flying = u > 1.7;
      sparks.push({ x: cx + (Math.random() - .5) * 6, y: base + stage.treeDy, foot: base, vx: (Math.random() - .5) * (flying ? 26 : 70), vy: flying ? 40 + Math.random() * 40 : -Math.random() * 14, drag: 2, grav: 0, life: .5 + Math.random() * .7, c: i && flying ? ['#ffe98f', '#ff9a3c'][i - 1] : '#c9dcec', size: 2 });
    }
  }

  /* Santa sweeps past and drops presents all over the village. */
  const santaAt = u => { const f = (u - .8) / 6.4; return [-130 + f * (W + 190), L.far - 50 - Math.sin(f * Math.PI) * 8]; };
  function santa(u, dt) {
    cue(0, () => { Sound.play('jingle'); Sound.playSong('Jingle Bells'); });
    cue(3, () => Sound.play('hoho'));
    const [x, y] = santaAt(u);
    for (let i = 0; i < 9; i++) cue(1.6 + i * .55, () => { if (x > 10 && x < W - 10) { const floor = L.ground + 14 + noise(i, 8) * 22, [gx, gy] = View.local(x, y, floor); show.gifts.push({ x: gx, y: gy, vy: 26, c: ['#d2433f', '#3f86a8', '#4fa36b'][i % 3], floor }); } });
    if (u < 7.4) sparks.push({ x: x - 24, y: y + Math.random() * 6, vx: -20, vy: 6, drag: 1, grav: 6, life: .8 + Math.random(), c: Math.random() < .5 ? '#ffe98f' : '#ffffff' });
    for (const p of show.gifts) {
      if (p.landed) continue;
      p.y += p.vy * dt; p.x += Math.sin(now * 3 + p.floor) * 10 * dt;
      if (p.y < p.floor) continue;
      p.landed = u; p.y = p.floor; Sound.play('chime', Math.floor(p.floor) % 5);
      for (let i = 0; i < 12; i++) sparks.push({ x: p.x, y: p.y - 4, foot: p.floor, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 35, drag: 1, grav: 70, life: .9, c: BULBS[i % 4] });
    }
  }
  /* A cake far too big for the village arrives by balloon, and somebody invisible is hungry. */
  const cakeX = () => L.village, cakeFloor = () => L.ground + 40;
  const cakeY = u => cakeFloor() - Math.round((1 - clamp(u / 4.2)) ** 1.4 * (L.ground + 130));
  function cake(u) {
    cue(0, () => Sound.play('hello'));
    cue(4.2, () => { Sound.play('boom'); for (let i = 0; i < 30; i++) sparks.push({ x: cakeX() + (Math.random() - .5) * 60, y: cakeFloor(), foot: cakeFloor(), vx: (Math.random() - .5) * 110, vy: -15 - Math.random() * 35, drag: 2, grav: 90, life: .9, c: SNOW.hi, size: 2 }); });
    cue(6.4, () => { Sound.play('inhale'); });
    cue(7.4, () => Sound.play('tree'));
    [8.4, 9.3, 10.2, 11.1].forEach((at, n) => cue(at, () => { Sound.play('nom'); for (let i = 0; i < 26; i++) sparks.push({ x: cakeX() + 24 - n * 18, y: cakeFloor() - 8 - Math.random() * 34, foot: cakeFloor(), vx: (Math.random() - .3) * 70, vy: -Math.random() * 40, drag: 1, grav: 110, life: 1, c: ['#e8929c', '#fffaf0', '#f3d9a4'][i % 3], size: 2 }); }));
    cue(12, () => Sound.play('burp'));
    stage.shake = u > 4.2 && u < 4.5 ? 2 : 0;
  }
  /* Snowmen pop up for a dance while the moon does its best disco ball. */
  const DANCERS = 6;
  function parade(u) {
    cue(0, () => { Sound.play('rumble'); Sound.playSong('Deck the Halls'); });
    for (let i = 0; i < DANCERS; i++) { cue(.8 + i * .22, () => { Sound.play('pop'); puff(i); }); cue(10.4 + i * .18, () => { Sound.play('pop'); puff(i); }); }
  }
  const dancerX = i => L.village - 52 + i * 27;
  const puff = i => { for (let k = 0; k < 8; k++) sparks.push({ x: dancerX(i), y: L.ground + 38, foot: L.ground + 39, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 25, drag: 1, grav: 100, life: .7, c: SNOW.hi, size: 2 }); };
  /* Two robins string fairy lights across the whole sky, one note per bulb. */
  const ropeY = x => L.far - 66 + Math.abs(Math.sin(x / 62 * Math.PI)) * 13, birdX = u => -12 + (u - .5) / 6 * (W + 40);
  function garland(u) {
    cue(0, () => Sound.play('tweet'));
    const bulbs = Math.floor(W / 11);
    for (let i = 0; i < bulbs; i++) cue(1.1 + i / bulbs * 6, () => Sound.play('chime', i % 9));
    cue(8, () => Sound.play('tree'));
    cue(11.4, () => { Sound.play('light'); for (let x = 5; x < W; x += 11) sparks.push({ x, y: ropeY(x) + 2, vx: (Math.random() - .5) * 20, vy: 0, drag: .4, grav: 45, life: 1.4 + Math.random(), c: BULBS[Math.floor(x / 11) % 4], size: 2 }); });
  }
  /* The camera pulls back: the whole village lives in a snow globe, and a cat has found it. */
  let copy;
  function globe(u, dt) {
    cue(0, () => Sound.play('inhale'));
    cue(1, () => Sound.playSong('Silent Night'));
    cue(4.6, () => Sound.play('meow'));
    for (const at of [5.6, 6.3, 7]) cue(at, () => Sound.play('tap'));
    const swirl = u > 5.6 ? Math.exp(-Math.max(0, u - 7.4) * .9) : 0;
    stage.gustX += Math.sin(u * 5) * swirl * 330 * dt; stage.gustY += swirl * 90 * dt;
  }
  function drawGlobe() {
    if (show?.kind !== 'globe') return false;
    const u = show.t, z = ramp(u, .3, 3.2) * (1 - ramp(u, 10.2, 12.8));
    if (z <= 0) return false;
    copy ||= document.createElement('canvas');
    if (copy.width !== canvas.width || copy.height !== canvas.height) { copy.width = canvas.width; copy.height = canvas.height; }
    copy.getContext('2d').drawImage(canvas, 0, 0);
    const R1 = Math.min(58, (W >> 1) - 14), R0 = Math.hypot(W, H), R = Math.round(R0 * (R1 / R0) ** z), s = 1 - .5 * z;
    const tap = u > 5.6 && u < 7.8 ? Math.sin((u - 5.6) * 18) * 3 * (1 - ramp(u, 7, 7.8)) : 0;
    const cx = Math.round(L.village + tap), fy = L.ground - 30, cy = Math.round(fy - 14 * z), foot = cy + R1;
    room(g, W, H, Math.min(H - 14, foot + 4));
    g.save(); g.beginPath();
    for (let y = -R; y <= R; y++) { const h = Math.round(Math.sqrt(R * R - y * y)); if (cy + y >= 0 && cy + y < H) g.rect(cx - h, cy + y, h * 2 + 1, 1); }
    g.clip(); g.imageSmoothingEnabled = false;
    const w = W * s, h = H * s, x = cx - L.village * s, y = cy - fy * s;
    rect(g, 0, 0, W, y + 1, '#0b1230'); rect(g, 0, y + h - 1, W, H, SNOW.shade);
    const edge = X => { g.drawImage(copy, 0, 0, 8 * Q, copy.height, X, y, 8 * s, h); };   // plain forest beyond the screen's edges
    for (let X = x + w; X < W; X += 8 * s) edge(X);
    for (let X = x - 8 * s; X > -8 * s; X -= 8 * s) edge(X);
    g.drawImage(copy, x, y, w, h);
    g.restore();
    if (R < 130) {
      for (let a = 0; a < 400; a++) { const t = a / 400 * Math.PI * 2; rect(g, cx + Math.cos(t) * R, cy + Math.sin(t) * R, 2, 2, a > 200 && a < 320 ? '#ffffff' : '#9fc4e0'); }
      for (let a = 0; a < 40; a++) { const t = Math.PI * (1.08 + a / 130); rect(g, cx + Math.cos(t) * (R - 7), cy + Math.sin(t) * (R - 7), 3, 2, 'rgba(255,255,255,.75)'); }
      const by = cy + R - 5;
      rect(g, cx - 37, by - 1, 75, 17, WOOD.line); rect(g, cx - 36, by, 73, 15, '#8d2f3d'); rect(g, cx - 36, by, 73, 2, '#ffc75c'); rect(g, cx - 36, by + 12, 73, 3, '#5f2032');
      textCentered(g, 'Hollow', cx, by + 4, '#ffd86b');
    }
    const reach = ramp(u, 4.4, 5.4) * (1 - ramp(u, 7.4, 8.4)), jab = u > 5.6 && u < 7.4 ? Math.abs(Math.sin((u - 5.6) * 4.5)) * 5 : 0;
    if (reach > 0) { const px = W + 24 - (W + 8 - cx - R1) * reach + jab; rect(g, px, cy - 8, W, 18, '#7a3d28'); rect(g, px, cy - 7, W, 16, '#dd8542'); for (let i = 18; i < 90; i += 16) rect(g, px + i, cy - 7, 5, 9, '#b9632f'); giantPaw(g, px, cy, 1); }
    return true;
  }
  function drawSanta(u) {
    for (const p of show.gifts) if (!p.landed || u - p.landed < 3) View.stand(p, p.x, p.floor, [-10, -24 + Math.round(p.y - p.floor), 20, 28], () => parachuteGift(g, Math.round(p.x), Math.round(p.floor) + Math.round(p.y - p.floor), p.c, !p.landed));
    const [x, y] = santaAt(u);
    if (u < 7.8) santaSleigh(g, Math.round(x), Math.round(y), now);
    if (u > 2.8 && u < 5) speech(g, 'Ho ho ho!', x + 8, y - 46);
  }
  const theCake = {}, theBalloons = {}, dancers = Array.from({ length: DANCERS }, () => ({}));
  function drawCake(u) {
    const bites = [8.4, 9.3, 10.2, 11.1].filter(at => u > at).length, x = cakeX(), floor = cakeFloor(), up = cakeY(u) - floor, away = Math.round(Math.max(0, u - 4.2) ** 2 * 40);
    if (bites < 4) View.stand(theCake, x, floor, [-44, -72 + up, 90, 78], () => giantCake(g, x, floor + up, bites, u < 7.4, now));
    if (u < 7) View.stand(theBalloons, x, floor, [-30, -104 + up - away, 60, 60], () => balloons(g, x, floor + up - 82 - away));
    const say = (s, dx, high) => speech(g, s, View.X(x + dx, floor), View.Y(floor, high));
    if (u > 4.9 && u < 6.3) say('For... us?', 34, 62);
    if (u > 6.4 && u < 7.4) say('Make a wish!', 34, 62);
    if (u > 8.4 && u < 11.4) say(['Nom!', 'Nom nom!', 'NOM!', 'Nom...'][bites - 1] || 'Nom!', 34, 62);
    if (u > 12 && u < 13.6) say('*burp* Pardon!', 10, 40);
  }
  function drawParade(u) {
    const on = ramp(u, 1, 2) * (1 - ramp(u, 10.4, 11.6));
    for (let i = 0; i < 6; i++) { const y = L.ground + 14 + Math.cos(now * 1.1 + i) * 20; glow(g, View.X(L.village + Math.sin(now * .9 + i * 1.9) * 100, y), View.Y(y), 24, BULBS[i % 4], on * .55, .4); }
    const beat = u * 1.47 * Math.PI;                              // in time with the carol
    for (let i = 0; i < DANCERS; i++) {
      const up = ramp(u, .8 + i * .22, 1.1 + i * .22) * (1 - ramp(u, 10.4 + i * .18, 10.7 + i * .18)), hop = Math.abs(Math.sin(beat + i % 2 * Math.PI / 2)) * 7;
      if (up <= 0) continue;
      const x = dancerX(i) + Math.round(Math.sin(beat / 2) * 5), y = L.ground + 39;             // their picture ends at the snow, so they rise out of it
      View.stand(dancers[i], x, y, [-14, -50, 28, 52], () => snowman(g, x, y + Math.round((1 - up) * 44 - hop * up), Math.round(hop > 5 ? 3 : 0)));
    }
  }
  function drawGarland(u) {
    const head = birdX(u);
    if (u > 11.4) return;
    for (let x = 0; x < Math.min(W, head); x++) rect(g, x, ropeY(x), 1, 1, '#1d3a36');
    for (let x = 5, i = 0; x < Math.min(W, head); x += 11, i++) {
      const lit = clamp((head - x - 12) / 14), wave = u > 7.6 ? Math.max(.25, Math.sin(now * 5 - i * .6)) : 1, c = BULBS[(i + (u > 7.6 ? Math.floor(now * 2) : 0)) % 4], y = ropeY(x);
      rect(g, x - 1, y + 1, 3, 4, '#3a4a78'); g.globalAlpha = lit * wave; rect(g, x - 1, y + 1, 3, 4, c); g.globalAlpha = 1; glow(g, x, y + 3, 13, c, lit * wave * .6);
    }
    for (const d of [0, 11]) robin(g, head + 4 + d, ropeY(head) - 3 - d * .4, false, Math.floor(now * 12 + d) % 2 === 1);
  }
  const UPDATE = { kitten, rocket, santa, cake, parade, garland, globe };

  return {
    stop() { if (show) finish(); },                      // when play begins mid-surprise
    stage, start, drawGlobe,
    get kind() { return show?.kind; },
    update(dt) {
      if (show && settings.calm) finish();
      if (!show) {
        const countdown = Life.time > 31 && Life.time < 40;      // never talk over the tree lighting
        if (now > nextAt && screen === 'title' && !settings.calm && !countdown) start(bag.next(k => k !== 'rocket' || lit[TREE].on));
        if (!show) return;
      }
      show.t += dt;
      if (show.t > LENGTH[show.kind]) return finish();
      UPDATE[show.kind](show.t, dt);
    },
    drawSky(time) {
      if (show?.kind === 'parade') {
        const [x, y] = L.moon, on = ramp(show.t, .8, 2) * (1 - ramp(show.t, 10.5, 12));
        for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) if (Math.hypot(i, j) < 11.3) { g.globalAlpha = on * .85; rect(g, x + i, y + j, 1, 1, ['#dcebf5', ...BULBS][Math.floor(noise((i + 12 + Math.floor(time * 5)) >> 2, (j + 12) >> 2) * 5)]); }
        g.globalAlpha = 1;
      }
      if (show?.kind !== 'kitten') return;
      const level = ramp(show.t, 3.9, 5.4) * (1 - ramp(show.t, 11.6, 13.4));
      if (level > 0) { aurora(g, W, L.far - 128, 96, time, level); moon(g, ...L.moon); }   // moon again, so the aurora stays behind it
    },
    drawBehindMountains() {
      if (show?.kind !== 'kitten') return;
      const u = show.t, x = L.village;
      if (u < 1.2 || u > 12.6) return;
      let y = L.far - 62 + Math.round((1 - ramp(u, 1.2, 2.7) + ramp(u, 11, 12.6)) * 150), open = ramp(u, 2.7, 3.1);
      if (u > 5.8 && u < 6) open = .1;                                       // blink
      if (u > 6.6 && u < 8) { open = 1 - ramp(u, 6.6, 7.2) * .75; y -= Math.round((ramp(u, 6.6, 7) - ramp(u, 7, 7.2) + ramp(u, 7.3, 7.9) * 2) * 3); }
      if (u >= 8 && u < 9) { open = 0; y += Math.round(9 * (1 - ramp(u, 8.2, 8.9))); }
      if (u > 10.2) open = 1 - ramp(u, 10.2, 10.6);                          // a happy squint goodbye
      const star = u > 5.2 && u < 8;                                         // the star tickles its nose
      const look = star ? null : [clamp((pointer.x - x) / 140 + .5) * 2 - 1, clamp((pointer.y - y) / 120 + .5) * 2 - 1];
      giantKitten(g, x, y, { power: u < 3.9 ? 0 : stage.power, open, look: look || [0, 1] });
    },
    drawOverMountains() {
      if (show?.kind !== 'kitten' || show.t < 3.9) return;
      const grow = ramp(show.t, 4.5, 4.8) * (1 - ramp(show.t, 10.8, 11.1));
      giantPaw(g, L.village - 64, L.far - 14, grow); giantPaw(g, L.village + 68, L.far - 10, grow);
    },
    drawFront() {
      if (!show) return;
      const DRAW = { santa: drawSanta, cake: drawCake, parade: drawParade, garland: drawGarland };
      DRAW[show.kind]?.(show.t);
      if (show.kind !== 'kitten') return;
      const u = show.t, x = L.village + 64, y = L.far - 118;
      if (u > 4.6 && u < 5.8) speech(g, 'Mrrow?', x, y);
      if (u > 6.7 && u < 7.9) speech(g, u < 7.3 ? 'Ah...' : 'Ahh...', x, y);
      if (u > 8 && u < 9.3) speech(g, 'ACHOO!', x, y);
      if (u > 9.6 && u < 11) speech(g, 'Oops.', x, y);
    },
  };
})();

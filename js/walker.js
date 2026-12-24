'use strict';
// Hands and eyes for the games in the first person: keys, a mouse the page has caught, dragging, and thumbs on glass.
// One game at a time takes it: { screen, on, look(dx, dy), press(code), tap(x, y), swipe(way), pause(), stick } (x and y run from -1 to 1).
const Walker = (() => {
  const keys = new Set(), CODES = /^(Arrow(Up|Down|Left|Right)|Key[WASDQER]|Space)$/;
  let user = null, stick = null, drag = null, quiet = false, felt = false;
  const playing = () => !!user && user.on && screen === user.screen, down = (...k) => k.some(c => keys.has(c)), caught = () => document.pointerLockElement === canvas;
  const reset = () => { keys.clear(); stick = drag = null; };
  function release() { reset(); if (document.pointerLockElement) { quiet = true; document.exitPointerLock(); } }
  const take = who => { user = who; reset(); };
  function key(e) {                                        // called by the page for every key that goes down
    if (!playing()) return false; if (e.code === 'Escape' || e.code === 'KeyP') { user.pause(); return true; }
    if (!CODES.test(e.code)) return false; e.preventDefault(); if (!e.repeat) { keys.add(e.code); user.press(e.code); } return true;
  }
  // Which way the keys or the thumb push: forward, to the right, and turning left.
  function push() {
    const hold = v => Math.max(-1, Math.min(1, v)), turn = down('ArrowLeft', 'KeyQ') - down('ArrowRight');
    return stick ? { fwd: hold((stick.y0 - stick.y) / 34), side: hold((stick.x - stick.x0) / 34), turn } : { fwd: down('ArrowUp', 'KeyW') - down('ArrowDown', 'KeyS'), side: down('KeyD') - down('KeyA'), turn };
  }
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { reset(); if (playing()) user.pause(); });
  const spot = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2];
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') document.body.dataset.touch = 1; if (!playing() || (e.target !== canvas && e.target !== controlsEl)) return;
    if (e.pointerType === 'touch' && !felt) { felt = true; buildControls(); }                      // the first finger brings the buttons for fingers
    if (caught()) { user.tap(0, 0); return; }
    if (e.pointerType !== 'mouse' && user.stick && e.clientX < innerWidth * .42 && !stick) { stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; return; }
    if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), far: 0, mouse: e.pointerType === 'mouse' };
  });
  addEventListener('pointermove', e => {
    if (!playing()) return; if (caught()) { user.look(-e.movementX * .0023, -e.movementY * .0023); return; }
    if (stick?.id === e.pointerId) { stick.x = e.clientX; stick.y = e.clientY; }
    else if (drag?.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = drag.mouse ? .004 : .006; drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0)); if (drag.mouse || !user.swipe || performance.now() - drag.at > 170) user.look(-dx * k, -dy * k); drag.x = e.clientX; drag.y = e.clientY; }
  });
  addEventListener('pointerup', e => {
    if (stick?.id === e.pointerId) stick = null; if (drag?.id !== e.pointerId) return; const d = drag, age = performance.now() - d.at; drag = null; if (!playing()) return;
    if (d.far < 12 && age < 400) { user.tap(...spot(e)); if (d.mouse && playing()) try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* dragging still works */ } }      // the first click also catches the mouse
    else if (!d.mouse && user.swipe && age < 320) { const x = e.clientX - d.x0, y = e.clientY - d.y0; user.swipe(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y < 0 ? 'fwd' : 'back'); }
  });
  addEventListener('pointercancel', e => { if (stick?.id === e.pointerId) stick = null; if (drag?.id === e.pointerId) drag = null; });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) return; if (quiet) quiet = false; else if (playing()) user.pause(); });

  /* ---------- what both games paint over the picture ---------- */
  const label = (words, x, y, color, a = 1) => { g.globalAlpha = Math.max(0, Math.min(1, a)); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) textCentered(g, words, x + dx, y + dy, '#0a0710'); textCentered(g, words, x, y, color); g.globalAlpha = 1; };
  const words = (s, y, color, a) => wrapText(s, Math.min(W - 24, 270)).forEach((l, i, all) => label(l, W >> 1, y - (all.length - 1 - i) * 10, color, a));
  function dot(x, y, r, color, a) { g.globalAlpha = a; disc(g, x, y, r, color); g.globalAlpha = 1; }
  function thumb() { if (!stick) return; const hold = v => Math.max(-16, Math.min(16, v)), x = stick.x0 / css, y = stick.y0 / css; dot(x, y, 20, '#cfe0ff', .13); dot(x + hold((stick.x - stick.x0) / css), y + hold((stick.y - stick.y0) / css), 8, '#cfe0ff', .35); }
  function pauseMark(c) { dot(c.x + 8, c.y + 8, 8, '#0a0710', .6); rect(g, c.x + 5, c.y + 4, 2, 8, '#fff0d0'); rect(g, c.x + 9, c.y + 4, 2, 8, '#fff0d0'); }
  // The picture itself, as large as the screen. False when the graphics card gave up.
  function show(scene, dt) { const pic = Glass.render(scene, canvas.width, canvas.height); if (!pic) return false; g.imageSmoothingEnabled = false; g.drawImage(pic, 0, 0, W, H); if (dt < .09) Glass.pace(dt * 1000); return true; }
  function curtain(line) { g.fillStyle = '#070912'; g.fillRect(0, 0, W, H); label(line, W >> 1, (H >> 1) - 4, '#fff0d0'); for (let i = 0; i < 3; i++) disc(g, (W >> 1) - 10 + i * 10, (H >> 1) + 14, 2, ['#d2433f', '#ffd86b', '#4fa36b'][i]); }
  return { take, release, reset, key, push, down, label, words, dot, thumb, pauseMark, show, curtain, get touch() { return !!document.body.dataset.touch; } };
})();

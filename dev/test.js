// Drive the game from a browser console or a script. Never loaded by index.html. Load it with:
//   (0,eval)(await (await fetch('/dev/test.js',{cache:'reload'})).text())
// It stops the clock (adv() moves time; call it again after resizing, which wipes the canvas) and puts the player's own save aside. Call T.restore() when done.
window.T = {
  errs: [],
  adv(s) { for (let i = 0; i < s * 30; i++) { last = 0; frame(33.333); } },                 // run s seconds of game
  btn(id) { controls.find(c => c.id === id).click(); },
  key(code, type = 'keydown') { dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true })); },
  tap(x, y) {                                                                               // art pixels on the screen
    const o = { clientX: x * css, clientY: y * css, bubbles: true, pointerId: 1, button: 0 };
    const hit = document.elementFromPoint(o.clientX, o.clientY) || canvas;                    // a button if one lies there, or else the canvas
    for (const t of ['pointermove', 'pointerdown', 'pointerup']) hit.dispatchEvent(new PointerEvent(t, o));
    if (hit !== canvas) hit.click();
  },
  load(o) {                                                                                 // start from any point: T.load({ area: 'caves', x: 200, y: 165, quest: 13 })
    if (Game.active) Game.leave();
    Game.begin(Object.assign({ area: 'hollow', x: 404, y: 333, bells: 20, quest: 6, lamps: Array(6).fill(true), seen: ['home', 'tree'], best: 14, sledFar: 0, mailBest: 0, gems: [false, false, false], closet: [], candles: 3, wear: { ...Wardrobe.START } }, o));
    T.adv(.3); while (screen === 'talk') T.btn('next');
  },
  misplaced() {                                                                             // buttons that no longer lie where a fresh layout (what is drawn) puts them
    const spot = c => [c.id, c.x, c.y, c.w, c.h].join(), fresh = describeControls().map(spot).join(' '), real = controls.map(spot).join(' ');
    return fresh === real ? null : [screen, real, fresh];
  },
  puzzles() {                                                                               // solve every crystal at every level using hints
    const out = [];
    for (let c = 0; c < 3; c++) for (let l = 0; l < 4; l++) {
      T.load({ area: 'caves', x: 200, y: 165, quest: 13 }); Prism.start(c, l); open('prism');
      for (let n = 0; n < 60 && Prism.game.solvedAt === null; n++) { T.btn('hint'); T.adv(.3); }
      T.adv(3); out.push([c, l, !!Prism.game.done]);
    }
    return out;
  },
  fuzz(n = 60, only) {                                                                            // random clicks in every area; keep n small, long scripts time out
    for (const [area, x, y] of [['hollow', 404, 333], ['woods', 300, 330], ['caves', 200, 300], ['station', 384, 280], ['church', 224, 312]].filter(a => !only || a[0] === only)) {
      T.load({ area, x, y, quest: 22 });
      for (let i = 0; i < n; i++) {
        const live = controls.filter(c => c.click && !c.disabled);
        if (Math.random() < .25 && live.length) live[Math.floor(Math.random() * live.length)].click(); else T.tap(Math.random() * W, Math.random() * H);
        T.adv(.2); if (!Game.active) T.load({ area, x, y, quest: 22 });
      }
    }
    return T.errs;
  },
  restore() {
    if (Game.active) Game.leave();
    const kept = JSON.parse(sessionStorage.getItem('kept-save')); localStorage.clear(); for (const k in kept) localStorage[k] = kept[k];
    sessionStorage.removeItem('kept-save'); location.reload();
  },
};
if (!sessionStorage.getItem('kept-save')) sessionStorage.setItem('kept-save', JSON.stringify({ ...localStorage }));
window.requestAnimationFrame = () => 0;
addEventListener('error', e => T.errs.push(`${e.message} ${(e.filename || '').split('/').pop()}:${e.lineno}`));

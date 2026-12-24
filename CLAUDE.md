# Snowbell Hollow

Cozy pixel-art Christmas browser game (Stardew-like), single-player. Multiplayer comes later.
Plain HTML/CSS/JS on a 2D canvas: no build, no dependencies, no image or sound files. All art and music is made in code.
What exists, story steps, history and roadmap: `docs/PROGRESS.md` (read only when needed; update it after each feature).

## Run and check
- Run: `python3 -m http.server 8123 --bind 127.0.0.1`, or open `index.html` directly (must keep working from `file://`).
- After every edit: `dev/bump.sh` (new `?v=` in index.html + syntax check of all js).
- Test: load `dev/test.js` in the page (how is in its header): `T.load({area,x,y,quest,...})`, `T.adv(seconds)`, `T.btn(id)`, `T.tap(x,y)`, `T.puzzles()`, `T.fuzz(n)`, `T.dash(level)`, `T.ride(level)` (plays the Express), `T.express(level, where, at)`, `T.tell(tell)`, `T.errs`. It keeps the player's save aside; finish with `T.restore()`.
- Check visually at 1600x900, 390x844 and 844x390, plus calm mode (`settings.calm`). Keep test scripts under 45 s.

- The owner's PC is weak and restarts when hot: keep 3D cheap (low resolution, 30 fps), tests short, and stop the server after.

## What the owner wants
- Mini-games must feel part of the one world: same people, places, bells and look.
- Varied mechanics, no repeated chores. Short, funny lines; no long vague stories.
- Semi-3D look everywhere. Crisp, fine pixels on big screens. Organised, real-looking scenes, never sparse or cheap.
- Clicks accurate to the pixel. Music public domain only. Start screen has no mouse parallax. No minimap.
- Place names appear top centre for 2 s, not as hovering labels.

## Rules that bite
- Classic scripts share one global scope: a top-level `const` name must be unique across ALL files, or the later file silently fails to load. Script order in index.html matters.
- `W,H` = screen size in art pixels; `css` = CSS px per art pixel; `Q` = extra backing resolution. `rect()` rounds.
- Animations need a still version for `settings.calm`. Buttons need a `label` (screen readers) and must work by keyboard.
- Old saves must keep loading: validate new save fields where game.js reads the save.
- `Sound.play('chime', n)`: n is 0-8 only.
- Reset the canvas transform before `outline()`.
- `controls()` runs before the first frame of a new screen: never take a button's place from `View` unless you aim the camera there first, or it lands away from its picture. `T.misplaced()` finds this. Test new screens with real clicks (`T.tap`), not only `T.btn`.
- The last entry of `QUESTS` is free roam: insert new story steps before it, so finished saves continue into them.

## Files (js/)
| File | Job |
|---|---|
| bag, font | shuffle bag; 5x7 font |
| art | drawing helpers (`rect disc glow sprite text panel speech shards`), buildings, small sprites, palettes `SNOW WOOD GEM_HUES` |
| solid | `Solid.paint(parts,{yaw,size,half,top,low,rise,ink,marks,faces})` turns capsules and flat faces into a shaded pixel sprite; `crystal box drum` build faces |
| figure, deer | 3D people (hats, coats, extras) and reindeer, built with solid |
| props | big buildings, fences, carts |
| train | `POSTS` (the four mail signs), `layRails`, `Train` (`LINES`, the trains, their timetable), Dot, station furniture and buildings |
| church | the church outside and in: art, churchyard and pew props, `Church` (walls, arches, beams, seats) |
| audio | synth music and effects; `HYMNS`, organ, choir and spoken voices (`Sound.place sing chant`) |
| service | `CONGREGATION` and their looks, `Service`: the loop of prayers and hymns, captions, poses |
| life, surprises | start-screen village loop; its random big moments |
| world | areas, `PLACES`, `REGIONS`, collision, paths (`World.route`) |
| view | the camera: `View.shoot`, `X(x,y)`, `Y(y,height)`, `s(y)` scale, `ground()` screen to world, `plane()` flat picture at any height |
| map, stage | map screen; village backdrop for mini-games |
| cocoa, sled, prism, mail, trim, wardrobe | mini-games: cocoa stall, sled run (`Sled.start(true)` is the opening), mirror puzzle, night mail, tree decorating, clothes stall |
| drop, advent | Gift Drop; `Advent`, the calendar of 14 doors (`Game.visit(id, begin)` plays one thing without the story) |
| skins, manor, lantern, creak, dread | "He Sees You": painted textures, the 3D house and Santa, the WebGL2 renderer, sound placed in space, the rules |
| glass, cast, walker | shared by the first-person railway games: `Glass` WebGL2 renderer (low resolution, lowers itself), `Cast` 3D people and things, `Walker` keys, mouse, touch and `dot` |
| dash, express | `Dash` Cross the Lines; `Express` The Pole Express. Both paid through `Game.finishRail` |
| eve | `Eve`: Christmas by the real date (sleigh, midnight at the church gate, present at the door); `Eve.clock` sets a test date |
| game | walking, villagers, `QUESTS`, HUD, saving |
| title | start screen, menus, layout, main loop |

## Patterns
- `open(screen, focusId)` switches screen and rebuilds `controls`. Control: `{id,label,x,y,w,h,click,board?,disabled?}`; each becomes a transparent DOM button over the canvas. `board:true` draws the wooden sign, others draw themselves.
- New mini-game: an object with `start draw(time) update(dt) key(e) controls()`, added to `SHOWS` in game.js and index.html, opened from `things()`, paid through a `finish...` function.
- New place: add to `PLACES`. New area: `REGIONS` + the area table in world.js.
- 3D scenes: position with `View`, model with `Solid`, cache the sprites, sort by `y`, then paint.
- Finer art: `Solid.paint` pictures and any `settle(canvas)` are drawn at twice the detail by themselves (`sharpen` in art.js). Only settle a picture nobody paints on again. `View.live` and `View.stand` repaint 12 and 24 times a second, so count time with `now`, never per paint.
- Light: areas push `{x,y,up,r,level(levels),hue}` to `lights`; game.js cuts them out of the night and warms the ground. A prop's `use` can have `light glows flames bulbs`.
- An area with `indoors: true` gets walls instead of forest, no snow, and the church camera.
- localStorage: `snowbell-save`, `-settings`, `-surprises`, `-songs`, `-hymns`, `-dread`, `-calendar`, `-rails`, `-express`.

# Progress

## Built
- **Start screen**: living 3D village on an endless loop (people light bulbs, cake delivery, tree lighting), animals, footprints on clicked snow, clickable objects, random surprises, random carols, settings (music, sound, calm), and a "Created by" line that links to GitHub (`CREDIT` in title.js).
- **Village (Hollow)**: walk by click, WASD or arrows, or on touch screens a walking pad and an action button; E acts, G follows the goal, M opens the map. Villagers, cat, lamps, houses, stalls, pond.
- **Frostpine Woods**: ranger camp, glowing reindeer tracks, sled run, snowball fight with Juno, spring, hidden glade.
- **Crystal Caves**: Opal's camp, three great crystals, sleeping bear, Nutmeg's nook.
- **Every place is open from the start**: snowdrifts lie on the trails until the story clears them, but you can wade through, slowly. The story therefore clears them for other people's sake: the milk cart (north), Opal's supper sledge (east), dry socks for the passengers (south). Any spot on the map can be hopped to (green pins are new to you). Only Silver Lake (not built) and Nutmeg's nook (behind the crystal wall, opened by waking the three crystals at any time) stay shut.
- **Snowbell Station and junction** (1360 wide): two platforms, five lines with switches and moving signals, a gated crossing you wait at, engine shed with rails to the yard, ticket hall, signal box, goods yard, Dot on her turntable, tree of lost luggage. People: Marlow, Posy, Quill, Tuck, Hattie at the levers, Ticket the dog; Juniper the third reindeer.
  - Trains on a timetable (`Train` in train.js; `LINES` are y(x), `steps` say line, target, wait and the stretches `needs`ed, so two trains never share one): Number Seven (leaves with the story, then comes and goes), the Puddle Jumper (platform two to lake, caves, woods in turn; board it to ride to the caves or woods), the mail goods, the North Pole Express (passes both ways).
  - Two doors into the first-person games: the HOP stile by the levers (Cross the Lines) and the ticket hall (The Pole Express).
  - Hattie's levers call the next train early. In calm mode the trains rest in the station.
- **Snowbell Church** (east end of the Hollow): stone church with stained glass and a bell tower, walled churchyard with an iron arch, crib, lantern orchard. Walk in: nave with arches, candles, chandeliers, coloured window light, organ, choir of 4, 15 people in the pews, Vicar Wren.
  - The service never stops: bell, prayer or reading, hymn, a quiet moment, and round again. Words show at the bottom; in hymns they turn gold as they are sung.
  - To do: sit in a pew, light a candle for somebody (up to 12, saved as `candles`), kneel, play the organ, ring the bell, give bells for the roof, read the hymn board, talk to everyone.
  - Sources, all free to use: Lord's Prayer (1662 prayer book), Luke 2 and John 1 (King James Bible), our own thanksgiving. Tunes: Stille Nacht (1818), Adeste Fideles (1751), Away in a Manger (Murray, 1887), all with our own new words. Voices, organ, bell and echo are made in code: voices sing and murmur vowel shapes, not clear words.
- **Night light**: every lamp, window, fire, stall, string of lights and train carriage lights the ground around it; glitter on snow and ice, eyes between the trees, lanterns on the trails and in the caves, drips on the cave lake.
- **Map**: model of the current area and of the whole valley.
- **Opening**: a runaway sled ride at night, a storm, a crash into the dark village. Wick needs two lines, then you run and the lamps light as you pass. About a minute from New Game to lighting the tree.
- **Mini Games (advent calendar)**: 14 doors on the start screen, each straight into one game. The starred door of the day pays 10 bells extra. Bells won before there is a save wait in a purse for the next new game.
- **He Sees You** (horror, first person, WebGL2 without libraries): you are in a dark house, five bells to find, and Santa hunts you by sight. Shut your eyes and he cannot see you, but you see sounds; keep them shut too long and you doze off. Three candles are your lives. Sound comes from where he really is.
- **Cross the Lines** (dash.js, first person, WebGL2): hop over the junction row by row: snow, rails with trains, rivers with drifting ice. If something hits you, Santa's sleigh picks you up and sets you down at the start. Three lengths; best times in `snowbell-rails`.
- **The Pole Express** (express.js, first person, WebGL2): a big station hall, then a moving steam train. In each wagon one passenger is a snowman in disguise: find the one clue that is wrong and shoot it with the warm gun. A right shot adds 4 s, a wrong one costs 12 s. Last comes the driver, then the brake. If time runs out, Santa stops the train.
  - Three levels: 4, 7 or 10 passengers a wagon; 4, 5 or 6 wagons; 150, 165 or 180 s; 40, 60 or 90 bells. On the hardest the snowman changes seats in tunnels. Best times in `snowbell-express`.
  - Both draw at low resolution, about 30 pictures a second, and lower the resolution further when pictures come late, to keep a weak computer cool.
- **Snowman Night** (clock tower, or the Snowmen door): snowmen move only while you look away. They blow out lamps and turn friends into snowmen. Five snowballs a night; a friend still frozen at dawn starts the next night frozen until hugged; night 1 lasts 90 s, each later night 15 s more, up to 180 s. Plan: make this the core of the game, with days that prepare you for it. Difficulty of the new rules is not tuned yet.
- **Real Christmas** (eve.js, by the computer's own date, once the big tree is lit):
  - 24 December: the sleigh flies over the Hollow every minute or two and may drop a present (5 bells). At the candle table by the church gate you pass a flame to eight friends, midnight strikes, the sleigh crosses the church (24 bells, once a year; can be watched again that day).
  - 25 December to 6 January: a present on your doorstep, once a year: the first piece of `Eve.TREATS` you do not own, or 60 bells.
  - Try any date from the console: `Eve.clock = '2026-12-24T20:00'`, and `Eve.hurry()` for the sleigh. Saved as `eve` and `gift` (the year).
- **Finer art**: people, deer, buildings and ground are drawn at twice the detail. On slow computers the game lowers its own resolution instead of stuttering.
- **Mini-games**
  - Gift Drop: one button drops presents from the sleigh into chimneys; skip the red crosses, later some houses walk.
  - Cocoa stall: make orders, earn bells; nobody is turned away.
  - Sled: endless downhill ride seen from behind; steer, jump, dodge, collect.
  - Mirror puzzle: turn mirrors until light reaches every crystal; 4 sizes, always solvable, hints. On a 3D stone table.
  - Tree decorating: wind lights around, hang ornaments, drop the star, light it. The result stays in the village.
  - Whistle tune: hear 3, 4, then 5 notes and play them back; brings Dot to plough the south trail.
  - Night mail: flip three rail switches so each wagon rolls into the shed with its sign; mystery wagons, frozen switches, three lanterns, endless.
  - Clothes stall: try on and buy 23 hats, 19 coats, 17 scarves, 18 trousers, 17 boots, 17 extras.
- **Navigation**: gold guide lights, arrow with distance, clickable goal text, map travel, trail signs, place-name titles.

## Story steps (`quest` in the save)
0 meet Wick, 1 light six lamps, 2 decorate tree, 3 cocoa shift (Clove then gives you the shovel), 4 buy shovel (only in older saves), 5 dig north trail (trail cleared), 6 find Rowan, 7 follow tracks, 8 tell Rowan, 9 sled run, 10 snowball fight, 11 roll snowball through east drift, 12 find Opal (trail cleared), 13 wake three crystals, 14 find Nutmeg, 15 tell Opal, 16 ask Pip about the whistle, 17 whistle tune at the south drift (trail cleared), 18 find Marlow, 19 sort 8 mail wagons, 20 open the jingling wagon (Juniper), 21 tell Marlow, 22 cross the junction for Hattie, 23 catch the fake on the Express, 24 free roam (must stay last). Finished saves from before (at 22) go on with the two new steps.

## History (newest first)
1. Cross the Lines and The Pole Express in first person; story reworded for open trails, wading; station loads and runs faster.
2. Station grown into a junction with four trains; no locked places; lights on moving things fall in the right spot.
3. Christmas Eve at the church gate, sleigh flyover, present at the door.
4. Snowman Night: limited snowballs, friends stay frozen, shorter first nights.
5. Horror house, advent calendar, Gift Drop, new opening, faster walking, finer art, faster drawing.
6. Snowbell Church with its service; village extended east; new night lighting and small details in every area.
7. Snowbell Station, whistle tune, night mail.
8. Mirror puzzle in 3D, solid crystals everywhere, minimap and hovering trail names removed, two-second place names added.
9. 3D characters, clothes stall.
10. 3D reindeer, glowing tracks, tree decorating game, better navigation.
11. 3D cocoa stall, map and start screen; start-screen parallax removed.
12. 3D village, woods and caves; sled rebuilt as a behind-the-sled ride.
13. Finer pixels, exact clicks, fuller areas, shorter dialogue.
14. Crystal Caves, Frostpine Woods, map, first village, start screen.

## Not built yet
- Next: days that arm the night. Each daytime game gives one tool for Snowman Night (flask, placed mirror, Dot's plough, fairy lights, extra bell ring), with time for two or three before dusk.
- Silver Lake: on the map, with a train line towards it, but nothing to visit.
- House interiors (the church has one).
- The owner's own mini-game ideas.
- Multiplayer.

## Known limits
- Smoothness was measured as time per frame, not on real slow phones or laptops.
- He Sees You, Cross the Lines and The Pole Express need WebGL2; without it the player gets a friendly message.
- Not tested on a real phone, only at phone screen sizes.
- Mirror puzzle on a narrow phone: mirrors are about 30 px wide to tap, smaller than the usual 44 px.

## Last full check
2026-12-24 (railway work): both new games won by the test bot, also through the story; Santa's rescue and the time-out ending; an old finished save goes on at step 22; random clicking in the four outdoor areas without errors; 1600x900, 390x844, 844x390 and calm mode. A warm picture at 1600x900 takes 6-10 ms on Intel UHD 750. Not checked: long play and heat, sound by ear, real phones, difficulty with real players.

2026-12-22: random clicking in all five areas gives no errors; all 12 calendar doors open and return; a new game from the sled crash to the lit lamps; quest steps 0-22 all load, including the retired shovel step; a mirror puzzle solved at each of the four sizes; He Sees You won by the test bot, touch controls and the no-WebGL2 message. New screens seen at 1600x900, 390x844 and 844x390, horror and Gift Drop also in calm mode. Not checked: real phones, sound by ear, opening from file://, the whole story played through.

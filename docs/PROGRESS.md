# Progress

## Built
- **Start screen**: living 3D village on an endless loop (people light bulbs, cake delivery, tree lighting), animals, footprints on clicked snow, clickable objects, random surprises, random carols, settings (music, sound, calm).
- **Village (Hollow)**: walk by click, WASD or arrows; E acts, G follows the goal, M opens the map. Villagers, cat, lamps, houses, stalls, pond.
- **Frostpine Woods**: ranger camp, glowing reindeer tracks, sled run, snowball fight with Juno, spring, hidden glade.
- **Crystal Caves**: Opal's camp, three great crystals, sleeping bear, Nutmeg's nook.
- **Snowbell Station**: platform with the night train (after the story it leaves and returns by itself, gates close), ticket hall, signal box, goods yard, Dot the plough engine on her turntable, tree of lost luggage. People: Marlow, Posy, Quill, Tuck, Ticket the dog; Juniper the third reindeer.
- **Snowbell Church** (east end of the Hollow): stone church with stained glass and a bell tower, walled churchyard with an iron arch, crib, lantern orchard. Walk in: nave with arches, candles, chandeliers, coloured window light, organ, choir of 4, 15 people in the pews, Vicar Wren.
  - The service never stops: bell, prayer or reading, hymn, a quiet moment, and round again. Words show at the bottom; in hymns they turn gold as they are sung.
  - To do: sit in a pew, light a candle for somebody (up to 12, saved as `candles`), kneel, play the organ, ring the bell, give bells for the roof, read the hymn board, talk to everyone.
  - Sources, all free to use: Lord's Prayer (1662 prayer book), Luke 2 and John 1 (King James Bible), our own thanksgiving. Tunes: Stille Nacht (1818), Adeste Fideles (1751), Away in a Manger (Murray, 1887), all with our own new words. Voices, organ, bell and echo are made in code: voices sing and murmur vowel shapes, not clear words.
- **Night light**: every lamp, window, fire, stall, string of lights and train carriage lights the ground around it; glitter on snow and ice, eyes between the trees, lanterns on the trails and in the caves, drips on the cave lake.
- **Map**: model of the current area and of the whole valley.
- **Mini-games**
  - Cocoa stall: make orders, earn bells; nobody is turned away.
  - Sled: endless downhill ride seen from behind; steer, jump, dodge, collect.
  - Mirror puzzle: turn mirrors until light reaches every crystal; 4 sizes, always solvable, hints. On a 3D stone table.
  - Tree decorating: wind lights around, hang ornaments, drop the star, light it. The result stays in the village.
  - Whistle tune: hear 3, 4, then 5 notes and play them back; opens the south trail.
  - Night mail: flip three rail switches so each wagon rolls into the shed with its sign; mystery wagons, frozen switches, three lanterns, endless.
  - Clothes stall: try on and buy 23 hats, 19 coats, 17 scarves, 18 trousers, 17 boots, 17 extras.
- **Navigation**: gold guide lights, arrow with distance, clickable goal text, map travel, trail signs, place-name titles.

## Story steps (`quest` in the save)
0 meet Wick, 1 light six lamps, 2 decorate tree, 3 cocoa shift, 4 buy shovel (10 bells), 5 dig north trail (woods open), 6 find Rowan, 7 follow tracks, 8 tell Rowan, 9 sled run, 10 snowball fight, 11 roll snowball through east drift, 12 find Opal (caves open), 13 wake three crystals, 14 find Nutmeg, 15 tell Opal, 16 ask Pip about the whistle, 17 whistle tune at the south drift (station opens), 18 find Marlow, 19 sort 8 mail wagons, 20 open the jingling wagon (Juniper), 21 tell Marlow, 22 free roam (must stay last).

## History (newest first)
1. Snowbell Church with its service; village extended east; new night lighting and small details in every area.
2. Snowbell Station, whistle tune, night mail.
3. Mirror puzzle in 3D, solid crystals everywhere, minimap and hovering trail names removed, two-second place names added.
4. 3D characters, clothes stall.
5. 3D reindeer, glowing tracks, tree decorating game, better navigation.
6. 3D cocoa stall, map and start screen; start-screen parallax removed.
7. 3D village, woods and caves; sled rebuilt as a behind-the-sled ride.
8. Finer pixels, exact clicks, fuller areas, shorter dialogue.
9. Crystal Caves, Frostpine Woods, map, first village, start screen.

## Not built yet
- Silver Lake: on the map as a closed region.
- House interiors (the church has one).
- The owner's own mini-game ideas.
- Multiplayer.

## Known limits
- Not tested on a real phone, only at phone screen sizes.
- Mirror puzzle on a narrow phone: mirrors are about 30 px wide to tap, smaller than the usual 44 px.

## Last full check
2026-12-22: random clicking in all five areas gives no errors; every place, person, lamp, crystal and exit can be walked to; a save from before the church and a damaged one both load; the east snowball step still finishes. Church, churchyard and village seen at 1600x900, 390x844 and 844x390, church also in calm mode. Sound checked by measuring levels, not by ear. Not repeated: mirror puzzles, station story steps.

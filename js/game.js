'use strict';
// Playing in the village: you, your cat, the villagers, the first story and the saved game.
const Game = (() => {
  const SAVE_KEY = 'snowbell-save', WALK = 84, RUN = 128, DASH = 185, CREEP = 106, REACH = 20, LAMP_COUNT = World.LAMPS.length;
  const FRESH = { area: 'hollow', x: World.HOME[0], y: World.HOME[1], bells: 0, quest: 0, lamps: Array(LAMP_COUNT).fill(false), seen: ['home'], best: 0, sledFar: 0, mailBest: 0, gems: World.GEMS.map(() => false), closet: [], wear: Wardrobe.START, trim: null, candles: 3, eve: 0, gift: 0 };      // eve, gift: the last Christmas you spent at the church gate, and the last present you unwrapped

  /* ---------- the story so far ---------- */
  // Each step: what to do, where the arrow points, how far above that spot it floats, and which area it is in.
  const STALL = [298, 360], SHOP = [232, 230], FORT = [474, 450], HEAP = [566, 346], DRIFT = [892, 304], SOUTH = [390, 484], WAGON = [632, 452], CROSSING = [966, 306], HALL = [258, 296];
  const QUESTS = [
    { goal: () => 'Find Wick by the big tree', at: () => spotOf('wick') },
    { goal: () => `Light the lamps: ${lampsLit()} of ${LAMP_COUNT}`, tall: 56, at: () => { const dark = World.LAMPS.filter((_, i) => !state.lamps[i]); return dark.sort((a, b) => far(a) - far(b))[0]; } },
    { goal: () => 'Decorate the big tree!', tall: 134, at: () => World.TREE_AT },
    { goal: () => 'Serve cocoa with Clove', tall: 58, at: () => STALL },
    { goal: () => saving() ? `Earn bells for a shovel: ${state.bells} of ${ware().price}` : 'Buy a shovel at the toy workshop', tall: 50, at: () => saving() ? STALL : SHOP },
    { goal: () => 'Dig a path for the milk cart', at: () => DIG.at },
    { goal: () => 'Find Rowan at the campfire', area: 'woods', at: () => spotOf('rowan') },
    { goal: () => 'Follow the glowing tracks', area: 'woods', at: () => { const p = World.PRINTS.find(p => !p.lit); return p ? [p.x, p.y] : spotOf('pepper'); } },
    { goal: () => 'Tell Rowan about Pepper', area: 'woods', at: () => spotOf('rowan') },
    { goal: () => 'Ride the sled run', area: 'woods', at: () => [480, 130] },
    { goal: () => fight ? `Snowball fight: ${fight.hits} of ${HITS} hits` : 'Win a lantern from Juno', at: () => fight ? null : spotOf('juno') },
    { goal: () => !ball ? 'Smash the drift on the east trail' : ball.r < BIG ? `Roll a huge snowball: ${Math.floor((ball.r - SMALL) / (BIG - SMALL) * 100)}%` : 'Roll it into the east drift!', at: () => !ball || ball.r >= BIG ? DRIFT : [ball.x, ball.y] },
    { goal: () => 'Find Opal in the caves', area: 'caves', at: () => spotOf('opal') },
    { goal: () => `Wake the great crystals: ${gemsLit()} of ${World.GEMS.length}`, area: 'caves', tall: 52, at: () => World.GEMS.filter((_, i) => !state.gems[i]).sort((a, b) => far(a) - far(b))[0] },
    { goal: () => 'Something jingles in the east', area: 'caves', at: () => spotOf('nutmeg') },
    { goal: () => 'Tell Opal about Nutmeg', area: 'caves', at: () => spotOf('opal') },
    { goal: () => 'Ask Pip about the whistle', at: () => spotOf('pip') },
    { goal: () => echo ? `Copy the train: ${echo.round + 1} of ${ROUNDS.length}` : 'Whistle for Dot, the snow plough', at: () => echo ? null : SOUTH },
    { goal: () => 'Find Marlow on the platform', area: 'station', at: () => spotOf('marlow') },
    { goal: () => 'Sort the mail at the signal box', area: 'station', tall: 74, at: () => [604, 356] },
    { goal: () => 'One wagon is jingling', area: 'station', tall: 44, at: () => [WAGON[0], WAGON[1] + 5] },
    { goal: () => 'Tell Marlow the train can go', area: 'station', at: () => spotOf('marlow') },
    { goal: () => 'Cross the junction for Hattie', area: 'station', at: () => CROSSING },
    { goal: () => 'Catch the fake on the Express', area: 'station', tall: 80, at: () => HALL },
    { goal: () => errand()?.goal || 'Roam, ride and play', at: () => errand()?.at || null },
  ];
  // Christmas itself (eve.js) comes on top of the story, once the big tree is lit.
  const festive = () => state.quest > 2 && !visiting && !arriving && !Night.on ? Eve.day : '', waiting = () => festive() === 'morning' && state.gift !== Eve.year;
  const errand = () => festive() === 'eve' && state.eve !== Eve.year ? { goal: 'Midnight at the church', at: Eve.BY_TABLE } : waiting() ? { goal: 'Something is at your door', at: Eve.BY_DOOR } : null;
  const SHOVEL = { name: 'snow shovel', short: 'shovel', price: 10 };
  const ware = () => state.quest === 4 ? SHOVEL : null, saving = () => state.bells < SHOVEL.price;
  const DIG = { region: 'woods', at: [400, 114], done: 'The milk cart rolls again!' };      // you stand in front of the drift, not in the way out
  // In another area the arrow points at the way out.
  const step = () => Night.on ? Night.quest : QUESTS[state.quest];
  function questSpot() { const q = step(), spot = (q.area || 'hollow') === state.area ? q.at() : state.quest === QUESTS.length - 1 && !errand() ? null : (World.exits[q.area || 'hollow'] || World.exits.hollow).at; return spot || null; }
  const isOpen = region => !Night.on && World.has(region.id);      // every place that exists can be visited from the start; the story only clears the snow off its trail
  const isClear = region => isOpen(region) && state.quest >= region.clears;
  const aboutRegion = r => isOpen(r) ? r.about : `${r.about} The ice is still too thin to visit.`;
  const treeLitNow = () => state.quest > 2 && (!Night.on || Night.phase === 'dawn');
  const any = (...lines) => [lines[Math.floor(Math.random() * lines.length)]];
  // lines(): one line floats over their head; several lines open the dialogue box.
  const VILLAGERS = [
    { id: 'wick', name: 'Wick', look: 'lamplighter', home: [438, 316], roam: 14, lines: () => [
      ['One gust, and every light went out. My sandwich, too.', `Take this flame. ${LAMP_COUNT} lamps, then the big tree. Go!`],
      any('Follow the arrow to the next lamp!', 'My sandwich is in the well. Do not ask.'), ['Lights, baubles, star. Go on, make it grand!'],
      any('Look at it shine!', 'Best Christmas Eve since the goose.', 'A frog ate my sandwich.')][Math.min(state.quest, 3)] },
    { id: 'clove', name: 'Clove', look: 'baker', home: [284, 378], roam: 8, lines: () => state.quest < 3 ? ['No light, no customers!'] : any('Hop behind the counter!', 'Rule one: more cream.', 'I once served a snowman. Once.') },
    { id: 'fern', name: 'Fern', look: 'granny', home: [604, 272], roam: 14, lines: () => state.lamps[4] ? any('Bundle up, dear.', 'This scarf is nine metres long. So far.', 'I was a sled champion, you know.') : ['Who turned out the stars?'] },
    { id: 'pip', name: 'Pip', look: 'postie', home: [352, 236], roam: 18, lines: () => state.quest === 16 ? ['TOOT? That is Dot, the little snow plough!', 'Folk wade to the trains with wet socks. Take my tin whistle.', 'Copy her tune at the south drift and she will plough it.'] : state.quest === 17 ? ['Listen first. Then toot!'] : any('A parcel for "The Bear, Cave 2". Hmm.', 'Who sends a letter to a goose?', 'Forty sacks! And one of me.') },
    { id: 'juno', name: 'Juno', look: 'kidA', home: [450, 474], roam: 18, lines: () => state.quest === 10 ? ["You want my miner's lantern? Win it!", `Hit us ${HITS} times. Ready? DUCK!`] : state.quest > 10 ? any('Rematch! Some day. Not today.', 'My arm still hurts.') : any('Our fort. No grown-ups!', 'Bram eats the ammo.') },
    { id: 'bram', name: 'Bram', look: 'kidB', home: [500, 474], roam: 18, lines: () => state.quest === 10 ? ['Juno has a lantern. She never loses!'] : state.quest === 11 ? ['Fresh snow makes it bigger. BIGGER!'] : any('I am the snack captain.', 'There are HUGE tracks in the woods!') },
    { id: 'holly', name: 'Holly', look: 'singerA', home: [474, 376], roam: 4, lines: () => treeLitNow() ? any('Fa la la la laaa!', 'Noel is flat again.') : ['No tree, no tune.'] },
    { id: 'noel', name: 'Noel', look: 'singerB', home: [498, 376], roam: 4, lines: () => treeLitNow() ? any('La la la... line?', 'Merry Christmas!') : ['I cannot read this in the dark.'] },
    { id: 'biscuit', name: 'Biscuit', animal: 'dog', home: [404, 334], roam: 34, lines: () => any('Woof!', 'Woof? Woof!') },
    { id: 'deer', name: 'Deer', animal: 'deer', home: [640, 330], roam: 36, lines: () => ['Sniff, sniff.'] },
    ...[['Wooly', 104, 236], ['Bramble', 126, 250], ['Button', 146, 236]].map(([name, x, y], i) => ({ id: 'sheep' + i, name, animal: 'sheep', home: [x, y], roam: 14, reach: 46, lines: () => any('Baa.', 'Baa?', 'Baa! (It means moo.)') })),
    { id: 'rowan', area: 'woods', name: 'Rowan', look: 'ranger', home: [268, 320], roam: 6, lines: () => state.quest > 9 ? any('Pepper ate my hat. Worth it.', 'Beat your best run yet?', 'Keep an ear out for bells.') : state.quest === 5 ? ['You waded in? Brave! The milk cart is not.', 'Dig out the north trail and there is cocoa for all of us.'] : state.quest < 5 ? any('Something big walks here at night. I hope it is friendly.', 'Sled run: north-east. Scream if you like!') : [
      ['Shh! Something big walked past my tent.', 'It JINGLED. Follow those tracks.'],
      ['The tracks start west of the fire.'],
      ["Pepper? From SANTA'S team? Lost in my woods?!", 'Have 15 bells. Now go ride the sled run!'],
      ['Sled run: north-east. Hold on tight!']][Math.max(0, state.quest - 6)] },
    { id: 'pepper', area: 'woods', name: 'Pepper', animal: 'deer', harness: true, home: [120, 158], camp: [206, 300], campFrom: 8, roam: 6, lines: () => state.quest < 7 ? ['A reindeer! With bells on?'] : state.quest === 7 ? ['A lost reindeer! The tag says "Pepper".', 'Pepper smells the campfire and trots off.'] : any('Jingle!', 'Pepper eyes your hat.') },
    { id: 'ember', area: 'woods', name: 'Ember', animal: 'fox', home: [440, 386], roam: 36, lines: () => any('Yip!', 'The fox winks at your cat.') },
    { id: 'clover', area: 'woods', name: 'Clover', animal: 'rabbit', home: [346, 382], roam: 34, lines: () => ['Wiggle, wiggle.'] },
    { id: 'opal', area: 'caves', name: 'Opal', look: 'miner', home: [160, 290], roam: 8, lines: () => state.quest > 15 ? any('The bear snores in tune now.', 'I can hear the junction from here. The rocks hum along.') : state.quest === 11 ? ['You climbed OVER the drift? My supper sledge cannot.', 'It has been stuck there since Monday. Smash it, please!'] : state.quest < 11 ? any('A visitor! The rocks never visit.', 'Three giant crystals, fast asleep. Bounce some light at them!') : [
      ['A light! Finally! I have been talking to rocks.', 'Three giant crystals fell asleep. Bounce light at them!'],
      any('Turn the mirrors. Match the colours!', 'Stuck? Ask for a hint. The rocks never do.'),
      ['The east wall cracked! And it is... jingling?'],
      ['A reindeer napped through ALL of that?', 'Ha! Here, 25 bells. Come back and play any time.']][Math.max(0, state.quest - 12)] },
    { id: 'nutmeg', area: 'caves', name: 'Nutmeg', animal: 'deer', harness: true, home: [614, 250], campArea: 'woods', camp: [286, 302], campFrom: 15, roam: 6, lines: () => state.quest < 14 ? ['A reindeer in a harness, fast asleep.', 'The tag says "Nutmeg". Opal should hear about this.'] : state.quest < 15 ? ['Another one! The tag says "Nutmeg".', 'You say "campfire". Nutmeg is already gone.'] : any('Jingle jingle!', 'Nutmeg sneezes glitter.') },
    { id: 'marlow', area: 'station', name: 'Marlow', look: 'marlow', home: [452, 240], roam: 5, lines: () => state.quest === 22 ? ['Hattie lost her lunch somewhere on the far platform.', 'Four lines, all busy. She is by the levers, east of here.'] : state.quest === 23 ? ['The Pole Express has one passenger too many. In EVERY wagon.', 'Go into the ticket hall. Take the warm gun. Be polite with it.'] : state.quest > 23 ? any('Mind the gap. And the goose.', 'Right on time! Well. On a time.', 'Next stop: Silver Lake. Bring skates.') : state.quest === 17 ? ['You waded all this way? My passengers will not.', 'Whistle for Dot at the south drift. She knows the tune!'] : state.quest < 17 ? any('Welcome to the junction! Mind everything.', 'Number Seven leaves when her mail is sorted. So, never.') : [
      ['Dot cleared the trail! Passengers with DRY socks!', 'The night train is ready. The mail is NOT. It is soup.', 'Run up to the signal box and sort those wagons!'],
      ['The signal box is east. Pull the levers!'],
      ['Letters do not jingle. Go and look!'],
      ['Another reindeer? In second class?!', 'Mail sorted, stowaway found. Have 30 bells. ALL ABOARD!', 'Hattie at the levers needs a brave pair of boots, too.']][Math.max(0, state.quest - 18)] },
    { id: 'posy', area: 'station', name: 'Posy', look: 'posy', home: [432, 222], roam: 4, lines: () => any('She runs on coal and compliments.', 'Say hello to Number Seven!', 'I can toast bread on that boiler.') },
    { id: 'quill', area: 'station', name: 'Quill', look: 'quill', home: [300, 344], roam: 8, lines: () => any('I have waited since Tuesday. Lovely bench.', 'That is my suitcase. At the bottom.', 'I packed eleven hats and no socks.') },
    { id: 'tuck', area: 'station', name: 'Tuck', look: 'tuck', home: [572, 240], roam: 16, lines: () => any('Number seven! I have seen her 212 times!', 'Choo. That is train for hello.', state.mailBest ? `You sorted ${state.mailBest} wagons? I counted.` : 'I want to pull the levers!') },
    { id: 'hattie', area: 'station', name: 'Hattie', look: 'hattie', home: [908, 318], roam: 8, lines: () => state.quest === 22 ? ['My lunch is on the far platform. The trains will not stop for a sandwich.', 'Look left, look right, then hop. If a train gets you, Santa brings you back. He is very quick.'] : any('I pull the levers. The trains take the credit.', 'Four lines, one lever each, no lunch break.', 'Left for the woods, right for the caves. Never sneeze.') },
    { id: 'ticket', area: 'station', name: 'Ticket', animal: 'dog', home: [380, 340], roam: 30, lines: () => any('Woof! (All aboard.)', 'Ticket has eaten your ticket.') },
    { id: 'juniper', area: 'station', name: 'Juniper', animal: 'deer', harness: true, home: [672, 472], from: 21, campArea: 'woods', camp: [226, 344], campFrom: 22, roam: 6, lines: () => state.quest < 22 ? ['Juniper has a stamp on her nose.'] : any('Jingle! Burp.', 'Juniper is still chewing a postcard.') },
  ];
  const DOORS = { engines: ['"Shh. Number Three is dreaming of hills."'], ranger: ['"Out by the fire. R."'], workshop: ['"Busy! It is Christmas tomorrow!"'], post: ['"Closed. Buried in letters. Help."'], tower: ['Tick. Tock. Locked.'], granny: ['"Come in, dear! No, wait. Boots!"'], home: ['Home! But the night is young.'] };
  const CATCHES = ['A boot. Size: enormous.', 'A fish! It winks and leaves.', 'Somebody\'s left mitten.', 'A smaller fishing hole. How?', 'Nothing. The cat is judging you.'];

  let state = null, saved = load(), warned = false;
  let me, pet, folk, lampLevels, gemLevels, news, prints, route, goal, keys = new Set(), wish, talk, toast, titles = [], bubble, fight, ball, echo, plough, cheerUntil = 0, burstAt = 0, fade = 0, savedAt = 0, idle = 0, digs = 0;
  let jingled = 0, guide = null, following = false, shownGoal = '';                          // finding the way: the lights on the ground, and whether you walk there by yourself
  let hoverAt = -9, movedAt = 0;
  let hover = null, pointed = null, held = null, tapAt = -9, replanAt = 0;       // the pointer: where it rests, and whether it is pressed on the ground

  /* ---------- saving ---------- */
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY)), whole = v => Number.isInteger(v) && v >= 0;
      if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.y) || !whole(s.bells) || !whole(s.best) || !whole(s.quest) || s.quest >= QUESTS.length) return null;
      const gems = World.GEMS.map((_, i) => s.quest > 13 || s.gems?.[i] === true);      // older saves have no crystals
      if (!Array.isArray(s.lamps) || s.lamps.length !== LAMP_COUNT || !Array.isArray(s.seen)) return null;
      // Older saves know nothing of areas, coats or long rides.
      const area = World.has(s.area) ? s.area : 'hollow';
      return { area, candles: whole(s.candles) && s.candles < 13 ? s.candles : 3, eve: whole(s.eve) ? s.eve : 0, gift: whole(s.gift) ? s.gift : 0, trim: Trim.check(s.trim), sledFar: whole(s.sledFar) ? s.sledFar : 0, mailBest: whole(s.mailBest) ? s.mailBest : 0, ...Wardrobe.check(s), gems, x: s.x, y: s.y, bells: s.bells, best: s.best, quest: s.quest, lamps: s.lamps.map(v => v === true), seen: PLACES.map(p => p.id).filter(id => s.seen.includes(id)) };
    } catch { return null; }                             // no save, or not one of ours
  }
  function save() {
    if (!state || Night.on || visiting || arriving) return;   // a snowman night or a calendar door never touches your village
    state.x = Math.round(me.x); state.y = Math.round(me.y);
    saved = structuredClone(state); savedAt = now; store();
  }
  function store() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); }
    catch { if (!warned) { warned = true; say('This browser will not keep your save'); } }
  }

  /* ---------- starting and leaving ---------- */
  function begin(from) {
    Surprises.stop();
    state = structuredClone(from || FRESH);
    me = { flip: false, view: 'down', stride: 0 }; dress(); Trim.wear(state.trim);
    lampLevels = [...state.lamps.map(Number), +treeLitNow()]; gemLevels = state.gems.map(Number); news = '';
    toast = null; cheerUntil = digs = 0;
    arrive(state.area, [state.x, state.y]);
    arriving = null;
    if (from) { open('village'); return save(); }
    state.bells += Advent.spend(); titles = []; arriving = { at: null }; arrive('hollow', [410, 338]); titles = []; pet.x = me.x - 14; lampLevels.fill(1);                       // a new game starts on a runaway sled; the village is still lit when you fall into it
    Sled.start(true); open('sled');
  }
  let arriving = null;                                   // the crash landing: at = when you hit the snow
  function crash(bells) {
    state.bells += bells; sparks.length = 0; arriving.at = now; arriving.dark = false; me.view = 'down'; perform('crouch', 1.1); open('village');
    for (let i = 0; i < 3; i++) splat(me.x + (i - 1) * 8, me.y, 24); Sound.play('boom'); chat('Oof. Meow.', me);
  }
  function updateArrival() {
    const t = now - arriving.at;
    if (!arriving.dark) lampLevels.fill(1);
    if (!arriving.dark && t > 1.5) { arriving.dark = true; Sound.play('launch'); chat('WHOOOSH!', [me.x, me.y - 40]); }
    if (t < 3) return;
    arriving = null; tell('Wick', ['One gust, and every light went OUT! My sandwich, too.', `Take my flame. RUN past the ${LAMP_COUNT} lamps to light them!`], () => { me.pose = null; advance(1); Sound.play('light'); });
  }
  /* ---------- the snowman night: played on a copy of your village (night.js has the rules) ---------- */
  let fromTitle = false, told = '';
  /* ---------- a door of the calendar: one game, played at once on a copy of your village (advent.js has the doors) ---------- */
  let visiting = null;
  function visit(id, begin) {
    Surprises.stop(); const base = structuredClone(saved || FRESH), story = { fight: 10, whistle: 17 }[id] ?? QUESTS.length - 1;
    visiting = { id, had: base.bells, over: 0 };
    state = { ...base, area: 'hollow', quest: story, lamps: Array(LAMP_COUNT).fill(true), gems: World.GEMS.map(() => true) };
    me = { flip: false, view: 'down', stride: 0 }; dress(); Trim.wear(state.trim);
    lampLevels = [...state.lamps.map(Number), 1]; gemLevels = state.gems.map(Number); news = ''; toast = null; cheerUntil = digs = 0;
    arrive('hollow', id === 'whistle' ? SOUTH : [FORT[0], FORT[1] + 42]); titles = []; fade = 0;
    if (begin) return begin();
    open('village'); if (id === 'fight') startFight(); else startEcho();
  }
  function bowOut(bells, line) { visiting.over = now + 2.6; state.bells += bells; cheerUntil = now + 2.6; burstAt = now; Sound.play('tree'); say(line); }
  function comeBack() {                                  // home to the calendar, with the bells, the records and the new clothes
    const { id, had } = visiting, won = state.bells - had + Advent.played(id); visiting = null;
    if (saved) { for (const k of ['best', 'sledFar', 'mailBest', 'trim', 'closet', 'wear']) saved[k] = state[k]; saved.bells = Math.max(0, saved.bells + won); store(); } else if (won > 0) Advent.save(won);
    stop(); sparks.length = 0; fight = echo = plough = null; state = null; Advent.arrive(won); open('calendar', id);
  }
  function midnight(n = 1) {
    if (!Night.on) { fromTitle = !state; save(); }
    Surprises.stop(); Night.on = true;
    state = { ...structuredClone(saved || FRESH), area: 'hollow', quest: QUESTS.length - 1, lamps: Array(LAMP_COUNT).fill(true) };
    me = { flip: false, view: 'down', stride: 0 }; dress(); Trim.wear(state.trim);
    lampLevels = [...state.lamps.map(Number), 0]; gemLevels = state.gems.map(Number); news = ''; toast = null; cheerUntil = digs = 0;
    arrive('hollow', [396, 340]); folk = folk.filter(f => LOOKS[f.look] && ['clove', 'wick', 'pip', 'holly', 'fern', 'juno'].includes(f.id));
    titles = []; arriveAt(`Night ${n}`, 'Midnight');
    Night.start(n, { me, folk, cat: pet, lamps: state.lamps, chat, say, splat, perform, stop, bank, over: () => open('nightover') });
    open('village');
  }
  /* ---------- Christmas, by the real calendar ---------- */
  function gather() {
    stop(); arrive('hollow', Eve.YOU); titles = []; news = ''; folk = Eve.cast([...VILLAGERS, ...CONGREGATION].filter(v => v.id === 'wren' || state.quest > regionOf(v.area || 'hollow').clears));
    pet.x = me.x - 17; pet.y = me.y + 2;
    Eve.start({ me, folk, chat, world: drawWorld, bubble: drawBubble, cheer: seconds => { cheerUntil = now + seconds; burstAt = now + .4; }, finish: goodnight }); open('eve');
  }
  function goodnight(seen) {
    const first = seen && state.eve !== Eve.year; Eve.stop(); cheerUntil = 0; sparks.length = 0;
    if (first) { state.eve = Eve.year; state.bells += 24; }
    arrive('hollow', Eve.YOU); titles = []; open('village'); save(); if (first) say('24 bells! Now sleep. He checks.');
  }
  function unwrap() {
    const treat = Eve.TREATS.find(([kind, id]) => !state.closet.includes(`${kind}:${id}`)), name = treat && Wardrobe.STOCK[treat[0]].find(p => p[0] === treat[1])[1];
    state.gift = Eve.year; if (treat) state.closet.push(treat.join(':')); else state.bells += 60;
    save(); splat(...Eve.DOORSTEP, 16); Sound.play('tree'); perform('cheer', 1.6);
    tell('To you, from S.', [name ? `${name}! It fits. How does he know?` : 'You own everything. So here are 60 bells.', 'P.S. The cat was good too. Mostly.'], () => { if (treat) wear({ ...state.wear, [treat[0]]: treat[1] }); perform('cheer', 1.4); });
  }
  function bank(bells) { if (!saved) { Advent.save(bells); return false; } saved.bells += bells; store(); return true; }
  function goHome() { Night.stop(); sparks.length = 0; if (fromTitle) { state = null; Advent.played('night'); Advent.arrive(); open('calendar', 'night'); } else begin(saved); }
  function arrive(area, spot) {                         // step into an area; everything that lives there wakes up
    World.enter(area); state.area = area; titles = []; arriveAt(areaName(area)); sparks.length = 0; prints = []; fade = 1; guide = null; for (const p of World.PRINTS) p.lit = 0;
    if (area === 'hollow') for (const r of REGIONS) World.drifts[r.id]?.set(isClear(r), isOpen(r));
    if (area === 'caves') World.drifts.wall.set(state.quest > 13 || allAwake());
    if (area === 'station') { Train.reset(); World.objects.sort((a, b) => a.y - b.y); }
    const end = World.route(...World.start, ...spot).pop();                                        // never wake up inside a wall or a fence
    const [x, y] = end && Math.hypot(end[0] - spot[0], end[1] - spot[1]) < 2 ? spot : World.start;
    Object.assign(me, { x, y, vx: 0, vy: 0, speed: 0, walked: 0, trail: [], moving: false, seat: null, pose: null });
    fight = bubble = echo = plough = null; ball = area === 'hollow' && state.quest === 11 ? freshBall() : null;
    pet = { x: x - 12, y: y + 1, flip: false, moving: false, stride: 0 };
    const settled = v => v.camp && state.quest >= v.campFrom;                                     // found reindeer move to Rowan's camp
    if (area !== 'church') Service.enter(false);
    Church.candles = state.candles;
    folk = [...VILLAGERS, ...CONGREGATION].filter(v => state.quest >= (v.from || 0) && ((settled(v) && v.campArea) || v.area || 'hollow') === area).map(v => { const home = settled(v) ? v.camp : v.home; return { ...v, home, x: home[0], y: home[1], wait: Math.random() * 4, to: null, view: 'down', stride: 0, flip: home[0] > World.WIDTH / 2 }; });
    stop(); if (area === 'church') Service.enter(true);
    Eve.reset(); if (area === 'hollow' && !news && errand() && told !== Eve.day) { told = Eve.day; news = told === 'eve' ? 'Everyone meets at the church tonight!' : 'Merry Christmas! Look by your door'; }
  }
  function travel(area, from = state.area) {
    const onward = following;
    arrive(area, World.arrival(area, from)); Sound.play('jingle');
    open('village'); save();
    if (onward) follow();
  }
  function leave() { if (Night.on) return goHome(); if (visiting) return comeBack(); save(); Service.enter(false); state = null; sparks.length = 0; open('title', 'continue'); }
  function stop() { keys.clear(); thumb = null; following = false; route = []; goal = wish = held = null; if (me) me.vx = me.vy = me.speed = 0; }

  /* ---------- talking ---------- */
  function tell(name, pages, then) { stop(); talk = { name, pages, page: 0, then, at: now }; open('talk'); }
  function nextPage() {
    const full = talk.pages[talk.page].length;
    if (!settings.calm && (now - talk.at) * 45 < full) { talk.at = -99; return; }
    Sound.play('move');
    if (++talk.page < talk.pages.length) { talk.at = now; buildControls(); return; }
    const { then } = talk; talk = null;
    open('village'); then?.();
  }
  // A line that floats over someone's head and never gets in the way.
  function chat(s, over) { bubble = { s, over, until: now + 1.4 + s.length * .055 }; announce(s); }
  function say(s) { toast = { s, until: now + 3 }; announce(s); }
  const announce = s => { document.getElementById('say').textContent = s; };

  /* ---------- things you can do ---------- */
  const far = ([x, y]) => Math.hypot(x - me.x, y - me.y);
  const spotOf = id => { const f = folk.find(v => v.id === id); return [f.x, f.y]; };
  const lampsLit = () => state.lamps.filter(Boolean).length;
  const gemsLit = () => state.gems.filter(Boolean).length;
  function advance(quest) { state.quest = quest; save(); announce(QUESTS[quest].goal()); }
  const AFTER = {                                        // what a conversation leads to, by story step
    wick: { 0: () => { advance(1); Sound.play('light'); } },
    juno: { 10: () => startFight() },
    pip: { 16: () => { advance(17); Sound.play('toot', 1); } },
    marlow: { 18: () => { advance(19); Sound.play('light'); }, 21: () => { state.bells += 30; advance(22); perform('cheer', 1.6); Train.leave(); say('There she goes!'); } },
    rowan: { 6: () => { advance(7); Sound.play('light'); }, 8: () => { state.bells += 15; advance(9); Sound.play('tree'); } },
    pepper: { 7: () => { advance(8); arrive('woods', [me.x, me.y]); Sound.play('jingle'); save(); } },
    opal: { 12: () => { advance(13); Sound.play('light'); crackWall(); }, 15: () => { state.bells += 25; advance(16); Sound.play('tree'); } },
    nutmeg: { 14: () => { advance(15); arrive('caves', [me.x, me.y]); Sound.play('jingle'); save(); } },
  };
  function perform(name, seconds, x) { me.pose = { name, from: now, until: now + seconds }; if (x !== undefined) { me.view = 'side'; me.flip = x < me.x; } }
  function dig() {
    const { region, at: [x, y], done } = DIG; Sound.play('crunch'); perform('dig', .5, x + (me.x < x ? 1 : -1));
    if (!settings.calm) for (let i = 0; i < 18; i++) sparks.push({ x: x + (Math.random() - .5) * 40, y: y - 10, vx: (Math.random() - .5) * 70, vy: -30 - Math.random() * 40, drag: 1, grav: 130, life: .7 + Math.random() * .4, c: i % 2 ? '#dcebf5' : '#b4cee6', size: 1 + i % 2 });
    if (++digs < 4) return announce(`Digging, ${digs} of 4`);
    digs = 0; advance(state.quest + 1); World.drifts[region].set(true, true); Sound.play('tree'); say(done);
  }
  function buy() {
    if (!ware() || saving()) return;
    state.bells -= SHOVEL.price; Sound.play('tree'); advance(5); open('village'); say('You got a shovel! Go dig');
  }
  const dress = () => { LOOKS.player = Wardrobe.lookOf(state.wear); };
  function wear(clothes) { state.wear = clothes; dress(); save(); }
  function buyClothes(bells, pieces, clothes) { state.bells -= bells; state.closet.push(...pieces); wear(clothes); }
  function shopClothes() { stop(); sparks.length = 0; Wardrobe.start(); open('wardrobe'); }

  /* ---------- the snowball fight: Juno and Bram pop up behind their walls ---------- */
  const HITS = 6, WALLS = [446, 502];
  function startFight() {
    fight = { hits: 0, balls: [], kids: ['juno', 'bram'].map((id, i) => ({ f: folk.find(f => f.id === id), wall: WALLS[i], up: 0, out: false, next: now + .6 + i * .7 })) };
    for (const k of fight.kids) { k.f.x = k.wall; k.f.y = 441; k.f.to = null; }
    route = World.route(me.x, me.y, FORT[0], FORT[1] + 42); say('Click a kid to throw! Or press E');
  }
  function toss(x0, y0, x1, y1, mine) { fight.balls.push({ x0, y0, x1, y1, t: 0, takes: Math.hypot(x1 - x0, y1 - y0) / (mine ? 230 : 120) + .1, mine }); Sound.play('move'); }
  function throwAt(x, y) {
    if (now < (me.throwAt || 0)) return;
    me.throwAt = now + .28; perform('throw', .36, x);
    const k = fight.kids.filter(k => k.up > .2).sort((a, b) => Math.hypot(a.f.x - x, 428 - y) - Math.hypot(b.f.x - x, 428 - y))[0];
    if (k && Math.abs(k.f.x - x) < 15 && Math.abs(428 - y) < 24) { x = k.f.x; y = 430; }                                      // a little help with the aim
    toss(me.x, me.y - 14, x, y, true);
  }
  const splat = (x, y, n = 12) => { for (let i = 0; i < n; i++) sparks.push({ x, y, vx: (Math.random() - .5) * 80, vy: -10 - Math.random() * 50, drag: 1.5, grav: 150, life: .35 + Math.random() * .3, c: i % 2 ? '#ffffff' : '#b4cee6', size: 1 + i % 2 }); };
  function updateFight(dt) {
    if (far(FORT) > 170) { if (visiting) return comeBack(); fight = null; for (const id of ['juno', 'bram']) { const f = folk.find(v => v.id === id); [f.x, f.y] = f.home; } return say('Juno: "Running away? HA!"'); }
    for (const k of fight.kids) {
      if (now > k.next) {
        k.out = !k.out; k.next = now + (k.out ? 1.2 + Math.random() * .7 : .5 + Math.random() * .8); k.throws = k.out && Math.random() < .6 ? now + .55 : 0;
        if (k.out) k.f.x = k.wall + Math.round((Math.random() - .5) * 24);
      }
      k.up = Math.max(0, Math.min(1, k.up + (k.out ? 1 : -1) * dt * 7));
      if (k.throws && now > k.throws) { k.throws = 0; if (k.out) toss(k.f.x, 428, me.x, me.y - 10, false); }
    }
    for (const b of fight.balls) {
      b.t += dt / b.takes;
      if (b.t < 1) continue;
      splat(b.x1, b.y1); Sound.play('crunch');
      const k = b.mine && fight.kids.find(k => k.up > .25 && Math.abs(k.f.x - b.x1) < 11 && b.y1 > 408 && b.y1 < 450);
      if (k) { fight.hits++; k.out = false; k.throws = 0; k.next = now + .9; Sound.play('chime', fight.hits); chat(['Hey!', 'Oof!', 'My hat!', 'Lucky!', 'Brrr!', 'Truce!'][fight.hits - 1], k.f); }
      if (!b.mine && Math.hypot(me.x - b.x1, me.y - 10 - b.y1) < 11) { perform('crouch', .5); Sound.play('pop'); chat('Splat!', me); }
    }
    fight.balls = fight.balls.filter(b => b.t < 1);
    if (fight.hits < HITS) return;
    for (const k of fight.kids) [k.f.x, k.f.y] = k.f.home;
    if (visiting) { fight = null; return bowOut(10, 'You won! 10 bells'); }
    fight = null; ball = freshBall(); advance(11); Sound.play('tree');
    tell('Juno', ['Okay, okay! The lantern is yours.', 'Opal has no supper: her sledge is stuck in the east drift. Roll a HUGE snowball into it!']);
  }

  /* ---------- the whistle: a train behind the drift plays a tune, and you play it back ---------- */
  const ROUNDS = [3, 4, 5], NOTES = [['Low', '#67b7ff'], ['Middle', '#ffd86b'], ['High', '#ff8a8a']];
  function startEcho() { stop(); me.view = 'down'; echo = { round: 0, notes: [] }; newTune(); }
  function newTune(again) {
    if (!again) { const tune = []; for (let i = 0; i < ROUNDS[echo.round]; i++) { let n; do n = Math.floor(Math.random() * 3); while (i > 1 && n === tune[i - 1] && n === tune[i - 2]); tune.push(n); } echo.tune = tune; }
    Object.assign(echo, { step: 0, copying: false, at: now + .9, lit: null }); buildControls();
  }
  function sing(i, own) { Sound.play('toot', i + (own ? 3 : 0)); echo.lit = { i, until: now + .38 }; echo.notes.push({ i, own, at: now }); announce(NOTES[i][0]); }
  function updateEcho() {
    if (far(SOUTH) > 60) { if (visiting) return comeBack(); echo = null; buildControls(); return say('Come back when you feel musical'); }
    echo.notes = echo.notes.filter(n => now - n.at < 1.6);
    if (now < echo.at) return;
    if (echo.won) { if (echo.round + 1 < ROUNDS.length) { echo.round++; echo.won = false; newTune(); } else callDot(); return; }
    if (echo.copying) return;
    if (echo.step < echo.tune.length) { sing(echo.tune[echo.step++]); echo.at = now + (settings.calm ? .8 : .58); }
    else { echo.copying = true; echo.step = 0; buildControls(); announce('Your turn'); }
  }
  function blow(i) {
    if (!echo?.copying || echo.won) return;
    sing(i, true); perform('reach', .35);
    if (i !== echo.tune[echo.step]) { chat(any('Pffft.', 'The train sounds confused.', 'That was a duck.')[0], me); echo.at = now + 1; newTune(true); echo.at = now + 1.6; return; }
    if (++echo.step < echo.tune.length) return;
    echo.won = true; echo.at = now + .9; Sound.play('star');
  }
  function callDot() {                                   // Dot, the plough engine, comes through the drift
    echo = null; plough = { at: now, through: false }; Sound.play('toot', 2); buildControls();
  }
  function updatePlough() {
    const t = now - plough.at;
    if (!plough.through && t > 1) { plough.through = true; for (let i = 0; i < 7; i++) splat(SOUTH[0] - 21 + i * 7, 500, 14); World.drifts.station.set(true, true); Sound.play('boom'); if (visiting) bowOut(10, 'It is Dot, the plough! 10 bells'); else advance(18); perform('cheer', 1.4); buildControls(); chat('A tiny snow plough?!', me); }
    if (t > 4.4) plough = null;
  }
  function drawEcho() {
    const x = View.X(SOUTH[0], 508), y = View.Y(508, 16);
    for (const n of echo.notes) { const t = (now - n.at) / 1.6, side = n.own ? me.x - SOUTH[0] : 0; g.globalAlpha = 1 - t; note(g, Math.round(x + side + (n.i - 1) * 16 + (settings.calm ? 0 : Math.sin(t * 7) * 3)), Math.round(y - 8 - n.i * 7 - t * 22), NOTES[n.i][1]); g.globalAlpha = 1; }
    if (!echo.copying && !echo.won) speech(g, 'Listen...', W >> 1, H - 74);
    for (const c of controls) if (c.tone !== undefined) {
      const lit = echo.lit?.i === c.tone && now < echo.lit.until, ink = NOTES[c.tone][1], on = echo.copying && !echo.won;
      rect(g, c.x - 1, c.y - 1, c.w + 2, c.h + 2, WOOD.line); rect(g, c.x, c.y, c.w, c.h, lit ? ink : isHot(c) && on ? '#c98a52' : WOOD.light); rect(g, c.x, c.y, c.w, 1, WOOD.hi); rect(g, c.x, c.y + c.h - 2, c.w, 2, WOOD.dark);
      const ny = c.y + 15 - c.tone * 5; for (let l = 0; l < 3; l++) rect(g, c.x + 4, c.y + 8 + l * 5, c.w - 8, 1, lit ? '#8a5a3c' : WOOD.mid); note(g, c.x + (c.w >> 1) - 2, ny, lit ? '#4a2a2c' : ink); textCentered(g, String(c.tone + 1), c.x + c.w / 2, c.y + c.h - 11, on ? '#fff3dc' : '#c98a52');
      if (lit) glow(g, c.x + (c.w >> 1), c.y + (c.h >> 1), 30, ink, .5);
    }
  }

  /* ---------- the giant snowball: it grows on fresh snow and flattens the east drift ---------- */
  const SMALL = 5, BIG = 13;
  const freshBall = () => ({ x: 622, y: 332, r: SMALL, turn: 0 });
  function pushBall(dx, dy) {                            // you have just walked by dx, dy. Touch the ball and it stays in front of your mittens, swinging round as you turn
    const room = ball.r * .8 + 6, n = Math.hypot(dx, dy);
    if (n < .01) return;
    if (!ball.held) { if (now < (ball.freeAt || 0) || far([ball.x, ball.y]) > room) return; ball.held = true; ball.angle = Math.atan2(ball.y - me.y, ball.x - me.x); ball.stuck = 0; }
    const fits = a => { const x = me.x + Math.cos(a) * room, y = me.y + Math.sin(a) * room, w = ball.r * .5; return World.free(x, y) && World.free(x - w, y) && World.free(x + w, y); };
    const heading = Math.atan2(dy, dx), turn = Math.atan2(Math.sin(heading - ball.angle), Math.cos(heading - ball.angle)), most = 7 * frameTime;
    let angle = ball.angle + Math.max(-most, Math.min(most, turn));
    if (!fits(angle)) {
      ball.stuck += frameTime;
      if (ball.stuck > .25 && fits(heading)) angle = heading;                                         // lift it past a corner
      else { me.x -= dx; me.y -= dy; if (ball.stuck > .6) { ball.held = false; ball.freeAt = now + 1.2; } return; }                                                                // or let go of it
    }
    ball.stuck = 0; ball.angle = angle;
    const x = me.x + Math.cos(angle) * room, y = me.y + Math.sin(angle) * room, rolled = Math.min(4, Math.hypot(x - ball.x, y - ball.y));
    ball.x = x; ball.y = y; ball.turn += rolled / ball.r; ball.pushed = now;
    if (World.kind(ball.x, ball.y) === 'snow') ball.r = Math.min(BIG, ball.r + rolled * .045);
  }
  function hitDrift() {
    if (Math.hypot(ball.x - DRIFT[0], ball.y - DRIFT[1]) > 28 + ball.r) return;
    if (ball.r < BIG) { if (now > (ball.told || 0)) { ball.told = now + 4; say('Too small! Roll it on fresh snow'); } return; }
    for (let i = 0; i < 5; i++) splat(DRIFT[0] - 14 + i * 7, DRIFT[1] - 6, 14);
    ball = null; stop(); World.drifts.caves.set(true, true); advance(12); Sound.play('boom'); perform('cheer', 1.4); say('KABOOM! Supper for Opal is on its way!');
  }
  function drawBall(p, { x, y, r, turn }, shade = true) {
    x = Math.round(x); y = Math.round(y); const R = Math.round(r);
    if (shade) disc(p, x - 2, y, R + 1, '#3c5a92', .35); disc(p, x, y - R + 1, R + 1, '#33508a'); disc(p, x, y - R + 1, R, SNOW.shade); disc(p, x, y - R + 1, R - 1, SNOW.mid); disc(p, x + 1, y - R, Math.max(1, R - 2), SNOW.light); disc(p, x + Math.round(R * .3), y - R - Math.round(R * .3), Math.max(1, Math.round(R * .45)), SNOW.hi);
    for (let i = 0; i < 6; i++) { const a = turn + i * 1.05, h = Math.sin(a); if (Math.cos(a) > 0) rect(p, x + Math.round((noise(i, 5) - .5) * R * 1.3), y - R + 1 + Math.round(h * R * .8), 2, 1, i % 2 ? SNOW.shade : WOOD.light); }
  }

  function finishRun(bells, metres) {                    // true for a new longest ride
    const record = metres > state.sledFar;
    state.bells += bells; if (record) state.sledFar = metres;
    if (state.quest === 9) advance(10); else save();
    return record;
  }
  const allAwake = () => gemsLit() === World.GEMS.length;
  function crackWall() { if (allAwake()) { if (state.quest > 11) advance(14); World.drifts.wall.set(true); news = 'CRACK! The east wall opened'; } }      // the crystals open it at any point of the story
  function finishPuzzle(i, bells) {                      // true when this wakes a great crystal
    const woke = state.quest < 14 && !state.gems[i];
    state.bells += bells; if (woke) state.gems[i] = true;
    if (woke) crackWall(); save();
    return woke;
  }
  function solve(i) {
    stop(); sparks.length = 0; Prism.start(i, state.gems[i] ? 3 : gemsLit()); open('prism');
  }
  function greet(f) {
    f.to = null; f.wait = 3; face(f, me.x - f.x, 0); f.happy = now + 1.4; face(me, f.x - me.x, (f.y - me.y) * .3);
    if (f.fixed) { Sound.play('hello'); return chat(f.lines()[0], f); }
    if (f.animal) perform('crouch', .9); else perform('wave', .8);
    Sound.play({ dog: 'woof', deer: 'jingle', fox: 'pop', rabbit: 'pop', sheep: 'pop' }[f.animal] || 'hello');
    const lines = f.lines(), then = AFTER[f.id]?.[state.quest];
    if (then || lines.length > 1) tell(f.name, lines, then); else chat(lines[0], f);
  }
  function lightLamp(i) {
    const [x, b] = World.LAMPS[i];
    if (state.quest === 0) return chat('It needs a flame. Find Wick!', [x, b - 24]);
    state.lamps[i] = true; Sound.play('light'); perform('reach', .7, x);
    if (!settings.calm) for (let k = 0; k < 16; k++) sparks.push({ x: x + 1, y: b - 42, foot: b, vx: (Math.random() - .5) * 40, vy: -10 - Math.random() * 30, drag: 1, grav: 40, life: .8 + Math.random() * .6 });
    if (lampsLit() === LAMP_COUNT) { advance(2); say('Every lamp is lit! Now the tree'); } else { save(); announce(QUESTS[1].goal()); }
  }
  function brushLamps() {                                // with the flame in hand, running past is enough
    if (state.quest === 1 && !Night.on && !visiting) World.LAMPS.forEach(([x, b], i) => { if (!state.lamps[i] && far([x + 1, b + 4]) < 30) lightLamp(i); });
  }
  function startTrim() { stop(); sparks.length = 0; Trim.start(state.quest === 2); open('trim'); }
  function keepTrim(trim) { state.trim = trim; Trim.wear(trim); save(); }
  function finishTrim(trim, bells) {
    state.bells += bells; keepTrim(trim); sparks.length = 0; open('village');
    if (state.quest === 2) lightTree(); else say(`You earned ${bells} bells`);
  }
  function lightTree() {
    advance(3); cheerUntil = now + 9; burstAt = now + .6;
    Sound.play('tree'); say('The big tree is lit!');
  }
  function startShift() { stop(); Cocoa.start(); open('cocoa'); }
  function finishShift(earned) {
    state.bells += earned; state.best = Math.max(state.best, earned);
    if (state.quest === 3) { advance(5); news = 'Clove lends you a shovel. The milk cart is stuck!'; } else save();
  }
  function startMail() { stop(); sparks.length = 0; Mail.start(); open('mail', 'near'); }
  function finishMail(sorted, bells, needed) {                   // true for a new best night
    const record = sorted > state.mailBest;
    state.bells += bells; if (record) state.mailBest = sorted;
    if (state.quest === 19 && sorted >= needed) { advance(20); news = 'Psst! A wagon in the yard jingles'; } else save();
    return record;
  }
  const EXTRA = { dash: 22, express: 23 };                 // the two games in the first person, and the story step each one finishes
  function finishRail(id, bells, won) {                    // false when there is no village to take the bells to yet
    if (!state) return bank(bells);
    state.bells += bells;
    if (won && state.quest === EXTRA[id]) { advance(state.quest + 1); news = id === 'dash' ? 'The Pole Express is in! Marlow looks pale' : 'The Express is safe. Nobody saw a thing'; } else save();
    return true;
  }
  function openWagon() {
    splat(WAGON[0], WAGON[1], 20); advance(21); arrive('station', [me.x, me.y]); Sound.play('jingle'); save();
    tell('Juniper', ['A reindeer, up to her ears in postcards!', 'The tag says "Juniper". That makes three.']);
  }
  function finishEarly(earned) { state.bells += earned; save(); }
  const petCat = () => { pet.happy = now + 1.8; perform('crouch', 1, pet.x); Sound.play('meow'); };
  const LINE_TO = { woods: 'Frostpine Woods', caves: 'Crystal Caves', lake: 'Silver Lake' };
  function hopOn(to) {                                   // the little train takes you there
    if (to === 'lake') return chat('To Silver Lake? Thin ice! Take the next one.', me);
    stop(); travel(to); Sound.play('toot', 1); say(`All change! ${LINE_TO[to]}`);
  }
  const USES = {                                         // props that do more than say something
    sit(p) { stop(); me.pew = false; me.seat = [p.x, p.y]; me.x = p.x; me.y = p.y + 4; me.trail = []; me.view = 'down'; Sound.play('tap'); },
    flop(p) { splat(p.x, p.y - 12, 16); Sound.play('crunch'); perform('cheer', 1); chat('Fwump!', me); },
    fish(p) { perform('crouch', 1.2, p.x); Sound.play('pop'); chat(CATCHES[Math.floor(Math.random() * CATCHES.length)], me); },
    pew(p) {                                             // slide in at the nearest free seat; the first tap of a key stands you up again
      const free = Church.SEATS.filter(([x, y]) => y === p.y - 5 && Math.abs(x - p.x) < 40 && !folk.some(f => Math.hypot(f.x - x, f.y - y) < 8)).sort((a, b) => Math.abs(a[0] - me.x) - Math.abs(b[0] - me.x))[0];
      if (!free) return chat('Full. Try the next row.', [p.x, p.y - 20]);
      stop(); me.seat = free; me.pew = true; me.x = free[0]; me.y = p.y - 9; me.trail = []; me.view = 'up'; Sound.play('tap');
    },
    kneel(p) { me.view = 'up'; perform('pray', 3.2); Sound.play('light'); chat(any('You think of someone far away.', 'A quiet wish. It goes up with the candle smoke.', 'You ask for snow. Well. More snow.')[0], me); void p; },
    votive(p) {
      perform('reach', .8, p.x);
      if (state.candles > 11) { Sound.play('chime', 8); return chat('Every candle is lit. Look at that.', [p.x, p.y - 30]); }
      Church.candles = ++state.candles; Sound.play('light'); save(); chat(['For somebody far away.', 'For somebody you miss.', 'For the bear. Sleep well.', 'For whoever is out on the road.'][state.candles % 4], [p.x, p.y - 30]);
    },
    organ(p) { Sound.play('organ', p.key = ((p.key ?? -1) + 1) % 5); perform('reach', .5, p.x); chat(any('HOOOONK. Mr. Bellows winces.', 'That was a very low note. The pews agree.', 'One toot. He allows it.')[0], [p.x, p.y - 44]); },
    give(p) {
      if (!state.bells) return chat('Empty pockets. The box forgives you.', [p.x, p.y - 20]);
      state.bells--; Sound.play('jingle'); save(); chat('Clink! For the roof. It is always the roof.', [p.x, p.y - 20]);
    },
    hymns() { const h = Service.hymn, half = Math.ceil(h.lines.length / 2), words = l => l.map(v => v.words).join(' '); tell('Hymn board', [`Tonight: "${h.title}"`, words(h.lines.slice(0, half)), words(h.lines.slice(half))]); },
    board(p) { const s = [state.best ? `Best cocoa shift: ${state.best} bells` : 'WANTED: cocoa server. Ask Clove', state.sledFar ? `Longest sled ride: ${state.sledFar} m` : 'LOST: one mitten. Left. Sad.', 'Do NOT feed the bear. He knows why.']; chat(s[p.read = ((p.read ?? -1) + 1) % 3], [p.x, p.y - 20]); },
    times(p) { const to = Train.boarding; chat([to ? `Platform two: ${LINE_TO[to]}. All aboard!` : 'Platform two: any minute now.', '22:00 North Pole. Delayed: reindeer on the line.', '22:30 The Moon. Bring a scarf.', '23:00 Bed. Always on time.'][p.read = ((p.read ?? -1) + 1) % 4], [p.x, p.y - 28]); },
    lever(p) { perform('reach', .6, p.x); Sound.play('clank'); chat(Train.call() || (settings.calm ? 'A quiet night. The trains are resting.' : 'Every line is busy. Wait for it...'), [p.x, p.y - 24]); },
  };

  /* ---------- everything you can use ----------
     at = where it stands, box = the area its picture covers, paint(p) = its picture. The pointer is tested against the
     painted pixels themselves, so you click what you see. */
  const pictureOf = o => ({ house: o.house, deep: o.deep, box: [o.artX ?? o.x, o.artTop ?? o.top, o.art.width, o.art.height], y: o.y, paint: p => p.drawImage(o.art, o.artX ?? o.x, o.artTop ?? o.top) });
  const objectAt = (x, y) => World.objects.find(o => o.art && o.y === y && x > o.x && x < o.x + o.w);
  const thing = (o, at, reach, label, act) => ({ ...pictureOf(o), at, reach, label, act });
  function things() {
    const list = [];
    if (Night.on) return nightThings();
    if (visiting || arriving) return list;
    for (const f of folk) if (!fight?.kids.some(k => k.f === f)) list.push({ who: f, at: [f.x, f.y], y: f.y, reach: f.reach || 24, box: [Math.round(f.x) - 20, Math.round(f.y) - 38, 40, 42], paint: p => drawFolk(p, f), label: f.animal ? 'Pet' : 'Talk', act: () => greet(f) });
    if (far([pet.x, pet.y]) < 90) list.push({ who: pet, at: [pet.x, pet.y], y: pet.y, reach: 26, box: [Math.round(pet.x) - 9, Math.round(pet.y) - 14, 18, 17], paint: drawPet, label: 'Pet', act: petCat });
    for (const [id, pages] of Object.entries(DOORS)) {
      const h = World.houses[id];
      if (h) list.push(thing(h.art, [h.x + (h.w >> 1), h.base + 3], 14, id === 'workshop' && state.quest > 3 ? 'Shop' : id === 'tower' ? 'Midnight' : 'Knock', () => { Sound.play('tap'); me.view = 'up'; if (id === 'tower') { stop(); open('midnight'); } else if (id === 'workshop' && ware()) { stop(); open('shop'); } else if (id === 'workshop' && state.quest > 4) shopClothes(); else chat(pages[0], [h.x + (h.w >> 1), h.base - 14]); }));
    }
    for (const p of World.props) list.push({ at: [p.x, p.y + 2], y: p.y, reach: Math.max(20, p.box[2] / 2 + 8), box: p.box, paint: q => p.paint(q, p.x, p.y, p.n), label: p.kind === 'market' && p.n === 3 ? 'Clothes' : p.use.label, act: () => { face(me, p.x - me.x, p.y - me.y); if (p.kind === 'market' && p.n === 3) shopClothes(); else if (p.use.act) USES[p.use.act](p); else { Sound.play('pop'); chat(Array.isArray(p.use.says) ? p.use.says[p.n % p.use.says.length] : p.use.says, [p.x, p.box[1] + 10]); } } });
    if (state.area === 'woods') {
      list.push(thing(objectAt(386, 430), [386, 432], 20, 'Read', () => chat('South: village. Fire: north-west.', [386, 414])));
      list.push(thing(objectAt(426, 130), [426, 132], 20, 'Read', () => chat('Sled run. Scream if you like!', [426, 114])));
      list.push(thing(objectAt(480, 130), [480, 134], 24, 'Ride', () => { stop(); sparks.length = 0; Sled.start(); open('sled'); }));
      list.push({ at: [232, 318], y: 316, reach: 24, box: [218, 292, 30, 28], paint: p => campfire(p, 232, 316, now), label: 'Warm up', act: () => { chat('Toasty!', me); Sound.play('light'); } });
      return list;
    }
    if (state.area === 'caves') {
      World.GEMS.forEach(([x, b], i) => list.push({ at: [x, b + 6], y: b, box: [x - 24, b - 46, 49, 52], paint: p => greatCrystal(p, x, b, GEM_HUES[i], gemLevels[i], 0), reach: 30, label: state.gems[i] ? 'Play' : 'Solve', act: () => solve(i) }));
      list.push(thing(objectAt(106, 274), [106, 278], 20, 'Look', () => chat('"Free crystals. Not you, bear."', [106, 258])));
      list.push({ at: [262, 128], y: 124, reach: 28, box: [240, 98, 44, 30], paint: p => sleepingBear(p, 262, 122, 0), label: 'Shh', act: () => chat(any('Zzz... marmalade... zzz', 'Zzz... five more months...')[0], [262, 112]) });
      if (state.quest < 14) list.push(thing(objectAt(512, 262), [502, 260], 30, 'Look', () => chat('Something jingles behind it!', [512, 232])));
      return list;
    }
    if (state.area === 'station') {
      const box = World.houses.signal, engine = World.objects.find(o => o.engine && o.train === 'Number Seven'), [tx, ty] = World.TABLE;
      list.push(thing(box.art, [604, 351], 24, 'Sort', startMail));
      if (Train.here) list.push(thing(engine, [Train.LEFT + 40, 206], 34, 'Toot', () => { Sound.play('toot', Math.floor(Math.random() * 3)); perform('cheer', .7); chat(any('TOOOOT!', 'Number Seven says hello!')[0], [Train.LEFT + 30, 172]); }));
      if (Train.boarding) for (const o of World.objects) if (o.train === 'The Puddle Jumper' && !o.engine) list.push(thing(o, [o.x + o.w / 2, 252], 24, 'Board', () => hopOn(Train.boarding)));
      list.push({ at: [tx, ty + 32], y: ty + 14, reach: 34, box: [tx - 34, ty - 34, 69, 66], paint: p => drawDot(p, tx, ty + 6, Train.table + .35, true), label: 'Turn', act: () => { Train.turnTable(); Sound.play('crunch'); chat(any('Wheee!', 'Dot giggles steam.', 'Again! Again!')[0], [tx, ty - 26]); } });
      list.push(thing(objectAt(...World.STILE), CROSSING, 30, 'Cross', () => { stop(); open('dashask'); }), thing(World.houses.depot.art, HALL, 26, 'Enter', () => { stop(); Sound.play('tap'); open('expressask'); }));
      if (state.quest === 20) { const i = list.findIndex(t => t.at[0] === WAGON[0] && t.y === WAGON[1]); Object.assign(list[i], { label: 'Open', act: openWagon }); }
      list.push(thing(objectAt(422, 134), [422, 136], 20, 'Read', () => chat('North: village. South: hot tea.', [422, 118])));
      return list;
    }
    if (World.indoors) {
      list.push(thing(objectAt(84, 322), [88, 326], 26, 'Ring', () => { perform('reach', .8, 84); Sound.play('toll'); Service.rang(); chat(any('BONG! Somewhere, a pigeon moves out.', 'BONG! Granny Fern sets her watch.', 'BONG! That was the big one.')[0], [84, 280]); }));
      list.push({ at: [224, 328], y: 341, reach: 12, box: [0, 0, 0, 0], paint() {}, label: 'Go out', act: () => travel('hollow') });
      return list;
    }
    list.push(thing(World.houses.church.art, [789, 252], 20, 'Enter', () => { Sound.play('tap'); travel('church'); }), thing(World.houses.belfry.art, [722, 250], 14, 'Look', () => chat('Two bells: Big Tom and Little Late.', [722, 200])));
    if (state.quest === 17 && !echo && !plough) list.push(thing(objectAt(390, 510), SOUTH, 26, 'Whistle', startEcho));
    const [cx, cy] = Eve.TABLE, [gx, gy] = Eve.DOORSTEP, fallen = Eve.gift;
    if (festive() === 'eve') list.push({ at: [cx, cy + 4], y: cy, reach: 30, box: [cx - 15, cy - 26, 32, 28], paint: Eve.table, label: 'Gather', act: gather });
    if (fallen) list.push({ at: [fallen.x, fallen.y + 2], y: fallen.y, reach: 24, first: true, box: [Math.round(fallen.x) - 10, Math.round(fallen.y) - 20, 21, 22], paint: p => Eve.box(p, fallen.x, fallen.y), label: 'Open', act: () => { splat(fallen.x, fallen.y, 10); state.bells += 5; Sound.play('star'); chat(Eve.take(), me); say('5 bells'); save(); } });
    if (waiting()) list.push({ at: [gx, gy + 2], y: gy, reach: 26, first: true, box: [gx - 10, gy - 20, 21, 22], paint: p => Eve.box(p, gx, gy), label: 'Unwrap', act: unwrap });
    World.LAMPS.forEach(([x, b], i) => { if (!state.lamps[i]) list.push(thing(objectAt(x, b), [x + 1, b + 1], 20, 'Light', () => lightLamp(i))); });
    const [tx, tb] = World.TREE_AT;
    list.push(thing(objectAt(tx, tb), [tx, tb + 8], 42, state.quest >= 2 ? 'Decorate' : 'Look', () => state.quest >= 2 ? startTrim() : chat('Bare and dark. It is waiting for the lamps.', me)));
    const stall = World.houses.stall;
    list.push(thing(stall.art, [stall.x + 30, stall.base + 4], 26, 'Serve', () => state.quest < 3 ? chat('Closed until the tree is lit!', [stall.x + 30, stall.base - 30]) : startShift()));
    if (state.quest === 5) list.push(thing(objectAt(400, 102), DIG.at, 28, 'Dig', dig));
    if (ball) list.push({ at: [ball.x, ball.y], y: ball.y, reach: ball.r + 12, box: [Math.round(ball.x - ball.r) - 3, Math.round(ball.y - ball.r * 2) - 2, Math.round(ball.r * 2) + 7, Math.round(ball.r * 2) + 7], paint: p => drawBall(p, ball, false), label: 'Roll', act: () => walkTo(ball.x, ball.y) });
    if (state.quest === 11) { const o = World.objects.find(o => o.art && o.y === HEAP[1] && Math.abs(o.x + o.w / 2 - HEAP[0]) < 4); if (o) list.push(thing(o, HEAP, 22, 'New ball', () => { ball = freshBall(); Sound.play('pop'); })); }
    for (const r of REGIONS) if (r.sign) list.push(thing(objectAt(...r.sign), [r.sign[0], r.sign[1] + 2], 20, 'Read', () => chat(isOpen(r) ? r.name : `${r.name}: thin ice`, [r.sign[0], r.sign[1] - 16])));
    list.push(thing(objectAt(240, 430), [240, 434], 24, 'Hug', () => { Sound.play('pop'); perform('cheer', .8); chat(any('Brrr-illiant!', 'Mind the nose.', 'A warm hug? Careful!')[0], [240, 396]); }));
    return list;
  }
  function nightThings() {
    const list = folk.map(f => ({ who: f, at: [f.x, f.y], y: f.y, reach: 20, box: [Math.round(f.x) - 20, Math.round(f.y) - 38, 40, 42], paint: p => drawFolk(p, f), label: 'Talk', act: () => greet(f) }));
    for (const m of Night.men) {
      const near = m.friend && far([m.x, m.y]) < 26;
      if (now > m.dizzy) list.push({ who: m, behind: !Night.inBeam(m), quiet: !near && !Night.canThrow, spent: !m.friend && !Night.left, first: near, at: [m.x, m.y], y: m.y, reach: m.friend ? 26 : Night.REACHES, box: [Math.round(m.x) - 20, Math.round(m.y) - 50, 40, 54], paint: p => Night.drawMan(p, m), label: m.friend ? 'Hug' : 'Throw', act: () => m.friend ? Night.hug(m) : Night.toss(m) });
    }
    World.LAMPS.forEach(([x, b], i) => { if (!state.lamps[i]) list.push({ ...thing(objectAt(x, b), [x + 1, b + 1], 20, 'Light', () => Night.light(i)), first: true }); });
    list.push(thing(World.houses.belfry.art, [722, 250], 24, 'Ring', Night.ring));
    return list;
  }
  const PROBE = 11, probe = sketch(PROBE, PROBE).getContext('2d', { willReadFrequently: true });
  function pick(sx, sy, slack) {                         // what is under this spot on the screen? The front-most thing wins; near misses come second
    const near = things().flatMap(t => { const at = z => [t, ...View.local(sx, sy, t.y, z)]; return t.deep ? [at(0), at(t.deep / 2), at(t.deep)] : [at(0)]; })
      .filter(([t, x, y]) => (t.house && View.onSide(t.house, sx, sy)) || (x >= t.box[0] - slack && x < t.box[0] + t.box[2] + slack && y >= t.box[1] - slack && y < t.box[1] + t.box[3] + slack)).sort((a, b) => b[0].y - a[0].y);
    let close = null, best = slack + .5;
    for (const [t, x, y] of near) {
      if (t.house && View.onSide(t.house, sx, sy)) return t;
      const mid = PROBE >> 1; probe.setTransform(1, 0, 0, 1, 0, 0); probe.clearRect(0, 0, PROBE, PROBE); probe.setTransform(1, 0, 0, 1, mid - Math.floor(x), mid - Math.floor(y)); t.paint(probe); probe.globalAlpha = 1;
      const { data } = probe.getImageData(0, 0, PROBE, PROBE);
      if (data[(mid * PROBE + mid) * 4 + 3] > 128) return t;
      for (let j = 0; j < PROBE; j++) for (let i = 0; i < PROBE; i++) { const d = Math.hypot(i - mid, j - mid); if (d < best && data[(j * PROBE + i) * 4 + 3] > 128) { best = d; close = t; } }
    }
    return close;
  }
  function drawOutline(t) {                              // a bright line around exactly those pixels
    const [bx, by, w, h] = t.box, c = View.sheet(w + 2, h + 2), p = c.getContext('2d'), stamp = View.sheet(w + 2, h + 2), s = stamp.getContext('2d');
    s.setTransform(2, 0, 0, 2, 2 - bx * 2, 2 - by * 2); t.paint(s);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.drawImage(stamp, dx * 2, dy * 2);
    p.globalCompositeOperation = 'source-in'; p.fillStyle = '#fff3c4'; p.fillRect(0, 0, c.width, c.height);
    p.globalCompositeOperation = 'destination-out'; p.drawImage(stamp, 0, 0);
    if (t.house?.shape) View.front(t.house, c, bx - 1, by - 1); else View.board(c, bx - 1, by - 1, t.y, t.who ? { dx: t.who.x - Math.round(t.who.x), iy: Math.round(t.y) } : {});
  }
  const canReach = t => far(t.at) < (t.reach || REACH);
  const rank = t => far(t.at) + (t.who === pet ? 14 : t.first ? -99 : 0);             // the cat can wait; a dark lamp or a hug cannot
  const nearest = () => things().filter(t => canReach(t) && !t.behind && !t.spent).sort((a, b) => rank(a) - rank(b))[0];
  function act() { if (fight) { const k = fight.kids.filter(k => k.up > .2)[0]; return k ? throwAt(k.f.x, 430) : throwAt(me.x, me.y - 60); } const t = nearest(); if (t) t.act(); }

  /* ---------- input: keys, or click where you want to go ---------- */
  const MOVES = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  function key(e) {                                      // true when the village has used this key
    if (!state || !me || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (screen === 'village') {
      if (echo && /^(Digit|Numpad)[1-3]$/.test(e.code)) { if (!e.repeat) blow(+e.code.slice(-1) - 1); return true; }
      if (MOVES[e.code]) { keys.add(e.code); following = false; route = []; wish = held = null; me.seat = null; e.preventDefault(); return true; }
      if (e.code === 'Escape') { if (!e.repeat) { Sound.play('select'); stop(); open('menu'); } return true; }
      if (e.code === 'KeyM') { if (!Night.on && !visiting && !arriving) openMap(); return true; }
      if (e.code === 'KeyG') { if (!e.repeat) follow(); return true; }
      const onButton = document.activeElement?.closest('#controls > button');
      if (e.code === 'KeyE' || (!onButton && (e.code === 'Space' || e.code === 'Enter'))) { e.preventDefault(); if (!e.repeat) act(); return true; }
    } else if (screen === 'talk') { if (['KeyE', 'Escape', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) nextPage(); return true; } }
    else if (screen === 'map') { if (['KeyM', 'Escape'].includes(e.code)) { closeMap(); return true; } }
    else if (SHOWS[screen]) return SHOWS[screen].key(e);
    return false;
  }
  function openMap() { Sound.play('select'); stop(); MapView.reset(); open('map'); }
  function closeMap() { Sound.play('select'); open('village'); }
  function standBy(t) {                                  // where to stand to use it: beside people, in front of things
    if (!t.who) return t.at;
    const side = me.x < t.at[0] ? -1 : 1;
    return [[t.at[0] + side * 14, t.at[1] + 1], [t.at[0] - side * 14, t.at[1] + 1]].find(p => World.free(...p)) || t.at;
  }
  function walkTo(x, y, quick) {
    route = World.route(me.x, me.y, x, y); me.seat = null;
    let long = 0, at = [me.x, me.y]; for (const p of route) { long += Math.hypot(p[0] - at[0], p[1] - at[1]); at = p; }
    me.run = quick || long > 150; goal = route[route.length - 1] || null;
  }
  /* ---------- finding the way ---------- */
  function follow() {                                    // walk to the goal, through other areas if need be
    if (visiting || arriving) return;
    const spot = !fight && questSpot();
    if (!spot) { if (!fight) say(Night.on ? 'All safe. For now.' : 'Nowhere to be. Enjoy the snow!'); return; }
    if (ball) return say('Push the ball yourself: walk into it');
    wish = held = null; walkTo(...spot, true); following = true; Sound.play('move');
  }
  function findWay() {                                   // the real walking route, worked out again only when you or the goal have moved on
    const spot = screen === 'village' && !fight && !ball && !visiting && !arriving && questSpot();
    if (!spot) { guide = null; return; }
    if (!guide || Math.hypot(guide.to[0] - spot[0], guide.to[1] - spot[1]) > 10 || (now > guide.again && far(guide.from) > 14)) guide = { to: spot, from: [me.x, me.y], again: now + .4, way: World.route(me.x, me.y, ...spot) };
    if (!following) return;
    if (goal && route.length && Math.hypot(goal[0] - guide.to[0], goal[1] - guide.to[1]) > 30) walkTo(...guide.to, true);
    if (route.length) return;
    if (state.quest === 7 && state.area === 'woods' && World.PRINTS.some(p => !p.lit)) return walkTo(...spot);           // print by print
    following = false;
  }
  function drawWay() {                                   // small lights on the snow, running ahead of you
    if (!guide || !guide.way.length || (state.quest === 7 && state.area === 'woods' && World.PRINTS[0].lit)) return;
    let at = [me.x, me.y], gone = 0, next = 16 + (settings.calm ? 0 : now * 14 % 14); const end = 150;
    for (const p of guide.way) {
      const long = Math.hypot(p[0] - at[0], p[1] - at[1]);
      for (; next < gone + long && next < end; next += 14) {
        const f = (next - gone) / long, x = at[0] + (p[0] - at[0]) * f, y = at[1] + (p[1] - at[1]) * f;
        g.globalAlpha = Math.min(1, (next - 12) / 14, (end - next) / 50); const sx = Math.round(View.X(x, y)), sy = Math.round(View.Y(y)); glow(g, sx, sy, 9, '#ffb84a', g.globalAlpha * .6, .6); rect(g, sx - 2, sy - 1, 5, 3, '#8a4f22'); rect(g, sx - 1, sy - 2, 3, 5, '#8a4f22'); rect(g, sx - 1, sy - 1, 3, 3, '#ffd86b'); rect(g, sx, sy, 1, 1, '#ffffff');
      }
      gone += long; at = p; if (gone > end) break;
    }
    g.globalAlpha = 1;
  }
  const small = () => W < 260 || H < 215;
  function pointer(x, y, a) {                            // a fat arrow, turned to a
    const c = Math.cos(a), s = Math.sin(a), inside = (u, v, grow) => { const f = u * c + v * s, d = Math.abs(-u * s + v * c); return f > -4 - grow && f < 6 + grow && d < (6 - f) * .62 + grow * 1.2; };
    for (const [grow, ink] of [[1, '#5b3128'], [0, '#ffd86b']]) for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) if (inside(u, v, grow)) rect(g, x + u, y + v, 1, 1, ink);
  }
  // The name of a place, written across the top for two seconds when you get there. One at a time.
  const NAMED = 2;
  function arriveAt(name, note = '') { if (!titles.some(t => t.name === name)) titles.push({ name, note, at: null }); }
  function drawTitle() {
    const t = titles[0]; if (!t) return;
    if (t.at === null) { t.at = now; announce(t.note ? `${t.note}: ${t.name}` : t.name); }
    const age = now - t.at; if (age > NAMED) { titles.shift(); return; }
    const w = textWidth(t.name), size = w * 2 + 60 < W ? 2 : 1, y = t.note ? 52 : 46, on = Math.min(1, age / .25, (NAMED - age) / .35), slide = settings.calm ? 0 : (1 - Math.min(1, age / .25)) * -5, half = w * size / 2, high = size * 8;
    g.globalAlpha = on; const band = g.createLinearGradient(W / 2 - half - 44, 0, W / 2 + half + 44, 0); for (const [at, a] of [[0, 0], [.25, .74], [.75, .74], [1, 0]]) band.addColorStop(at, `rgba(20,16,40,${a})`);
    const top = y - (t.note ? 15 : 6); g.fillStyle = band; g.fillRect(W / 2 - half - 44, top, half * 2 + 88, y + high + 6 - top);
    if (t.note) textCentered(g, t.note, W / 2, y - 11, '#8ff0e0');
    g.save(); g.translate(Math.round(W / 2 - half), y + slide); g.scale(size, size); text(g, t.name, 1, 1, '#4a2a2c'); text(g, t.name, 0, 0, '#ffe27d'); g.restore();
    for (const s of [-1, 1]) { const x = Math.round(W / 2 + s * (half + 10)); sprite(g, ['..a..', '.aba.', 'abbba', '.aba.', '..a..'], { a: '#d0912f', b: '#fff6cf' }, x - 2, y + (high >> 1) - 3); rect(g, s > 0 ? x + 5 : x - 5 - 16, y + (high >> 1) - 1, 17, 1, '#d0912f'); }
    g.globalAlpha = 1;
  }
  function drawTracks() {                                // reindeer magic: the prints glow in a wave that runs the way she went
    const live = state.quest === 7;
    World.PRINTS.forEach((p, i) => {
      if (!live || !View.sees({ x: p.x - 16, y: p.y, w: 32, top: p.y - 8, h: 16 })) return;
      const wave = settings.calm ? .7 : Math.max(0, Math.sin(now * 3.2 - i * .75)) ** 2, fresh = p.lit ? Math.max(0, 1 - (now - p.lit) / 1.2) : 0, on = Math.min(1, (p.lit ? .3 : .55) + wave * .45 + fresh), k = View.s(p.y);
      glow(g, Math.round(View.X(p.x, p.y)), Math.round(View.Y(p.y)), 20, '#ffb03c', on * .5, .6); glow(g, Math.round(View.X(p.x, p.y)), Math.round(View.Y(p.y)), 10, '#fff0a8', on * .4, .7);
      g.globalAlpha = on; for (const [u, v, deep] of p.px) View.dot(p.x + u, p.y + v, 1.15, 1.15, deep ? '#fff6cf' : '#ffb84a');
      if (!settings.calm) for (let m = 0; m < 2; m++) { const t = (now * .45 + i * .37 + m / 2) % 1; g.globalAlpha = on * (1 - t); View.dot(p.x + Math.sin(i * 5 + m * 3 + t * 4) * 7, p.y, 1, 1, '#ffe98f', t * 22 * k); }
      g.globalAlpha = 1;
    });
  }
  function treadTracks() {
    if (state.quest !== 7 || state.area !== 'woods') return;
    const i = World.PRINTS.findLastIndex(p => !p.lit && far([p.x, p.y]) < 15);
    if (i < 0) return;
    Sound.play('chime', i % 9);
    for (const p of World.PRINTS.slice(0, i + 1)) if (!p.lit) p.lit = now;
    const p = World.PRINTS[i]; if (!settings.calm) for (let k = 0; k < 10; k++) sparks.push({ x: p.x + (Math.random() - .5) * 12, y: p.y, foot: p.y, vx: (Math.random() - .5) * 24, vy: -14 - Math.random() * 26, drag: 1, grav: 20, life: .6 + Math.random() * .6 });
  }

  function press(e) {
    const sx = e.clientX / css, sy = e.clientY / css, [x, y] = View.ground(sx, sy), quick = now - tapAt < .35; tapAt = now;
    if (fight) { const [ax, ay] = View.local(sx, sy, 441); if (ay < 458 && Math.abs(ax - FORT[0]) < 80) return throwAt(ax, ay); }
    following = false;
    const found = pick(sx, sy, e.pointerType === 'mouse' ? 1 : 5);
    wish = found; held = found ? null : [sx, sy];
    if (found && canReach(found)) { wish = null; route = []; return found.act(); }
    walkTo(...(found ? standBy(found) : [x, y]), quick);
    if (goal && !found) goal.shown = now + .6;
  }
  /* ---------- the walking pad, on touch screens only ---------- */
  const PAD = 54, touchy = matchMedia('(pointer: coarse)'), padded = () => (touchy.matches || !!document.body.dataset.touch) && !echo && !arriving && !visiting?.over;
  const footroom = () => W < 260 && screen === 'village' && padded() ? PAD + 6 : 0;        // on a narrow screen words go above the pad
  let thumb = null, didAt = -1e9;                          // thumb: the finger on the pad, and which way it leans
  function lean(e) {
    const c = controls.find(c => c.id === 'pad'); if (!c) { thumb = null; return; }
    const dx = e.clientX / css - c.x - PAD / 2, dy = e.clientY / css - c.y - PAD / 2, d = Math.hypot(dx, dy); thumb = { id: e.pointerId, dx: d > 4 ? dx / d : 0, dy: d > 4 ? dy / d : 0 };
  }
  function touchPad(e) {
    if (screen !== 'village' || !me) return;
    const on = id => controls.some(c => c.id === id && c.el === e.target);
    if (on('pad')) { following = false; route = []; goal = wish = held = null; me.seat = null; lean(e); }
    else if (on('act')) { didAt = performance.now(); act(); }                            // at once: a second finger never sends a click
    else if (e.pointerType === 'touch' && e.target === canvas && padded() && !controls.some(c => c.id === 'pad')) buildControls();        // the first touch on a computer with both
  }
  const padControls = () => padded() ? [{ id: 'pad', hold: true, label: 'Walking pad', x: 6, y: H - PAD - 8, w: PAD, h: PAD, click() {} },
    { id: 'act', hold: true, label: 'Do the nearest thing', x: W - PAD - 6, y: H - 42, w: PAD, h: 28, click: () => { if (performance.now() - didAt > 500) act(); } }] : [];
  function drawPad() {
    const pad = controls.find(c => c.id === 'pad'), hit = controls.find(c => c.id === 'act'); if (!pad) return;
    const arm = 18, mid = PAD / 2, x = pad.x + mid, y = pad.y + mid;
    g.globalAlpha = .82;
    for (const [grow, c] of [[1, WOOD.line], [0, WOOD.mid]]) { rect(g, pad.x - grow, y - arm / 2 - grow, PAD + grow * 2, arm + grow * 2, c); rect(g, x - arm / 2 - grow, pad.y - grow, arm + grow * 2, PAD + grow * 2, c); }
    rect(g, x - arm / 2, pad.y, arm, PAD, WOOD.mid); rect(g, pad.x, y - arm / 2, PAD, 1, WOOD.hi); rect(g, x - arm / 2, pad.y, arm, 1, WOOD.hi);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lit = thumb && thumb.dx * dx + thumb.dy * dy > .38; if (lit) rect(g, x + dx * 18 - 8, y + dy * 18 - 8, 16, 16, WOOD.light);
      for (let i = 0; i < 5; i++) { const r = 21 - i, w = i * 2 + 1; dx ? rect(g, x + dx * r - (dx < 0 ? 1 : 0), y - i, 1, w, lit ? '#fff6cf' : '#ffd86b') : rect(g, x - i, y + dy * r - (dy < 0 ? 1 : 0), w, 1, lit ? '#fff6cf' : '#ffd86b'); }
    }
    const t = fight ? 'Throw' : nearest()?.label; g.globalAlpha = .92; if (t) board(g, hit.x, hit.y, hit.w, hit.h, t); g.globalAlpha = 1;
  }
  const SHOWS = { cocoa: Cocoa, sled: Sled, drop: Drop, prism: Prism, trim: Trim, wardrobe: Wardrobe, mail: Mail, eve: Eve };           // mini-games that take over the screen
  function listen() {
    Sled.listen(); Drop.listen(); Trim.listen(); Wardrobe.listen();
    canvas.addEventListener('pointerdown', e => { if (screen === 'village' && e.button === 0) { document.activeElement?.blur(); press(e); } });
    canvas.addEventListener('pointermove', e => { hover = e.pointerType === 'mouse' ? [e.clientX / css, e.clientY / css] : null; hoverAt = now; if (held) held = [e.clientX / css, e.clientY / css]; });
    canvas.addEventListener('pointerleave', () => { hover = null; });
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { held = null; if (thumb?.id === e.pointerId) thumb = null; if (controls.some(c => c.id === 'act' && c.el === e.target)) didAt = performance.now(); });
    addEventListener('pointerdown', touchPad); addEventListener('pointermove', e => { if (thumb?.id === e.pointerId) lean(e); });
    addEventListener('keydown', e => { if (e.key === 'Shift') keys.add('Shift'); });
    addEventListener('keyup', e => { keys.delete(e.code); if (e.key === 'Shift') keys.delete('Shift'); });
    addEventListener('blur', () => { keys.clear(); held = thumb = null; });
    addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); save(); } });
  }
  function goTo(place) { arrive(place.area, place.spot); Sound.play('jingle'); open('village'); save(); }   // from the map

  /* ---------- each frame ---------- */
  function stamp(x, y, wide) { if (World.kind(x, y) === 'snow') { prints.push({ x: Math.round(x), y: Math.round(y), at: now, wide }); if (prints.length > 400) prints.shift(); } }
  function walk(dt) {
    let dx = 0, dy = 0;
    for (const k of keys) if (MOVES[k]) { dx += MOVES[k][0]; dy += MOVES[k][1]; }
    if (thumb) { dx += thumb.dx; dy += thumb.dy; }
    if (held && now > replanAt) { replanAt = now + .1; const [x, y] = View.ground(...held); if (now - tapAt > .2 && Math.hypot(x - me.x, y - me.y) > 6) walkTo(x, y, me.run); }     // keep following a held pointer
    if (wish?.who && goal && now > replanAt) { replanAt = now + .25; const t = things().find(v => v.who === wish.who); if (t) { wish = t; const [x, y] = standBy(t); if (Math.hypot(goal[0] - x, goal[1] - y) > 5) walkTo(x, y, me.run); } }
    const oldX = me.x, oldY = me.y, deep = !Night.on && World.drifted(me.x, me.y), top = (ball && now - (ball.pushed || 0) < .2 ? 52 : Night.on ? CREEP : following ? DASH : keys.has('Shift') || thumb || (me.run && route.length) ? RUN : WALK) * (deep ? .4 : 1);      // you can wade through a drift, but not fast
    const gate = (x, y) => state.area === 'station' && Train.gated(x, y) && !Train.gated(me.x, me.y);        // you wait at a closed gate, and walk on when it opens
    if (route.length && !dx && !dy) {
      let remaining = 0, at = [me.x, me.y]; for (const p of route) { remaining += Math.hypot(p[0] - at[0], p[1] - at[1]); at = p; }
      me.speed += (Math.min(top, 26 + remaining * 5) - me.speed) * (1 - Math.exp(-dt * 11));                             // ease in, ease out
      let left = me.speed * dt; me.vx = me.vy = 0;
      while (left > 0 && route.length) {
        const [x, y] = route[0], d = Math.hypot(x - me.x, y - me.y), f = d > left ? left / d : 1;
        if (gate(me.x + (x - me.x) * f, me.y + (y - me.y) * f)) { me.speed = 0; break; }
        me.x += (x - me.x) * f; me.y += (y - me.y) * f; left -= d;
        if (f === 1) route.shift();
      }
    } else {
      const n = Math.hypot(dx, dy) || 1, grip = 1 - Math.exp(-dt * (World.onIce(me.x, me.y) ? 1.3 : dx || dy ? 11 : 16));   // ice keeps you sliding
      me.vx += (dx / n * top - me.vx) * grip; me.vy += (dy / n * top - me.vy) * grip; me.speed = Math.hypot(me.vx, me.vy);
      if (me.speed < 2 && !dx && !dy) me.vx = me.vy = 0;
      if (World.free(me.x + me.vx * dt, me.y) && !gate(me.x + me.vx * dt, me.y)) me.x += me.vx * dt; else me.vx = 0;
      if (World.free(me.x, me.y + me.vy * dt) && !gate(me.x, me.y + me.vy * dt)) me.y += me.vy * dt; else me.vy = 0;
    }
    if (ball) { pushBall(me.x - oldX, me.y - oldY); hitDrift(); }
    if (screen !== 'village') return;
    me.oldX = oldX; me.oldY = oldY; if (route.length || dx || dy) movedAt = now;
    const mx = me.x - oldX, my = me.y - oldY, moved = Math.hypot(mx, my), pace = moved / (dt || 1);
    me.moving = pace > 5; me.striding = me.moving && !!(dx || dy || route.length); me.quick = pace > 90;
    if (me.moving) { me.seat = null; if (me.striding) face(me, mx, my); if (me.pose && now > me.pose.from + .15) me.pose = null; me.stride += moved / (me.quick ? 34 : 21) * 8; }
    else if (!route.length) me.stride = 0;
    idle = me.moving ? 0 : idle + dt;
    me.walked += moved;
    if (me.walked > (me.quick ? 9 : 6)) { me.walked = 0; me.odd = !me.odd; const across = me.view === 'side'; stamp(me.x + (across ? 0 : me.odd ? 2 : -3), me.y - (across && me.odd ? 2 : 0), true); if (me.quick && !settings.calm && World.kind(me.x, me.y) === 'snow') splat(me.x, me.y, 2); if (deep) { Sound.play('crunch'); if (!settings.calm) splat(me.x, me.y, 5); } }
    if (wish && !route.length) { const t = wish; wish = null; me.speed = 0; if (far(t.at) < (t.reach || REACH) + 8) t.act(); }
    const last = me.trail[me.trail.length - 1];          // the cat walks where you walked
    if (!last || Math.hypot(last[0] - me.x, last[1] - me.y) > 2) me.trail.push([me.x, me.y]);
    pet.moving = false;
    if (me.trail.length > 8) {
      let left = Math.max(80, me.speed * 1.2) * dt;
      while (left > 0 && me.trail.length > 8) {
        const [x, y] = me.trail[0], d = Math.hypot(x - pet.x, y - pet.y), f = d > left ? left / d : 1;
        if (Math.abs(x - pet.x) > .5) pet.flip = x < pet.x;
        pet.x += (x - pet.x) * f; pet.y += (y - pet.y) * f; pet.stride += Math.min(d, left); left -= d; pet.moving = true;
        if (f === 1) me.trail.shift();
      }
    }
  }
  function wander(f, dt) {
    f.moving = false; if (f.fixed) return;
    if (f.animal === 'deer') { f.yaw ??= f.flip ? 2.6 : .5; const a = (f.heading ?? f.yaw) - f.yaw; f.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 5); }
    if ((settings.calm && !f.path) || now < cheerUntil) return;
    if (fight?.kids.some(k => k.f === f)) return;
    if (!f.path && far([f.x, f.y]) < 26) { f.to = null; f.wait = 1.5; if (!f.animal) face(f, me.x - f.x, me.y - f.y); return; }
    if (!f.to && f.path) { f.to = f.path.shift(); if (!f.to) f.path = null; return; }      // running home
    if (!f.to) {
      if ((f.wait -= dt) > 0) return;
      const a = Math.random() * 7, r = Math.random() * f.roam, x = f.home[0] + Math.cos(a) * r, y = f.home[1] + Math.sin(a) * r;
      if (World.clear(f.x, f.y, x, y)) f.to = [x, y]; else f.wait = .5;
      return;
    }
    const [x, y] = f.to, d = Math.hypot(x - f.x, y - f.y), step = (f.animal || LOOKS[f.look]?.child ? 26 : 15) * (f.path ? 3 : 1) * dt;
    if (d <= step) { f.to = null; f.wait = 2 + Math.random() * 5; if (!f.animal) f.view = 'down'; return; }
    f.x += (x - f.x) / d * step; f.y += (y - f.y) / d * step; f.moving = true; f.heading = Math.atan2(y - f.y, x - f.x); face(f, x - f.x, y - f.y); f.flip = x < f.x; f.stride += step;
    f.walked = (f.walked || 0) + step;
    if (f.walked > 6) { f.walked = 0; f.odd = !f.odd; stamp(f.x + (f.odd ? 1 : -1), f.y, !f.animal); }
  }
  function update(dt) {
    fade = Math.max(0, fade - dt * 1.6);
    if (arriving?.at && screen === 'village') updateArrival();
    lampLevels.forEach((v, i) => { const on = i < LAMP_COUNT ? state.lamps[i] : treeLitNow(); lampLevels[i] = Math.max(0, Math.min(1, v + (on ? 1 : -1) * dt * 1.4)); });
    gemLevels.forEach((v, i) => { if (screen === 'village') gemLevels[i] = Math.max(0, Math.min(1, v + (state.gems[i] ? 1 : -1) * dt * .8)); });
    prints = prints.filter(p => now - p.at < 14);
    if (now < cheerUntil && now > burstAt && !settings.calm) {                                      // fireworks over the tree
      burstAt = now + .7; Sound.play('boom');
      const [tx, tb] = Eve.on ? [Eve.YOU[0], 262] : World.TREE_AT, x = tx + (Math.random() - .5) * 150, y = tb - 100 - Math.random() * 50, c = BULBS[Math.floor(Math.random() * 4)];
      for (let i = 0; i < 48; i++) { const a = i / 24 * Math.PI, v = i < 24 ? 75 : 40; sparks.push({ x, y, foot: tb, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.4, grav: 14, life: 1 + Math.random() * .7, c }); }
    }
    if (SHOWS[screen]) { SHOWS[screen].update(dt); return; }
    Service.update(dt, announce);                        // it goes on while you look at the map or talk to someone
    if (screen !== 'village') return;
    if (news) { say(news); Sound.play('star'); news = ''; }
    if (visiting?.over && now > visiting.over) return comeBack();
    if ((!Night.on || Night.phase === 'on') && !arriving) walk(dt); brushLamps(); findWay(); treadTracks();
    if (Night.on) { Night.update(dt, hover && hoverAt > movedAt ? View.ground(...hover) : null); if (screen === 'village') folk.forEach(f => wander(f, dt)); return; }
    if (screen === 'village' && fight) updateFight(dt);
    if (state.area === 'hollow' && festive() === 'eve') Eve.roam(me);
    if (echo) updateEcho();
    if (!state) return;                                  // you walked away from a calendar game
    if (plough) updatePlough();
    if (state.area === 'station') { const onBoards = p => p.y > 140 && p.y < 210 && p.x > 356 && p.x < 414; Train.update(dt, !onBoards(me) && !onBoards(pet), state.quest > 21, me); if (state.quest === 20 && !settings.calm && now > (jingled || 0)) { jingled = now + 3.5; if (far(WAGON) < 220) { Sound.play('jingle'); splat(WAGON[0], WAGON[1] - 34, 5); } } }
    if (screen !== 'village') return;                    // walking up to something can open a conversation
    folk.forEach(f => wander(f, dt));
    for (const [to, { at, dir }] of Object.entries(World.exits)) if (isOpen(regionOf(to)) && !ball?.held && Math.abs((me.x - at[0]) * dir[1] + (me.y - at[1]) * dir[0]) < 18 && (me.x - at[0]) * dir[0] + (me.y - at[1]) * dir[1] > -4) return travel(to);
    for (const p of PLACES) if (p.area === state.area && !state.seen.includes(p.id) && far(p.spot) < 36) { state.seen.push(p.id); arriveAt(p.name, 'New place'); Sound.play('star'); save(); }
    if (now - savedAt > 10 && me.moving) save();
  }

  function drawFolk(p, f) {
    const cheer = now < cheerUntil && !settings.calm, hop = cheer || now < (f.happy || 0) ? Math.round(Math.abs(Math.sin(now * 7 + f.home[0])) * 3) : 0, step = f.moving ? Math.floor(f.stride / 4) % 4 : 0, x = Math.round(f.x), y = Math.round(f.y);
    if (f.animal === 'deer') {                           // it turns on the spot instead of flipping over, watches you, and nibbles at the snow
      const near = far([f.x, f.y]) < 60, rest = (now * .13 + f.home[0]) % 1, away = Math.atan2(me.y - f.y, me.x - f.x) - f.yaw, look = near ? Math.max(-.8, Math.min(.8, -Math.atan2(Math.sin(away), Math.cos(away)))) : rest > .8 ? .7 : 0;
      deer(p, x, y - hop, { yaw: f.yaw, pose: f.moving ? 'walk' : !near && rest < .35 ? 'graze' : 'stand', k: f.moving ? Math.floor(f.stride / 3) % 8 : 0, look: f.moving ? 0 : Math.round(look * 2.5) / 2.5, harness: !!f.harness, size: f.harness ? 1 : .8 });
    }
    else if (f.animal === 'rabbit') { const air = f.moving ? Math.abs(Math.sin(f.stride * .3)) * 4 : 0; rabbit(p, x, Math.round(y - air - hop), f.flip, air > 1.5); }
    else if (f.animal === 'sheep') sheep(p, x, y - hop, { flip: f.flip, step });
    else if (f.animal) fourLegs(p, f.animal, x, y - hop, { flip: f.flip, step, wag: Math.sin(now * 12) > 0 });
    else if (f.fixed) {                                   // at the service: they turn round only when you talk to them
      const p0 = Service.pose(f, now, settings.calm), turn = now < (f.happy || 0); if (turn) f.heading = Math.atan2(me.y - f.y, me.x - f.x);
      figure(p, x + (p0.sway || 0), y + (p0.down || 0), LOOKS[f.look], { yaw: turned(f, p0.view, f.flip, turn), pose: turn ? 'wave' : p0.pose, k: turn && !settings.calm ? Math.floor(now * 7) % 2 : p0.k || 0, blink: (now + f.home[1] + x) % 3.9 < .13, carry: turn ? '' : p0.carry || '', mouth: !!p0.sing && !turn });
    }
    else {
      const singing = !Eve.on && treeLitNow() && (f.id === 'holly' || f.id === 'noel') && !cheer, pose = cheer ? 'cheer' : f.moving ? 'walk' : now < (f.happy || 0) ? 'wave' : 'idle';
      const greets = !f.moving && !singing && !cheer && far([f.x, f.y]) < 40; if (greets) f.heading = Math.atan2(me.y - f.y, me.x - f.x);          // they turn to you when you come close
      figure(p, x, y - (cheer ? hop : 0), LOOKS[f.look], { yaw: turned(f, f.view, f.flip, f.moving || greets), pose, k: pose === 'walk' ? Math.floor(f.stride / 21 * 8) % 8 : Math.floor(now * (pose === 'idle' ? 1.3 : 7) + f.home[0]) % 2, blink: pose === 'idle' && (now + f.home[1]) % 3.9 < .13, carry: Eve.on ? Eve.carry(f) : f.id === 'wick' && !cheer ? 'pole' : singing ? 'book' : '' });
      if (Eve.on) { const v = Eve.bright(f.id); glow(p, x, y - 16, 21, '#ff8a2c', v * .75); glow(p, x, y - 17, 9, '#ffd86b', v * .55); }
    }
  }
  function drawKid(k) {                                  // only what shows above the wall
    if (k.up <= 0) return;
    g.save(); g.beginPath(); g.rect(k.f.x - 24, 380, 48, 64); g.clip();
    figure(g, k.f.x, 442 + Math.round((1 - k.up) * 15), LOOKS[k.f.look], { yaw: Math.atan2(me.y - 442, me.x - k.f.x), pose: k.throws ? 'cheer' : 'idle', k: Math.floor(now * 8) % 2 }); g.restore();
  }
  function drawPet(p) {
    const x = Math.round(pet.x), y = Math.round(pet.y);
    if (pet.moving || idle < .6) fourLegs(p, 'cat', x, y, { flip: pet.flip, step: pet.moving ? Math.floor(pet.stride / 4) % 4 : 0, wag: true }); else cat(p, x - 5, y, now, now < (pet.happy || 0));
  }
  function drawMe() {
    if (me.pose && now > me.pose.until) me.pose = null;
    const x = Math.round(me.x), y = Math.round(me.y), cheer = now < cheerUntil && !me.moving, carry = Eve.on ? 'flame' : (state.area === 'caves' || Night.on) && !me.pose ? 'lantern' : '';
    if (Night.lost) return Night.paint(g, x, y, { friend: { look: 'player' } });
    if (me.seat && me.pew) return figure(g, me.seat[0], me.seat[1] + Service.sink, LOOKS.player, { yaw: turned(me, 'up', false, false), pose: Service.mode === 'prayer' ? 'pray' : 'idle', carry: Service.mode === 'hymn' ? 'book' : '' });
    if (me.seat) return figure(g, me.seat[0], me.seat[1] - 2, LOOKS.player, { pose: 'sit', blink: now % 3.7 < .13 });
    footShadow(g, x, y);
    if (me.pose) { const { name, from } = me.pose, view = ['wave', 'reach', 'cheer', 'pray'].includes(name) ? me.view === 'up' ? 'up' : me.view : 'side'; return figure(g, x, y, LOOKS.player, { yaw: turned(me, view, me.flip, false), pose: name, k: Math.floor((now - from) * 8) % (name === 'throw' ? 3 : 4) }); }
    if (cheer) return figure(g, x, y - (settings.calm ? 0 : Math.round(Math.abs(Math.sin(now * 7)) * 3)), LOOKS.player, { yaw: turned(me, 'down', false, false), pose: 'cheer', k: Math.floor(now * 7) % 2, carry });
    if (me.striding) return figure(g, x, y, LOOKS.player, { yaw: turned(me), pose: ball && now - (ball.pushed || 0) < .15 ? 'push' : me.quick ? 'run' : 'walk', k: Math.floor(me.stride) % 8, carry });
    const bored = idle > 5 && !Night.on, glance = bored && !settings.calm ? Math.floor(idle / 1.6) % 4 : 0;                                              // look around while waiting
    figure(g, x, y, LOOKS.player, { yaw: turned(me, glance === 1 || glance === 3 ? 'side' : bored ? 'down' : me.view, glance === 3 || (!glance && me.flip), false), k: Math.floor(now * 1.3) % 2, blink: now % 3.7 < .13, carry });
  }
  // Whoever moves: their exact spot, the area their picture covers around their feet, and how to paint it flat.
  function moving() {
    const body = (id, who, box, draw) => ({ y: who.y, draw: () => View.stand(id, who.x, who.y, box, draw) });
    const seat = me.seat && { x: me.seat[0], y: me.seat[1] };
    const list = [body(me, seat || me, [-32, -50, 64, 60], drawMe), body(pet, pet, [-18, -36, 36, 42], () => { footShadow(g, Math.round(pet.x), Math.round(pet.y), 5); drawPet(g); if (now < (pet.happy || 0)) heart(g, Math.round(pet.x) - 2, Math.round(pet.y) - 20 - Math.round((1.8 - pet.happy + now) * 5)); })];
    if (seat && !me.pew) list[0].y += 1;
    for (const f of folk) {
      const kid = fight?.kids.find(k => k.f === f);
      if (kid) list.push(body(f, { x: f.x, y: 441 }, [-26, -62, 52, 66], () => drawKid(kid)));
      else list.push(body(f, f, [-26, -46, 52, 54], () => { footShadow(g, Math.round(f.x), Math.round(f.y), f.animal === 'deer' ? f.harness ? 12 : 9 : f.animal ? 5 : 6); drawFolk(g, f); }));
    }
    if (state.area === 'hollow') for (const o of Eve.bodies(waiting())) list.push(body(o.id, o, o.box, () => o.paint(g)));
    for (const m of Night.men) list.push(body(m, m, [-22, -56, 44, 62], () => Night.drawMan(g, m)));
    if (ball) { const r = Math.ceil(ball.r) + 5; list.push(body(ball, ball, [-r, -r * 2, r * 2, r * 2 + 10], () => drawBall(g, ball))); }
    if (plough) { const t = now - plough.at, y = t < 1.4 ? 562 - 58 * Math.min(1, t / 1.4) : t < 2.8 ? 504 : 504 + (t - 2.8) ** 2 * 26, x = SOUTH[0]; list.push(body(plough, { x, y }, [-36, -64, 72, 92], () => { drawDot(g, x, Math.round(y), -Math.PI / 2 + (t > 1.4 && t < 2.8 && !settings.calm ? Math.sin(t * 9) * .12 : 0)); smoke(g, x, Math.round(y) - 34, .8, 1, now * 2, 4); })); }
    if (pointed) list.push({ y: pointed.y + .01, draw: () => drawOutline(pointed) });
    return list.sort((a, b) => a.y - b.y);
  }
  function drawWorld(time) {
    View.look(me.x, me.y, World.WIDTH, World.HEIGHT);
    rect(g, 0, 0, W, H, '#17304f');
    View.drawGround();
    if (World.indoors) Church.walls(); else pools();
    for (const p of prints) { g.globalAlpha = Math.min(1, (14 - (now - p.at)) / 6) * .8; View.dot(p.x, p.y, p.wide ? 2 : 1, 1, SNOW.deep); View.dot(p.x, p.y + 1, p.wide ? 2 : 1, 1, SNOW.hi); }
    g.globalAlpha = 1;
    if (state.area === 'woods') drawTracks();
    if (screen === 'village') drawWay();
    if (goal?.shown > now) { const r = 2 + Math.round((goal.shown - now) * 7), [x, y] = goal; View.dot(x, y, 1, 1, '#ffffff'); for (let i = 0; i < 16; i++) View.dot(x + Math.cos(i * .393) * r, y + Math.sin(i * .393) * r * .7, 1, 1, '#fff6cf'); }
    pointed = hover && screen === 'village' && !fight ? pick(...hover, 1) : null;
    const list = moving(), levels = state.area === 'caves' ? gemLevels : Eve.on ? lampLevels.map(v => v * Eve.lamps) : lampLevels;
    let i = 0;
    for (const o of World.objects) {
      if (!View.sees(o)) continue;
      while (i < list.length && list[i].y < o.y) list[i++].draw();
      if (o.overhead) { g.globalAlpha = Math.max(0, Math.min(1, 1 - (o.y - View.y - 8) / 30)); if (g.globalAlpha) View.object(o, levels, time); g.globalAlpha = 1; continue; }     // arches and chandeliers between you and the camera melt away
      const [left, high, wide] = o.cover || [o.x + 7, o.top, 26], hiding = (o.cover || o.seeThrough) && o.y > me.y && me.x > left - 3 && me.x < left + wide + 3 && high < me.y - 6;    // fade whatever you are standing behind
      if (hiding) g.globalAlpha = .5;
      View.object(o, levels, time);
      g.globalAlpha = 1;
    }
    while (i < list.length) list[i++].draw();
    fight?.balls.forEach(b => { const x = b.x0 + (b.x1 - b.x0) * b.t, y = b.y0 + (b.y1 - b.y0) * b.t, up = 2 + Math.sin(b.t * Math.PI) * 14; View.dot(x - 2, y, 5, 5, SNOW.shade, up + 2); View.dot(x - 1, y, 3, 3, '#ffffff', up + 2); });
    for (const p of sparks) p.foot ??= p.y;
    drawSparks();
    aim(fight && hover ? 'aim' : pointed ? 'hand' : 'walk');
    if (state.area === 'caves') return drawGloom(time);
    if (World.indoors) { drawNight('#160a1c', .62, levels, 40); Church.beams(time); return; }
    View.haze();
    if (Night.on) { drawNight('#04061a', Night.dark, levels, 30, Night.beam()); snowfall(time, -View.x, -View.y * .85); Night.drawOver(); return; }
    if (Eve.on) { drawNight('#060826', Eve.gloom, levels, 34, Eve.beam()); snowfall(time, -View.x, -View.y * .85); return; }
    drawNight('#070b2e', state.area === 'hollow' ? .62 - .1 * lampLevels.reduce((a, b) => a + b, 0) / lampLevels.length : .54, levels, 34); nightLife(time);              // the village brightens as you light it
    if (state.area === 'hollow') Eve.drawSky();
    snowfall(time, -View.x, -View.y * .85);
  }
  let cursor = '';
  const CURSORS = Object.fromEntries(Object.entries({   // drawn like everything else, at twice the size
    walk: [['oo........', 'owo.......', 'owwo......', 'owwwo.....', 'owwwwo....', 'owwwwwo...', 'owwwwwwo..', 'owwwoooo..', 'owooo.....', 'oo........'], 0, 0],
    hand: [['...oo.......', '..orro......', '..orro......', '..orroooo...', 'oo.orrrrroo.', 'orrorrrrrrro', 'orrrrrrrrrro', '.orrrrrrrrro', '..orrrrrrro.', '..owwwwwwwo.', '..owwwwwwwo.', '...ooooooo..'], 3, 0],
    aim: [['....o....', '...owo...', '....o....', '.o.....o.', 'owo.w.owo', '.o.....o.', '....o....', '...owo...', '....o....'], 4, 4],
  }).map(([id, [rows, hx, hy]]) => { const c = sketch(rows[0].length * 2, rows.length * 2), p = c.getContext('2d'); p.scale(2, 2); sprite(p, rows, { o: '#2e1a24', w: '#fffaf0', r: '#d2433f' }, 0, 0); return [id, `url(${c.toDataURL()}) ${hx * 2} ${hy * 2}, ${id === 'hand' ? 'pointer' : 'default'}`]; }));
  function aim(id) { if (screen === 'village' && canvas.style.cursor !== cursor || cursor !== CURSORS[id]) { canvas.style.cursor = CURSORS[id]; cursor = canvas.style.cursor; } }
  function drawBubble() {                                // a short line over somebody's head
    if (!bubble || now > bubble.until) return;
    const { s, over } = bubble, [x, y, up] = Array.isArray(over) ? [over[0], over[1] + 24, 24] : [over.x, over.y, over === me || over.look ? 28 : 18];
    const lines = wrapText(s, Math.min(130, W - 30)), w = Math.max(...lines.map(textWidth)) + 9, h = lines.length * 9 + 6, k = View.s(y), tail = Math.round(View.X(x, y));
    const left = Math.max(3, Math.min(W - w - 3, tail - (w >> 1))), top = Math.max(38, Math.min(H - h - 8, Math.round(View.Y(y) - up * k) - h - 4));
    rect(g, left - 1, top, w + 2, h, WOOD.line); rect(g, left, top - 1, w, h + 2, WOOD.line); rect(g, left, top, w, h, '#fffaf0');
    const t = Math.max(left + 3, Math.min(left + w - 6, tail)); rect(g, t - 1, top + h, 5, 1, '#fffaf0'); rect(g, t - 2, top + h, 1, 1, WOOD.line); rect(g, t, top + h + 1, 3, 1, '#fffaf0'); rect(g, t - 1, top + h + 1, 1, 1, WOOD.line); rect(g, t + 3, top + h + 1, 1, 1, WOOD.line); rect(g, t, top + h + 2, 3, 1, WOOD.line);
    lines.forEach((l, i) => text(g, l, left + 5, top + 4 + i * 9, '#4a2a2c'));
  }
  // Night, with a hole of light around everything that shines.
  function drawNight(color, alpha, levels, mine, beam = []) {
    const holes = [[View.X(me.x, me.y), View.Y(me.y, 10), mine, .45]];
    for (const l of World.lights) { const now = l.level(levels); if (now > 0) holes.push([View.X(l.x, l.y), View.Y(l.y, l.up || 0), l.r, now, View.s(l.y)]); }
    for (const [x, y, r, v] of beam) holes.push([View.X(x, y), View.Y(y, 8), r, v, View.s(y)]);
    darkness(g, color, alpha, holes);
  }
  // What the lamps wake in the dark: glitter on the snow and the ice, and eyes between the trees.
  function nightLife(time) {
    const t = settings.calm ? 0 : time, x0 = Math.floor((View.x - W * .6) / 22), y0 = Math.floor((View.y - H * .8) / 18);
    for (let j = 0; j < H * 1.6 / 18; j++) for (let i = 0; i < W * 1.2 / 22; i++) {
      const n = noise(x0 + i, y0 + j), x = Math.round((x0 + i + n) * 22), y = Math.round((y0 + j + noise(y0 + j, x0 + i)) * 18), shine = settings.calm ? n : Math.sin(t * (.7 + n) + n * 40);
      if (shine < .82 || !World.free(x, y) || View.Y(y) < 30) continue;
      g.globalAlpha = Math.min(1, (shine - .8) * 5); View.dot(x, y, 1, 1, '#ffffff'); if (shine > .96) { g.globalAlpha = .5; View.dot(x - 1, y, 3, 1, '#cfe6ff'); View.dot(x, y - 1, 1, 3, '#cfe6ff'); }
    }
    g.globalAlpha = 1;
    World.eyes.forEach(([x, y], i) => {
      const n = noise(i, 77), blink = !settings.calm && (time * .31 + n * 9) % 1 < .05, here = settings.calm || (time * .04 + n) % 1 < .6; if (blink || !here || Math.hypot(me.x - x, me.y - y) < 46) return;     // they leave when you come near
      const c = i % 3 ? '#ffd86b' : '#8ff0a8'; View.dot(x - 2, y, 1, 1, c, 7); View.dot(x + 2, y, 1, 1, c, 7);
    });
  }
  function pools() {                                     // lamp light lying on the snow, under everybody's feet
    const levels = Eve.on ? lampLevels.map(v => v * Eve.lamps) : lampLevels; g.globalCompositeOperation = 'overlay';
    for (const l of World.lights) {
      const v = l.level(levels), k = View.s(l.y), r = Math.round(l.r * .9), x = View.X(l.x, l.y), y = View.Y(l.y), n = (r * 2 + 1) * k;
      if (v > 0 && x > -n && x < W + n && y > -n && y < H + n) { g.globalAlpha = Math.min(1, v * .9); g.drawImage(glowArt(r, l.hue || '#ff9a3c', .55), x - n / 2, y - n / 2, n, n); }
    }
    if (Night.on || Eve.on) for (const [wx, wy, r, v] of (Eve.on ? Eve : Night).beam()) { const n = (r * 2 + 1) * View.s(wy); g.globalAlpha = v * .7; g.drawImage(glowArt(r, '#ffb45a', .55), View.X(wx, wy) - n / 2, View.Y(wy) - n / 2, n, n); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  function drawGloom(time) {                             // the caves: dark, until the great crystals wake
    const awake = gemLevels.reduce((a, b) => a + b, 0) / gemLevels.length, shining = World.lights.map(l => ({ ...l, x: View.X(l.x, l.y), y: View.Y(l.y), size: View.s(l.y), now: l.level(gemLevels) })), mx = View.X(me.x, me.y), my = View.Y(me.y);
    darkness(g, '#0b0820', .72 - awake * .4, [[mx, my - 8, 72, 1], ...shining.map(l => [l.x, l.y, l.r, l.now, l.size])]);
    for (const l of shining) if (l.hue && l.now > 0 && l.x > -40 && l.y > -40 && l.x < W + 40 && l.y < H + 40) glow(g, l.x, l.y, Math.min(46, l.r), l.hue, l.now * .22);
    glow(g, mx, my - 6, 40, '#d9772e', .22);
    for (let i = 0; i < 9; i++) {                        // drops from the roof, and the ring each one leaves
      const t = settings.calm ? .72 : (time * .35 + noise(i, 61)) % 1, x = 310 + noise(i, 62) * 80, y = 280 + noise(i, 63) * 24;
      if (t < .5) { g.globalAlpha = .7; View.dot(x, y, 1, 2, '#a9c8ff', Math.round((.5 - t) ** 1 * 150)); }
      else if (t < .95) { g.globalAlpha = (1 - t) * 1.3; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = (t - .5) * 22; View.dot(x + Math.cos(a) * r, y + Math.sin(a) * r * .5, 1, 1, '#a9c8ff'); } }
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {                       // drifting motes
      const wrap = (v, size) => ((v % size) + size) % size, x = wrap(noise(i, 91) * 400 + time * (2 + i % 3) - View.x, W), y = wrap(noise(i, 92) * 300 - time * (1 + i % 4) - View.y * .85, H);
      g.globalAlpha = .25 + .35 * Math.abs(Math.sin(time * .7 + i)); rect(g, x, y, 1, 1, GEM_HUES[i % 3].light);
    }
    g.globalAlpha = 1;
  }
  // What is being said or sung, along the bottom. In a hymn the words turn gold as they are sung.
  function drawWords() {
    const l = Service.line; if (!l) return;
    const lines = wrapText(l.words, Math.min(W - 28, 260)), h = lines.length * 11 + 13, top = H - h - (W < H ? 16 : 6) - footroom(), hymn = Service.mode === 'hymn', all = l.words.length, wide = Math.min(W, 330), left = (W - wide) >> 1;
    const f = g.createLinearGradient(left, 0, left + wide, 0); f.addColorStop(0, 'rgba(18,8,26,0)'); f.addColorStop(.16, 'rgba(18,8,26,.82)'); f.addColorStop(.84, 'rgba(18,8,26,.82)'); f.addColorStop(1, 'rgba(18,8,26,0)');
    g.fillStyle = f; g.fillRect(left, top, wide, h);
    textCentered(g, hymn ? Service.title : l.who === 'All' ? `Everyone: ${Service.title}` : l.who, W / 2, top + 3, '#e0a83c');
    let sung = hymn && !settings.calm ? Math.ceil(Service.sung * 1.06 * all) : 0;
    lines.forEach((s, i) => { const x = Math.round(W / 2 - textWidth(s) / 2), y = top + 14 + i * 11; text(g, s, x, y, '#fff3dc'); if (sung > 0) text(g, s.slice(0, sung), x, y, '#ffd86b'); sung -= s.length + 1; });
  }
  function drawHud(time) {
    const goalText = step().goal(), bells = String(state.bells), w = Math.max(textWidth(goalText), 0) + 10;
    const back = (x, y, w, h) => { g.fillStyle = 'rgba(20,16,40,.72)'; g.fillRect(x, y, w, h); };
    if (Night.on) Night.drawHud(back); else { back(5, 5, textWidth(bells) + 21, 14); bellIcon(g, 9, 7); text(g, bells, 21, 9, '#ffe27d'); }
    const y = W < 260 ? 23 : 21; const tip = controls.find(c => c.id === 'goal'), hot = tip && isHot(tip);
    if (visiting?.over || arriving) return controls.filter(c => c.board).forEach(drawBoard), drawBubble();
    back(5, y, w + 10, 13); text(g, goalText, 10, y + 3, hot || following ? '#ffe27d' : '#fff3dc'); sprite(g, ['a...', 'aa..', 'aaa.', 'aa..', 'a...'], { a: following && now % .6 < .3 ? '#fff6cf' : '#ffd86b' }, w + 6, y + 4);
    if (screen === 'village' && shownGoal !== goalText) { shownGoal = goalText; buildControls(); }
    const mark = questSpot();
    if (mark && !titles.length && screen === 'village') {                  // an arrow above the goal, or at the edge of the screen towards it, with how far it is
      const bob = settings.calm ? 0 : Math.round(Math.sin(now * 5) * 1.5), tall = (step().area || 'hollow') === state.area && step().tall || 27;
      const tx = View.X(...mark), ty = View.Y(mark[1], tall), x = Math.round(Math.max(12, Math.min(W - 12, tx))), my = Math.round(Math.max(46, Math.min(H - 24 - footroom(), ty)));
      if (Math.abs(tx - x) < 6 && Math.abs(ty - my) < 6) sprite(g, ['.ooooooo.', 'oyyyyyyyo', '.oyyyyyo.', '..oyyyo..', '...oyo...', '....o....'], { o: '#5b3128', y: '#ffd86b' }, x - 4, my + bob);
      else {
        const a = Math.atan2(ty - my, tx - x), steps = `${Math.max(1, Math.round(far(mark) / 14))} m`, sw = textWidth(steps); pointer(x + Math.round(Math.cos(a) * bob), my + Math.round(Math.sin(a) * bob), a);
        const lx = Math.max(4, Math.min(W - sw - 6, x - (sw >> 1))); back(lx - 2, my + 10, sw + 4, 10); text(g, steps, lx, my + 11, '#ffe27d');
      }
    }
    if (World.indoors && screen === 'village') drawWords();
    if (screen === 'village') {
      drawBubble();
      if (echo) drawEcho();
      const t = pointed || (!route.length && !fight && !echo && !me.seat && (!bubble || now > bubble.until) ? nearest() : null), quiet = (t?.who === pet || t?.quiet) && t !== pointed;
      if (t && !quiet && !(bubble && now < bubble.until && pointed && far(t.at) < 60)) speech(g, t.label, Math.round(View.X(...t.at)), Math.max(38, Math.round(View.Y(t.at[1], Math.min(48, t.at[1] - t.box[1]))) - 18));
    }
    if (screen === 'village') { drawPad(); drawTitle(); }
    if (toast && now < toast.until && screen === 'village') { const tw = textWidth(toast.s) + 14, x = (W - tw) >> 1, ty = H - 26 - (World.indoors ? 34 : 0) - footroom(); back(x, ty, tw, 15); textCentered(g, toast.s, W / 2, ty + 4, '#ffe27d'); }
    controls.filter(c => c.board).forEach(drawBoard);
  }
  const talkBox = () => { const w = Math.min(W - 24, 270), h = 26 + 10 * Math.max(...talk.pages.map(p => wrapText(p, w - 16).length)); return { x: (W - w) >> 1, y: View.Y(me.y) > H * .64 ? 40 : H - h - (W < H ? 30 : 12), w, h }; };           // never over the people talking
  function drawTalk() {
    const b = talkBox(), page = talk.pages[talk.page], shown = settings.calm ? page.length : Math.floor((now - talk.at) * 45);
    panel(g, b.x, b.y, b.w, b.h);
    text(g, talk.name, b.x + 7, b.y + 6, '#a8323f');
    let n = shown;
    wrapText(page, b.w - 16).forEach((s, i) => { if (n > 0) text(g, s.slice(0, n), b.x + 7, b.y + 18 + i * 10, '#4a2a2c'); n -= s.length + 1; });
    if (shown >= page.length && (settings.calm || now % 1 < .6)) sprite(g, ['aaaaa', '.aaa.', '..a..'], { a: '#a8323f' }, b.x + b.w - 11, b.y + b.h - 7);
  }
  function frame(dt, time) {
    update(dt); if (!state) return;                      // a calendar door has just closed: the village is gone
    if (SHOWS[screen]) { SHOWS[screen].draw(time); return; }
    drawWorld(time);
    if (screen === 'village' || screen === 'talk') drawHud(time);
    if (screen === 'talk') drawTalk();
    if (screen === 'map') MapView.draw(time);
    if (fade > 0) { g.fillStyle = `rgba(8,10,28,${fade})`; g.fillRect(0, 0, W, H); }
  }

  return {
    begin, leave, midnight, visit, comeBack, crash, bank, goHome, travel, isOpen, aboutRegion, buy, wear, buyClothes, pick, things, finishRun, finishPuzzle, listen, key, frame, openMap, closeMap, goTo, finishShift, finishEarly, finishMail, finishRail, keepTrim, finishTrim, save,
    get active() { return !!state; }, get visiting() { return visiting; }, get saved() { return saved; }, get state() { return state; }, get me() { return me; }, get cat() { return pet; }, get folk() { return folk; },
    get levels() { return state.area === 'caves' ? gemLevels : lampLevels; },
    questSpot, get ware() { return ware(); }, get fight() { return fight; }, get echo() { return echo; }, get ball() { return ball; }, get route() { return route; }, 
    controls() {
      if (screen === 'map') return MapView.controls();
      if (SHOWS[screen]) return SHOWS[screen].controls();
      if (screen === 'talk') return [{ id: 'next', label: `${talk.name}: ${talk.pages[talk.page]}`, x: 0, y: 0, w: W, h: H, click: nextPage }];      // anywhere on the screen goes on
      return [{ id: 'menu', label: 'Menu', board: true, x: W - 42, y: 8, w: 36, h: 14, click: () => { Sound.play('select'); stop(); open('menu'); } },
        ...(Night.on || visiting ? [] : [{ id: 'map', label: 'Map', board: true, x: W - 80, y: 8, w: 32, h: 14, click: openMap }]),
        ...(echo ? NOTES.map(([label], i) => ({ id: 'note' + i, tone: i, label: `${label} note`, x: (W >> 1) - 66 + i * 45, y: H - 42, w: 42, h: 34, click: () => blow(i) })) : []),
        { id: 'goal', label: `${step().goal()}. Walk there`, x: 5, y: W < 260 ? 23 : 21, w: textWidth(step().goal()) + 20, h: 13, click: follow }, ...padControls()];
    },
  };
})();

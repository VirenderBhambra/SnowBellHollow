'use strict';
// The Hollow as a place: ground, buildings, trees, what blocks the way, and how to walk around it.
// Everything on the maps comes from PLACES and REGIONS, so a new area starts as one more entry here.
const PLACES = [   // spot = where you stand when you visit
  { id: 'home', area: 'hollow', name: 'Your cabin', icon: 'cabin', spot: [152, 402], about: 'Small, warm and all yours.' },
  { id: 'workshop', area: 'hollow', name: 'Toy workshop', icon: 'barn', spot: [232, 238], about: 'Hammers tap behind the big barn doors.' },
  { id: 'post', area: 'hollow', name: 'Post office', icon: 'post', spot: [339, 220], about: 'Every letter to the North Pole starts here.' },
  { id: 'tree', area: 'hollow', name: 'The big tree', icon: 'tree', spot: [396, 312], about: 'The heart of the village.' },
  { id: 'tower', area: 'hollow', name: 'Clock tower', icon: 'tower', spot: [497, 226], about: 'Always a few minutes to midnight.' },
  { id: 'granny', area: 'hollow', name: "Fern's cabin", icon: 'cabin', spot: [604, 238], about: 'You can smell the ginger from the path.' },
  { id: 'stall', area: 'hollow', name: 'Cocoa stall', icon: 'stall', spot: [298, 368], about: 'Clove could use a hand behind the counter.' },
  { id: 'clothes', area: 'hollow', name: 'Clothes stall', icon: 'stall', spot: [372, 430], about: 'Hats, coats and very silly slippers.' },
  { id: 'pond', area: 'hollow', name: 'Mirror pond', icon: 'pond', spot: [596, 388], about: 'Frozen solid, and very slippery.' },
  { id: 'church', area: 'hollow', name: 'Snowbell Church', icon: 'tower', spot: [789, 266], about: 'The door is never locked. The bells are never on time.' },
  { id: 'orchard', area: 'hollow', name: 'Lantern orchard', icon: 'glade', spot: [806, 336], about: 'No apples in winter, so they grow lanterns.' },
  { id: 'camp', area: 'woods', name: 'Ranger camp', icon: 'camp', spot: [252, 330], about: 'Rowan keeps the fire going all winter.' },
  { id: 'sledrun', area: 'woods', name: 'Sled run', icon: 'sled', spot: [452, 148], about: 'The longest hill in the valley.' },
  { id: 'spring', area: 'woods', name: 'Icicle spring', icon: 'pond', spot: [526, 338], about: 'A stream that froze in the middle of a splash.' },
  { id: 'glade', area: 'woods', name: 'Quiet glade', icon: 'glade', spot: [122, 176], about: 'Hidden from every path. The snow is soft here.' },
  { id: 'mine', area: 'caves', name: "Opal's camp", icon: 'lantern', spot: [146, 306], about: 'A mine cart, a warm lamp and a very patient miner.' },
  { id: 'gem0', area: 'caves', name: 'Blue crystal', icon: 'crystal0', spot: [200, 148], about: 'It hums a low note, like wind in a bottle.' },
  { id: 'gem1', area: 'caves', name: 'Rose crystal', icon: 'crystal1', spot: [500, 148], about: 'Warm to the touch, even in winter.' },
  { id: 'gem2', area: 'caves', name: 'Gold crystal', icon: 'crystal2', spot: [524, 390], about: 'The deepest crystal, and the brightest.' },
  { id: 'still', area: 'caves', name: 'Still pool', icon: 'pond', spot: [350, 330], about: 'So clear that the ceiling seems to be underneath you.' },
  { id: 'platform', area: 'station', name: 'Platform one', icon: 'post', spot: [520, 236], about: 'Number Seven stops here. Eventually.' },
  { id: 'bay', area: 'station', name: 'Platform two', icon: 'post', spot: [650, 240], about: 'It exists after all! People are talking about it.' },
  { id: 'junction', area: 'station', name: 'The junction', icon: 'tower', spot: [884, 322], about: 'Woods, caves, lake and Pole: every line meets here.' },
  { id: 'engines', area: 'station', name: 'Engine shed', icon: 'barn', spot: [1094, 476], about: 'Where engines sleep. They snore steam.' },
  { id: 'depot', area: 'station', name: 'Ticket hall', icon: 'cabin', spot: [258, 294], about: 'Warm stove, cold tea, very old sandwiches.' },
  { id: 'signal', area: 'station', name: 'Signal box', icon: 'tower', spot: [604, 356], about: 'Every wagon in the valley is steered from up there.' },
  { id: 'turntable', area: 'station', name: 'The turntable', icon: 'glade', spot: [206, 438], about: 'Dot lives here. She likes going round.' },
  { id: 'chancel', area: 'church', name: 'The altar', icon: 'bell', spot: [224, 204], about: 'Candles, coloured glass and a very good echo.' },
  { id: 'pews', area: 'church', name: 'The pews', icon: 'cabin', spot: [224, 278], about: 'Sit where you like. Not there, that is Mr. Thistle\'s spot.' },
  { id: 'votives', area: 'church', name: 'Candle stand', icon: 'lantern', spot: [98, 246], about: 'Light one for somebody.' },
  { id: 'crib', area: 'church', name: 'The crib', icon: 'glade', spot: [348, 230], about: 'Carved by hand. The third sheep is new.' },
  { id: 'nook', area: 'caves', name: "Nutmeg's nook", icon: 'bell', spot: [606, 266], about: 'Hidden behind the crystal wall. Somebody has been napping here.' },
];
// at = place on the valley map (0 to 1), exit = where its trail leaves the village, clears = the story step that digs it out (you can wade through before that). A region without an area is only on the map
const REGIONS = [
  { id: 'hollow', name: 'Snowbell Hollow', at: [.5, .52], clears: 0, about: 'Home. The lights of the village can be seen from every trail.' },
  { id: 'woods', name: 'Frostpine Woods', at: [.33, .15], clears: 6, exit: [400, 98], sign: [426, 118], about: 'Tall pines, fresh tracks and the longest sled run in the valley.' },
  { id: 'caves', name: 'Crystal Caves', at: [.86, .3], clears: 12, exit: [898, 304], sign: [872, 290], about: 'Something glitters deep inside the mountain.' },
  { id: 'station', name: 'Snowbell Station', at: [.6, .87], clears: 18, exit: [390, 506], sign: [418, 486], about: 'A busy little junction. Something is always coming or going.' },
  { id: 'lake', name: 'Silver Lake', at: [.13, .62], exit: [62, 294], sign: [86, 278], about: 'Wide, quiet and full of stars.' },
];

// The church belongs to the village, so on the map of the valley you are still in the Hollow.
const regionOf = area => REGIONS.find(r => r.id === area) || REGIONS[0], areaName = area => area === 'church' ? 'Snowbell Church' : regionOf(area).name;

const World = (() => {
  const CELL = 4, TREE_AT = [396, 290], LAMPS = [[232, 350], [178, 250], [324, 256], [534, 238], [662, 258], [536, 386]], TRACKS = [[214, 338], [152, 346], [106, 286], [98, 214], [118, 172]];
  const ellipse = (x, y, [cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (Math.sin(x * .13) + Math.sin(y * .2)) * .04;
  const GEMS = [[200, 128], [500, 128], [524, 370]];     // the three great crystals
  // Pepper's hoofprints: two long toes and two dew claws each, left and right, turned the way she walked.
  const PRINTS = [];
  for (let i = 1, left = 0; i < TRACKS.length; i++) {
    const [ax, ay] = TRACKS[i - 1], [bx, by] = TRACKS[i], long = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / long, dy = (by - ay) / long;
    for (; left < long; left += 15) {
      const side = PRINTS.length % 2 ? 5 : -5, x = Math.round(ax + dx * left - dy * side), y = Math.round(ay + dy * left + dx * side), px = [];
      for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) {
        const f = u * dx + v * dy, s = Math.abs(-u * dy + v * dx), toe = ((f - 1.5) / 5) ** 2 + ((s - 2.7 + Math.max(0, f - 2) * .25) / 1.8) ** 2, claw = Math.hypot(f + 6, s - 2.8);
        if (toe < 1 || claw < 1.15) px.push([u, v, toe < .4]);
      }
      PRINTS.push({ x, y, px, lit: 0 });
    }
    left -= long;
  }
  function lineDistance(lines, x, y) {
    let best = Infinity;
    for (const line of lines) for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay;
      const f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(x - ax - dx * f, y - ay - dy * f));
    }
    return best;
  }

  // The same distance for a whole area full of rails: each square of the map only knows the pieces of line near it. Anything beyond FAR counts as FAR.
  const FAR = 40, PATCH = 32;
  function nearLines(lines) {
    const patches = new Map(), key = (c, r) => (r + 64) * 4096 + c + 64;
    for (const line of lines) for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], cell = v => Math.floor(v / PATCH);
      for (let r = cell(Math.min(ay, by) - FAR); r <= cell(Math.max(ay, by) + FAR); r++) for (let c = cell(Math.min(ax, bx) - FAR); c <= cell(Math.max(ax, bx) + FAR); c++) { const k = key(c, r); if (!patches.has(k)) patches.set(k, []); patches.get(k).push([line[i - 1], line[i]]); }
    }
    return (x, y) => { const near = patches.get(key(Math.floor(x / PATCH), Math.floor(y / PATCH))); return near ? Math.min(FAR, lineDistance(near, x, y)) : FAR; };
  }

  /* ---------- the areas ----------
     water(x, y) is below .92 on ice and up to 1.03 on its bank. exits: where you walk out, which way, and where you
     appear when you come back. houses: [id, building, x, base, the lamp that lights it]. */
  const AREAS = {
    hollow: {
      WIDTH: 960, HEIGHT: 560, start: [152, 402], bounds: (x, y) => x < 704 + Math.sin(y * .05) * 7 || (y > 204 + Math.sin(x * .07) * 5 && y < 402 + Math.sin(x * .05) * 6), water: (x, y) => ellipse(x, y, [592, 422, 72, 32]), square: [396, 298, 88, 42], cobbled: true,
      paths: [[[400, 0], [400, 130], [452, 186], [452, 270]], [[470, 298], [560, 304], [960, 304]], [[789, 304], [789, 240]], [[806, 304], [806, 384]], [[392, 330], [386, 420], [392, 560]], [[320, 298], [200, 296], [0, 296]],
        [[152, 394], [214, 396], [214, 340], [208, 298]], [[232, 226], [236, 296]], [[339, 212], [346, 276]], [[497, 220], [474, 274]], [[604, 234], [602, 304]], [[298, 366], [344, 326]], [[600, 304], [596, 392]], [[396, 356], [480, 382]]],
      exits: { woods: { at: [400, 98], dir: [0, -1], arrive: [400, 134] }, caves: { at: [882, 304], dir: [1, 0], arrive: [856, 304] }, church: { at: [789, 243], dir: [0, -1], arrive: [789, 264] }, station: { at: [390, 500], dir: [0, 1], arrive: [391, 468] } },
      houses: [['workshop', 184, 226, 1], ['post', 304, 208, 2], ['tower', 474, 214, 3], ['granny', 562, 228, 4], ['stall', 268, 356, null], ['home', 112, 390, 0], ['belfry', 702, 244, null], ['church', 740, 241, null]],
      pines: [[96, 150], [124, 164], [152, 146], [176, 158], [292, 138], [318, 128], [346, 142], [536, 150], [562, 136], [592, 154], [624, 140], [654, 160], [682, 190], [672, 212], [90, 334], [88, 364], [700, 356], [690, 392], [686, 440], [694, 476], [660, 490], [628, 494], [556, 490], [262, 494], [322, 492], [340, 470], [716, 208], [858, 222], [884, 236], [906, 252], [926, 266], [912, 280], [930, 290], [914, 326], [934, 340], [724, 396], [756, 402], [838, 402], [872, 396], [892, 372]],
      bushes: [[186, 238], [276, 236], [366, 220], [466, 222], [526, 222], [556, 238], [650, 238], [106, 398], [198, 386], [250, 372], [512, 330], [524, 334], [566, 340], [660, 402], [418, 134], [380, 118], [530, 172], [440, 160], [92, 312], [128, 312], [540, 470], [410, 480], [734, 256], [752, 252], [826, 252], [844, 250], [896, 330], [716, 324], [780, 400], [724, 284]],
      props: [
        ...[723, 749, 829, 855].map(x => ['stonewall', x, 290]), ['lych', 789, 290], ...[772, 807].flatMap(x => [['yardlamp', x, 256], ['yardlamp', x, 278]]), ['nativity', 868, 266], ['bench', 736, 274],                    // the churchyard
        ...[[738, 344], [770, 350], [842, 348], [740, 378], [774, 384], [842, 382]].map(([x, y], i) => ['appletree', x, y, i % 3]), ['bench', 872, 344], ['snowangel', 872, 366], ['birdtable', 716, 362], ...[734, 752, 770, 842, 860, 878].map(x => ['picket', x, 322]),
        ['picket', 100, 418], ['picket', 118, 418], ['picket', 136, 418], ['picket', 172, 418], ['picket', 190, 418], ['picket', 208, 418], ['mailbox', 204, 384], ['woodpile', 92, 396], ['sledge', 118, 408],                       // home
        ...[96, 113, 130, 181, 198, 215].map(x => ['fenceH', x, 440]), ...[464, 486].flatMap((y, r) => [98, 116, 134, 178, 196, 214].map((x, i) => ['sapling', x, y, r * 5 + i])), ['cart', 156, 446],                       // the tree farm
        ...[92, 109, 126, 143, 157].flatMap(x => [['fenceH', x, 188], ['fenceH', x, 268]]), ...[202, 217, 232, 247, 262].flatMap(y => [['fenceV', 82, y], ['fenceV', 166, y]]), ['trough', 118, 206], ['hay', 144, 214],     // the sheep
        ['nutcracker', 204, 236], ['nutcracker', 260, 236], ['crates', 294, 212], ['gifts', 290, 232], ['postbox', 372, 214], ['sacks', 316, 218], ['board', 298, 284],                                                              // workshop and post office
        ['market', 344, 388, 0], ['market', 430, 392, 1], ['market', 344, 424, 3], ['barrels', 250, 354], ['crates', 316, 398], ['bench', 340, 322], ['bench', 448, 330], ['well', 512, 288],                                         // around the square
        ['festoon', 396, 354], ['festoon', 508, 326], ['festoon', 658, 324], ['gazebo', 486, 370], ['cane', 588, 254], ['cane', 614, 254], ['picket', 574, 256], ['picket', 630, 256], ['picket', 648, 256], ['birdtable', 552, 262], ['woodpile', 662, 234], ['bench', 548, 224],                         // bandstand, tower and Fern's garden
        ['dock', 572, 396], ['hole', 610, 428], ['bench', 634, 386], ['reeds', 524, 444], ['reeds', 662, 436], ['reeds', 634, 456], ['sledge', 660, 376], ['barrels', 514, 396],                                                    // the pond
        ['fort', 446, 448], ['fort', 502, 448], ['flag', 474, 438], ['balls', 474, 450], ['bench', 276, 466], ['bench', 326, 458], ['woodpile', 268, 442], ['axe', 296, 432], ['balls', 566, 346], ['hay', 676, 344], ['trough', 650, 352]],
      furnish: furnishHollow,
    },
    woods: {
      WIDTH: 704, HEIGHT: 512, start: [352, 420], square: [246, 306, 44, 26],
      water: (x, y) => Math.min(ellipse(x, y, [556, 300, 46, 24]), lineDistance([[[590, 292], [650, 250], [704, 246]], [[560, 316], [604, 400], [588, 512]]], x, y) / 9),
      paths: [[[352, 512], [350, 380], [270, 330], [250, 300]], [[250, 300], [350, 230], [430, 200], [452, 130]], [[350, 380], [460, 372], [528, 336]], [[460, 372], [600, 400], [650, 428]], [[198, 272], [240, 296]]],
      exits: { hollow: { at: [352, 450], dir: [0, 1], arrive: [352, 420] } },
      houses: [['ranger', 160, 262, null]],
      props: [...[[334, 404], [300, 340], [312, 262], [372, 206], [414, 220], [418, 386], [504, 340], [560, 398], [636, 414], [170, 288]].map(p => ['traillamp', ...p]), ['woodpile', 148, 268], ['axe', 144, 288], ['crates', 252, 262], ['sledge', 262, 278], ['barrels', 244, 274], ['tent', 304, 286], ['arch', 444, 176], ['sledge', 500, 140], ['barrels', 408, 140], ['bench', 416, 172], ['flag', 512, 126],
        ['icefall', 556, 278], ['bench', 520, 346], ['reeds', 612, 330], ['hole', 556, 304], ['bridge', 603, 401], ['tent', 656, 410], ['hay', 640, 446], ['stones', 124, 172], ['shrooms', 90, 196, 0], ['shrooms', 158, 186, 1], ['fallen', 300, 366], ['stump', 416, 354], ['fallen', 486, 420], ['stump', 330, 246],
        ['birch', 382, 330, 1], ['birch', 400, 318, 2], ['birch', 424, 330, 3], ['birch', 188, 398, 4], ['birch', 212, 412, 5], ['birch', 236, 396, 6], ['birch', 620, 200, 7], ['birch', 644, 188, 8], ['stump', 200, 380], ['fallen', 250, 170], ['stump', 330, 430]],
      pines: [], bushes: [[276, 340], [300, 334], [420, 150], [494, 150], [502, 268], [246, 246], [330, 432], [90, 140], [150, 136]],
      furnish: furnishWoods,
    },
    caves: {
      WIDTH: 704, HEIGHT: 480, start: [92, 286], water: (x, y) => ellipse(x, y, [350, 292, 48, 20]), square: [142, 292, 32, 18], floor: 'stone',
      ink: { hi: '#a49fd6', light: '#6a649c', mid: '#5a558a', shade: '#4a4577', deep: '#383462', forest: '#17142e', face: '#2e2952', faceDark: '#241f43', rim: '#7d77b4' },
      shape: (x, y) => {                                 // below 1 is open cave: a few round halls joined by tunnels
        const rough = Math.sin(x * .21 + y * .17) * .05 + Math.sin(x * .07 - y * .11) * .06;
        const halls = [[142, 290, 80, 54], [350, 272, 118, 82], [200, 132, 78, 44], [500, 132, 84, 46], [522, 372, 84, 50], [610, 254, 54, 40]];
        const tunnels = [[[0, 284], [140, 286], [300, 276]], [[165, 250], [190, 150]], [[230, 150], [300, 220]], [[410, 220], [470, 150]], [[420, 320], [480, 360]], [[440, 262], [600, 256]]];
        return Math.min(...halls.map(h => ellipse(x, y, h)), lineDistance(tunnels, x, y) / 19) + rough;
      },
      paths: [[[0, 284], [140, 288], [240, 282], [292, 236]], [[158, 262], [180, 186], [200, 142]], [[292, 236], [250, 172], [212, 142]], [[292, 236], [404, 232], [450, 172], [500, 142]], [[404, 232], [428, 330], [510, 380]], [[410, 246], [510, 258], [600, 258]]],
      exits: { hollow: { at: [40, 284], dir: [-1, 0], arrive: [92, 286] } },
      houses: [], pines: [], bushes: [], furnish: furnishCaves,
      props: [...[[226, 266], [336, 208], [146, 226], [412, 252], [556, 242], [478, 338], [250, 200], [120, 262]].map(p => ['minelamp', ...p]), ['timber', 178, 212], ['timber', 446, 196], ['picks', 120, 316], ['crates', 176, 312], ['barrels', 92, 312], ['shrooms', 270, 318, 0], ['shrooms', 420, 300, 1], ['shrooms', 160, 158, 0], ['shrooms', 548, 162, 1], ['shrooms', 480, 392, 0], ['shrooms', 580, 268, 1], ['picks', 556, 400], ['shrooms', 330, 330, 1], ['crates', 466, 154]],
    },
    station: {
      WIDTH: Train.WIDE, HEIGHT: 556, start: [384, 130], water: () => 9, square: [326, 326, 62, 27], cobbled: true, deck: [408, 206, 384, 40],
      paths: [[[384, 0], [384, 250], [352, 306]], ...Train.TRACKS, [[258, 292], [300, 316]], [[380, 326], [470, 356], [604, 360], [690, 372], [800, 346], [900, 326], [1070, 306]], [[290, 344], [244, 372], [206, 442]], [[470, 356], [440, 424], [470, 470], [600, 486], [760, 480], [1130, 476]]],
      exits: { hollow: { at: [384, 100], dir: [0, -1], arrive: [384, 130] } },
      houses: [['depot', 196, 288, null], ['signal', 580, 346, null], ['engines', 1040, 460, null]],
      props: [['watertower', 262, 140], ['clockpost', 414, 262], ['timetable', 500, 262], ['bench', 500, 224], ['bench', 600, 224], ['trolley', 548, 240], ['trunk', 690, 236], ['crates', 652, 222], ['sacks', 626, 240], ['gifts', 470, 264],
        ['casetree', 326, 330], ['lost', 176, 304], ['cane', 238, 294], ['cane', 278, 294], ['bench', 216, 304], ['bench', 270, 360], ['bench', 386, 358], ['market', 428, 318, 0], ['barrels', 334, 276], ['postbox', 352, 268],
        ['wagon', 540, 406, 1], ['wagon', 664, 406, 2], ['wagon', 566, 452, 0], ['wagon', 632, 452, 3], ['buffer', 690, 452], ['barrels', 648, 346], ['crates', 562, 348], ['woodpile', 676, 340], ['stump', 428, 484], ['axe', 396, 452], ['hay', 494, 494], ['trough', 524, 496],
        ...[288, 306, 324, 442, 460, 478].map(x => ['picket', x, 142]), ...[100, 118, 136].map(x => ['fenceH', x, 330]), ['crates', 126, 392], ['barrels', 140, 436], ['sledge', 300, 430], ['birdtable', 336, 380],
        ['buffer', Train.BAY - 8, 274], ['bench', 740, 224], ['gifts', 768, 240], ['cane', 784, 224],                                                                                              // platform two
        ...[712, 730, 748, 766, 814, 832, 850, 914, 932, 950, 998, 1016, 1034, 1052].map(x => ['picket', x, 290]), ['levers', 884, 306], ['ways', 836, 316], ['bench', 784, 306], ['stile', 966, 292], ['bench', 1026, 308], ['trolley', 734, 340], ['crates', 932, 346], ['market', 822, 374, 2], ['barrels', 860, 372], ['woodpile', 1000, 344], ['sacks', 908, 382], ['cane', 760, 334], ['cane', 1064, 292],      // where the lines meet
        ['bench', 664, 136], ['bench', 1000, 136], ['birdtable', 840, 136], ['sledge', 1130, 132], ...[560, 578, 596, 880, 898, 916].map(x => ['picket', x, 142]),                                    // the path north of the lines
        ['wagon', 940, 490, 1], ['hay', 776, 446], ['trough', 800, 462], ['bench', 914, 452], ['sacks', 1020, 462], ['crates', 1166, 456], ['barrels', 1190, 470], ['woodpile', 980, 446], ['sledge', 726, 500], ['birdtable', 840, 500], ['stump', 1146, 486], ['axe', 1164, 484], ['cane', 1034, 464], ['cane', 1154, 464], ['crates', 1216, 428], ['bench', 1190, 420]],      // the engine shed
      pines: [[96, 128], [124, 136], [156, 126], [186, 138], [214, 124], [310, 126], [336, 130], [430, 124], [456, 130], [490, 126], [522, 132], [540, 122], [700, 126], [728, 132], [760, 122], [796, 130], [946, 126], [970, 130], [1050, 124], [1084, 130], [1180, 126], [1214, 130], [88, 232], [112, 250], [142, 234], [98, 276], [128, 296], [166, 246], [92, 352], [112, 368], [104, 456], [128, 492], [166, 502], [262, 494], [292, 508], [324, 496], [352, 510], [354, 436], [560, 512], [700, 508], [446, 512], [494, 298], [520, 306], [474, 316],
        [740, 384], [772, 388], [964, 378], [990, 372], [756, 510], [808, 506], [900, 512], [1010, 508], [1150, 510], [1190, 504], [1230, 490], [1250, 450], [1240, 400], [960, 440]],
      bushes: [[186, 300], [330, 292], [232, 140], [404, 288], [500, 322], [544, 318], [556, 300], [650, 290], [672, 306], [262, 378], [312, 382], [246, 456], [152, 356], [170, 338], [466, 470], [330, 446], [420, 382],
        [700, 316], [878, 346], [950, 330], [1040, 322], [1090, 300], [620, 128], [880, 124], [1024, 124], [1110, 126], [740, 452], [890, 446], [846, 446], [1140, 494], [1206, 484], [1170, 412], [1150, 430]],
      furnish: furnishStation,
    },
  };
  AREAS.church = {                                       // inside; its walls, floor and furniture are in church.js
    WIDTH: 448, HEIGHT: 400, start: [224, 312], water: () => 9, square: [224, -999, 1, 1], floor: 'stone', indoors: true, ink: { forest: '#120c1c', face: '#120c1c', faceDark: '#120c1c', rim: '#120c1c' },
    shape: (x, y) => x > 68 && x < 380 && y > 126 && y < 340 ? 0 : 2, paths: [[[224, 316], [224, 190]]],
    exits: { hollow: { at: [224, 335], dir: [0, 1], arrive: [224, 312] } }, houses: [], pines: [], bushes: [], furnish: Church.furnish,
    props: [...Church.ROWS.flatMap(y => Church.PEWS.map((x, n) => ['pew', x, y, n])), ['altar', 224, 156], ['lectern', 264, 188], ['candlestand', 180, 162, 0], ['candlestand', 266, 162, 0], ['candlestand', 144, 200, 1], ['candlestand', 303, 200, 1], ['organ', 100, 166], ['votive', 98, 234],
      ['stonefont', 98, 284], ['hymnboard', 156, 316], ['nativity', 348, 218, 1], ['stove', 364, 262], ['coats', 350, 320], ['giving', 268, 318], ...[[150, 184], [296, 184], [196, 180], [284, 164], [330, 316], [114, 318]].map(p => ['poinsettia', ...p])],
  };
  let current;
  function makeArea(id, { WIDTH, HEIGHT, start, water, square, paths, exits, houses: HOUSES, pines: LONE_PINES, bushes: BUSHES, props: PLACED = [], cobbled, furnish, shape, deck, floor = 'snow', ink: inks, bounds, indoors }) {
  const COLS = WIDTH / CELL, ROWS = HEIGHT / CELL;
  const solid = new Uint8Array(COLS * ROWS);
  const edge = v => Math.sin(v * .045) * 7 + Math.sin(v * .021 + 2) * 6;
  let mask;                                              // an area with its own shape works it out once
  const carved = (x, y) => {
    if (!mask) { mask = new Uint8Array(WIDTH * HEIGHT); for (let j = 0; j < HEIGHT; j++) for (let i = 0; i < WIDTH; i++) mask[j * WIDTH + i] = shape(i, j) < 1; }
    return x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT && mask[Math.floor(y) * WIDTH + Math.floor(x)] === 1;
  };
  const inside = shape ? carved : (x, y) => x > 62 + edge(y) && x < WIDTH - 62 + edge(y + 90) && y > 100 + edge(x) && y < HEIGHT - 52 + edge(x + 200) && (!bounds || bounds(x, y));
  const onIce = (x, y) => water(x, y) < .92;
  let toPath;
  const pathDistance = (x, y) => Math.min(Math.max(0, Math.hypot((x - square[0]) / square[2], (y - square[1]) / square[3]) - 1) * 40, (toPath ||= nearLines(paths))(x, y), deck ? Math.hypot(Math.max(deck[0] - x, 0, x - deck[0] - deck[2]), Math.max(deck[1] - y, 0, y - deck[1] - deck[3])) : 1e9);
  const kind = (x, y) => shape && !inside(x, y) ? 'forest' : pathDistance(x, y) < 7 ? 'path' : !inside(x, y) ? 'forest' : onIce(x, y) ? 'ice' : floor;

  // Painting helpers shared by every area.
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function paintGround() {
    const c = canvasOf(WIDTH, HEIGHT), cg = c.getContext('2d'), img = cg.createImageData(WIDTH, HEIGHT), px = new Uint32Array(img.data.buffer);
    const ink = Object.fromEntries(Object.entries({ ...SNOW, forest: '#2c4678', cobble: '#6779ab', cobbleLight: '#8497c2', cobbleDark: '#46598f', ice: '#6fa6d2', iceLight: '#9cc9e6', iceDark: '#4f83b8', ...inks }).map(([k, v]) => { const n = parseInt(v.slice(1), 16); return [k, 0xff000000 | (n & 255) << 16 | n & 0xff00 | n >> 16]; }));
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const d = pathDistance(x, y), b = bayer(x, y), n = noise(x >> 1, y >> 1), pond = water(x, y);
      let k;
      if (shape && !inside(x, y)) {                      // rock, with the cliff face showing above each hall
        const up = [4, 9, 14, 19, 24].find(k => inside(x, y + k)), strata = noise(x >> 2, (y + (x >> 3)) >> 3);
        k = inside(x, y - 1) || inside(x, y - 2) || (up === 24 && !inside(x, y + 23)) ? 'rim' : up ? (strata > .55 ? 'face' : 'faceDark') : 'forest';
      } else if (cobbled && ((x - square[0]) / square[2]) ** 2 + ((y - square[1]) / square[3]) ** 2 < 1 + n * .04) {   // the square: rows of stones, snow in the gaps
        const row = Math.floor(y / 5), cx = x + row % 2 * 4, stone = noise(cx >> 3, row), swept = Math.sin(x * .05 + y * .09) + Math.sin(y * .13 - x * .03);
        k = swept > 1.45 + b * .4 ? 'mid' : cx % 8 === 0 || y % 5 === 0 ? 'cobbleDark' : y % 5 === 1 || stone > .75 ? 'cobbleLight' : 'cobble';
      } else if (d >= 7 && d < 10 && !shape && noise(x >> 2, (y >> 2) + 40) > .8) k = y % 4 === 3 ? 'deep' : y % 4 ? 'cobble' : 'hi';   // kerb stones
      else if (d < 7 || (d < 8.5 && n > .5)) k = n > .93 ? 'mid' : n < .08 ? 'deep' : 'shade';
      else if (!inside(x, y)) k = b > .72 ? 'deep' : 'forest';
      else if (pond < .92) { const streak = Math.sin(x * .09 + y * .28) + Math.sin(x * .035 - y * .1); k = pond > .84 ? 'iceDark' : streak > 1.25 + b * .3 ? 'iceLight' : streak < -1.3 - b * .3 ? 'iceDark' : 'ice'; }
      else if (pond < 1.03) k = water(x, y + 2) < pond ? 'deep' : 'hi';                                          // the bank
      else {
        const drift = Math.sin(x * .035 + y * .13) * .5 + Math.sin(x * .013 - y * .07) * .5, v = .56 + drift * .28 + (b - .5) * .22;
        k = noise(x, y) > .9985 ? 'hi' : v > .72 ? 'light' : v > .34 ? 'mid' : 'shade';
      }
      px[y * WIDTH + x] = ink[k];
    }
    cg.putImageData(img, 0, 0);
    return c;
  }

  const eyes = [], lights = [];                                     // what shines in a dark place: { x, y, r, level(levels) }
  const objects = [], houses = {};                       // objects: { y: where it stands, x, top, w, h, draw(level, time) }
  const props = [];                                      // the furniture you can use
  const eachCell = (x, y, w, h, use) => { for (let r = Math.max(0, Math.floor(y / CELL)); r < ROWS && r * CELL < y + h; r++) for (let c = Math.max(0, Math.floor(x / CELL)); c < COLS && c * CELL < x + w; c++) { const cx = c * CELL + 2, cy = r * CELL + 2; if (cx >= x && cx <= x + w && cy >= y && cy <= y + h) use(r * COLS + c, cx, cy); } };
  const block = (x, y, w, h) => eachCell(x, y, w, h, c => { solid[c] = 1; });
  const setBlock = (x, y, w, h, on) => eachCell(x, y, w, h, (c, cx, cy) => { if (inside(cx, cy)) solid[c] = +on; });
  function still(x, top, w, h, base, paint) {            // something that never changes: painted once
    const c = canvasOf(w, h), cg = c.getContext('2d'); cg.translate(-x, -top); const result = paint(cg);
    objects.push({ y: base, x, top, w, h, art: c, still: true });
    return result;
  }
  function signpost(p, x, b) {
    disc(p, x, b, 5, SNOW.shade, .25); rect(p, x - 1, b - 14, 3, 14, WOOD.line); rect(p, x, b - 13, 1, 13, WOOD.mid);
    rect(p, x - 8, b - 16, 17, 8, WOOD.line); rect(p, x - 7, b - 15, 15, 6, WOOD.light); rect(p, x - 5, b - 13, 10, 1, WOOD.dark); rect(p, x - 5, b - 11, 7, 1, WOOD.dark); rect(p, x - 8, b - 17, 17, 2, SNOW.hi);
  }
  function drift(p, x, b) {
    for (const [dx, dy, r] of [[-15, 0, 9], [15, 0, 9], [0, 1, 13], [-7, -3, 9], [8, -4, 8]]) { disc(p, x + dx, b + dy - r * .4, r, SNOW.mid, .75); disc(p, x + dx + 1, b + dy - r * .4 - 2, r - 2, SNOW.light, .7); disc(p, x + dx + 2, b + dy - r * .4 - 4, r - 5, SNOW.hi, .6); }
  }

  function bush(p, x, b) {                               // low, snowy, with red berries
    disc(p, x, b, 7, SNOW.shade, .25); disc(p, x, b - 4, 6, '#164643', .75); disc(p, x + 1, b - 5, 5, '#2f7a5a', .7); disc(p, x + 1, b - 8, 4, SNOW.hi, .4);
    for (const [dx, dy] of [[-4, 3], [-1, 5], [3, 3], [1, 2], [5, 5]]) rect(p, x + dx, b - dy, 1, 1, '#ff5f52');
  }

  let ground;
  function build() {
    if (ground) return;
    ground = paintGround(); dry = !!shape;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!inside(c * CELL + 2, r * CELL + 2)) solid[r * COLS + c] = 1;

    const pines = [34, 41, 48, 57].map(h => { const c = canvasOf(40, h + 4); pine(c.getContext('2d'), 20, h + 1, h, PINE_NEAR, h % 2 ? SNOW.mid : SNOW.light); return { c, h }; });
    const plant = (x, y) => { const p = pines[Math.floor(noise(x, y) * 4)]; x = Math.round(x); y = Math.round(y); objects.push({ y, seeThrough: true, x: x - 20, top: y - p.h - 1, w: 40, h: p.h + 4, art: p.c, still: true }); };
    if (!shape) for (let row = 0, y = -33; y < HEIGHT + 75; row++, y += 15) for (let x = (row + 1) % 2 * 12 - 240; x < WIDTH + 250; x += 24) {      // well past the edges, for the camera sees far
      const px = x + noise(x, y) * 8, py = y + noise(y, x) * 6;
      if (!inside(px, py - (py > HEIGHT / 2 ? 18 : 0)) && !inside(px, py) && pathDistance(Math.max(0, Math.min(WIDTH, px)), Math.max(0, Math.min(HEIGHT, py))) > 21 && water(px, py) > 1.4) plant(px, py);
    }
    for (const [x, y] of LONE_PINES) { plant(x, y); block(x - 5, y - 4, 10, 6); }

    for (const [x, y] of BUSHES) { still(x - 8, y - 11, 17, 14, y, p => bush(p, x, y)); block(x - 5, y - 5, 10, 6); }
    for (const [id, x, base, lamp] of HOUSES) {
      const d = HOMES[id];
      const front = still(x - 12, base - d.h - 16, d.w + 24, d.h + 24, base, p => { return d.draw(p, x, base); });
      const house = houses[id] = { ...front, x, y: base - d.h, w: d.w, h: d.h, base }, o = objects[objects.length - 1];
      o.artX = o.x; o.artTop = o.top; house.art = o;
      o.house = house; o.level = levels => lamp === null ? 1 : levels[lamp];
      house.deep = d.deep || Math.min(30, Math.round(d.h * .36)); o.cover = [x, base - d.h - (front.shape && !front.shape.hip ? house.deep : 0), d.w]; o.top -= 36; o.h += 60; o.x -= 26; o.w += 52;                                                 // room for smoke and glow
      lights.push({ x: x + (d.w >> 1), y: base, up: d.h * .3 | 0, r: Math.round(d.w * .8), level: o.level });                      // its windows, for the night around it
      if (house.glass) lights.push({ x: x + (d.w >> 1), y: base, up: d.h * .62 | 0, r: Math.round(d.w * .55), level: o.level });
      block(x - 2, base - house.deep, d.w + 4, house.deep + 1);
    }
    for (const [kind, x, y, n = 0] of PLACED) {
      const [half, up, solidBox, paint, use = {}] = PROPS[kind], down = use.down || 3, high = use.up || up;
      if (use.flat) paint(ground.getContext('2d'), x, y, n);
      else still(x - half - 3, y - high - 3, half * 2 + 7, high + down + 3, y, p => paint(p, x, y, n));
      if (DEEP[kind]) Object.assign(objects[objects.length - 1], { deep: DEEP[kind], open: kind === 'market' && [15, 16] });
      if (use.bulbs) { const o = objects[objects.length - 1], bulbs = use.bulbs([x, y]); o.still = false; o.draw = levels => {                               // dark until the big tree is lit
        const v = id === 'hollow' ? levels[LAMPS.length] : 1; g.drawImage(o.art, o.x, o.top); bulbs.forEach(([a, c], i) => { rect(g, a, c, 2, 2, v > i / bulbs.length ? BULBS[i % 4] : '#3a4470'); if (v > 0) glow(g, a, c, 6, BULBS[i % 4], .35 * v); }); if (v > 0) glow(g, x, y - 14, 34, '#d9772e', .3 * v, .6);
      }; }
      if (solidBox) block(x + solidBox[0], y - solidBox[1], solidBox[2], solidBox[3]);
      if (use.solid2) block(x + use.solid2[0], y - use.solid2[1], use.solid2[2], use.solid2[3]);
      if (use.light) { const [dx, dy, r, hue] = typeof use.light === 'function' ? use.light(n) : use.light; lights.push({ x: x + dx, y, up: -dy, r, level: id === 'hollow' && !['lych', 'yardlamp', 'nativity', 'appletree'].includes(kind) ? levels => .9 * levels[LAMPS.length] : () => .85, hue }); }
      if (use.flames || use.glows || use.votive) {       // what burns is painted afresh each frame
        const o = objects[objects.length - 1], wicks = use.flames?.(n); o.still = false;
        o.draw = (_, time) => { g.drawImage(o.art, o.x, o.top); use.glows?.forEach(([dx, dy, r, c, a]) => glow(g, x + dx, y + dy, r, c, a)); wicks?.forEach(([dx, dy], i) => flame(x + dx, y + dy, time, i + x)); if (use.votive) Church.votives(x, y, time); };
      }
      if (use.label) props.push({ kind, x, y, n, use, box: [x - half - 1, y - high - 1, half * 2 + 3, high + down], paint });
    }
    furnish({ PLACED, cg: ground.getContext('2d'), objects, block, still, plant, inside, pathDistance, water, signpost, drift, canvasOf, setBlock, lights });
    if (!shape) {
      litter(); castShadows();
      for (let i = 0; i < 700 && eyes.length < 26; i++) {  // somebody is watching from between the trees
        const x = noise(i, 131) * WIDTH, y = 70 + noise(i, 132) * (HEIGHT - 120);
        if (!inside(x, y) && inside(x, y + 26) && !eyes.some(e => Math.hypot(e[0] - x, e[1] - y) < 60)) eyes.push([Math.round(x), Math.round(y) + 9]);
      }
    }
    objects.sort((a, b) => a.y - b.y);
  }
  function litter() {                                    // small things on open snow: grass tips, twigs, mounds, bird tracks
    const c = ground.getContext('2d');
    for (let i = 0; i < WIDTH * HEIGHT / 420; i++) {
      const x = Math.floor(noise(i, 31) * WIDTH), y = Math.floor(noise(i, 32) * HEIGHT), n = noise(i, 33);
      if (!inside(x, y) || pathDistance(x, y) < 13 || water(x, y) < 1.2) continue;
      if (n < .34) for (const [dx, h] of [[-2, 2], [0, 4], [2, 3]]) { rect(c, x + dx, y - h, 1, h, '#6f8a86'); rect(c, x + dx, y - h, 1, 1, '#a9b89a'); }
      else if (n < .6) for (let k = -7; k <= 7; k++) { const lift = Math.round((1 - (k / 7) ** 2) * 3); rect(c, x + k, y - lift, 1, 1, SNOW.hi); rect(c, x + k, y + 1, 1, 1, SNOW.shade); }
      else if (n < .72) { rect(c, x, y, 5, 1, WOOD.mid); rect(c, x + 2, y - 1, 1, 1, WOOD.mid); }
      else if (n < .84) for (let k = 0; k < 6; k++) { rect(c, x + k * 5, y + (k % 2) * 2, 2, 1, SNOW.shade); rect(c, x + k * 5 + 2, y - 1 + (k % 2) * 2, 1, 1, SNOW.shade); }
      else { rect(c, x, y - 2, 4, 3, STONE.mid); rect(c, x, y - 2, 4, 1, SNOW.hi); }
    }
  }
  function castShadows() {                               // the moon stands to the right, so shadows lie down to the left
    layShadows(ground, objects.filter(o => !o.flat));
  }

  /* ---------- walking ---------- */
  const cellAt = (x, y) => x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT ? -1 : Math.floor(y / CELL) * COLS + Math.floor(x / CELL);
  const blocked = (x, y) => { const c = cellAt(x, y); return c < 0 || solid[c] === 1; };
  const free = (x, y) => !blocked(x - 3, y) && !blocked(x + 3, y) && !blocked(x - 3, y - 2) && !blocked(x + 3, y - 2);
  function clear(ax, ay, bx, by) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2);
    for (let i = 1; i <= n; i++) if (!free(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false;
    return true;
  }
  const centre = c => [c % COLS * CELL + 2, Math.floor(c / COLS) * CELL + 2];
  // The shortest way to a pixel, or to the closest pixel you can stand on. Cost spreads outwards from the walker in
  // steps of 5 (straight) and 7 (diagonal); then every corner that can be cut is cut.
  function route(fromX, fromY, toX, toY) {
    if (free(toX, toY) && clear(fromX, fromY, toX, toY)) return [[toX, toY]];
    const start = cellAt(fromX, fromY), came = new Int32Array(COLS * ROWS).fill(-1), cost = new Int32Array(COLS * ROWS).fill(1 << 30), rings = [[start]];
    if (start < 0) return [];
    came[start] = start; cost[start] = 0;
    let best = start, bestDistance = Infinity;
    for (let ring = 0; ring < rings.length; ring++) for (const c of rings[ring] || []) {
      if (cost[c] !== ring) continue;
      const [x, y] = centre(c), d = Math.hypot(x - toX, y - toY);
      if (d < bestDistance - .01) { best = c; bestDistance = d; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const n = c + dy * COLS + dx, next = ring + (dx && dy ? 7 : 5), nx = x + dx * CELL, ny = y + dy * CELL;
        if (nx < 0 || ny < 0 || nx >= WIDTH || ny >= HEIGHT || cost[n] <= next || !free(nx, ny) || (dx && dy && (!free(nx, y) || !free(x, ny)))) continue;
        cost[n] = next; came[n] = c; (rings[next] ||= []).push(n);
      }
    }
    const cells = [];
    for (let c = best; c !== start; c = came[c]) cells.unshift(centre(c));
    let end = cells[cells.length - 1] || [fromX, fromY];                                            // then creep to the exact pixel
    const steps = Math.ceil(Math.hypot(toX - end[0], toY - end[1])), [ex, ey] = end;
    for (let i = 1; i <= steps; i++) { const q = [ex + (toX - ex) * i / steps, ey + (toY - ey) * i / steps]; if (!free(...q)) break; end = q; }
    cells.push(end);
    const points = [];
    let at = [fromX, fromY];
    for (let i = 0; i < cells.length;) {
      let j = cells.length - 1;
      while (j > i && !clear(...at, ...cells[j])) j--;
      points.push(at = cells[j]); i = j + 1;
    }
    return points;
  }

  return { eyes, props, id, WIDTH, HEIGHT, start, roofed: !!shape, indoors: !!indoors, exits, houses, build, kind, onIce, free, clear, route, objects, lights, get ground() { return ground; } };
  }

  /* ---------- what makes each area its own ---------- */
  function lampPost({ objects, block, canvasOf, lights }, [x, b], level) {
    lights.push({ x, y: b, up: 26, r: 70, level });
    const art = canvasOf(16, 56), p = art.getContext('2d'); p.translate(8 - x, 54 - b); streetLamp(p, x, b);
    objects.push({ y: b, x: x - 34, top: b - 70, w: 68, h: 90, art, artX: x - 8, artTop: b - 54, draw: levels => { g.drawImage(art, x - 8, b - 54); streetLit([x, b], level(levels)); } });
    block(x - 3, b - 4, 7, 5);
  }
  const drifts = {};                                     // the snow across each trail out of the village: set(is it dug out, can you get through)
  function furnishHollow({ objects, block, still, signpost, drift, canvasOf, setBlock, lights }) {
    lights.push({ x: TREE_AT[0], y: TREE_AT[1] + 4, up: 44, r: 118, level: levels => levels[LAMPS.length] }, { x: 300, y: 462, up: 8, r: 78, level: () => 1 });
    LAMPS.forEach((spot, i) => lampPost({ objects, block, canvasOf, lights }, spot, levels => levels[i]));
    const [tx, tb] = TREE_AT, tall = 122, art = canvasOf(100, tall + 2), treeLights = bigTree(art.getContext('2d'), 50, tall, tall, 43, 8);
    objects.push({ y: tb, x: tx - 60, top: tb - tall - 25, w: 120, h: tall + 60, art, artX: tx - 50, artTop: tb - tall, cover: [tx - 30, tb - tall, 60], draw: (levels, time) => {
      const level = levels[LAMPS.length];
      g.drawImage(art, tx - 50, tb - tall);
      g.save(); g.translate(tx - 50, tb - tall); treeLit(g, 50, tall, Trim.worn ? [] : treeLights, level, time, tall); if (Trim.worn) Trim.onTree(g, 50, tall, tall, 43, level); glow(g, 50, 0, 28, '#ffc65c', level * .55); g.restore();
      glow(g, tx, tb + 3, 70, '#d9772e', level * .34, .3);
    } });
    still(tx - 34, tb - 14, 74, 24, tb + 3, p => { giftArt(p, tx - 30, tb + 4, 14, 11, '#d2433f', '#f7efe2'); giftArt(p, tx - 15, tb + 6, 10, 8, '#4fa36b', '#ffd86b'); giftArt(p, tx + 8, tb + 6, 15, 12, '#3f86a8', '#ffd86b'); giftArt(p, tx + 25, tb + 4, 11, 8, '#c9626c', '#fffaf0'); });
    block(tx - 32, tb - 12, 68, 18);
    still(226, 392, 30, 44, 430, p => snowman(p, 240, 430)); block(232, 422, 16, 9);
    objects.push({ y: 462, x: 260, top: 400, w: 84, h: 90, draw: (_, time) => campfire(g, 300, 462, time) }); block(292, 455, 17, 8);
    for (const r of REGIONS) if (r.exit) {
      const [x, y] = r.exit, [sx, sy] = r.sign;
      still(x - 30, y - 18, 60, 30, y + 4, p => drift(p, x, y));
      const pile = objects[objects.length - 1], d = drifts[r.id] = { cleared: false, set(cleared, open) { d.cleared = cleared; setBlock(x - 28, y - 14, 56, 22, !open); } };
      pile.flat = true; pile.gone = () => d.cleared;
      d.set(false, false);
      still(sx - 10, sy - 20, 22, 24, sy, p => signpost(p, sx, sy)); block(sx - 4, sy - 4, 8, 5);
    }
  }
  function furnishWoods({ PLACED, cg, objects, block, still, plant, inside, pathDistance, water, signpost, lights }) {
    lights.push({ x: 232, y: 316, up: 8, r: 92, level: () => 1 });
    const clearings = [[232, 296, 60], [466, 132, 52], [122, 160, 48], [198, 240, 66], ...PLACED.map(([, x, y]) => [x, y, 27])];
    for (let row = 0, y = 104; y < 470; row++, y += 22) for (let x = 60 + row % 2 * 16; x < 650; x += 32) {
      const px = x + noise(x, y) * 12, py = y + noise(y, x) * 8;
      if (noise(px, py) < .2 || !inside(px, py) || pathDistance(px, py) < 24 || water(px, py) < 1.7 || lineDistance([TRACKS], px, py) < 17) continue;
      if (clearings.some(([cx, cy, r]) => Math.hypot(px - cx, py - cy) < r)) continue;
      plant(px, py); block(px - 5, py - 4, 10, 6);
    }
    for (const { x, y, px } of PRINTS) { for (const [u, v] of px) rect(cg, x + u, y + v + 1, 1, 1, SNOW.hi); for (const [u, v, deep] of px) rect(cg, x + u, y + v, 1, 1, deep ? '#2f4a80' : SNOW.deep); }
    objects.push({ y: 316, x: 200, top: 270, w: 64, h: 74, draw: (_, time) => campfire(g, 232, 316, time) }); block(224, 306, 16, 12);
    for (const [x, y] of [[212, 322], [252, 312]]) { still(x - 9, y - 7, 19, 9, y, p => logSeat(p, x, y)); block(x - 8, y - 6, 16, 6); }
    for (const [x, y] of [[492, 296], [506, 318], [606, 290], [618, 312], [400, 276], [300, 200], [440, 430], [90, 300], [640, 300], [560, 180]]) { still(x - 9, y - 11, 19, 14, y, p => rock(p, x, y)); block(x - 7, y - 6, 14, 6); }
    still(376, 408, 22, 24, 430, p => signpost(p, 386, 430)); block(381, 425, 10, 8);
    still(416, 108, 22, 24, 130, p => signpost(p, 426, 130)); block(421, 125, 10, 8);
    still(466, 108, 30, 24, 130, p => { disc(p, 480, 130, 10, SNOW.shade, .2); sledArt(p, 480, 128); }); block(472, 122, 18, 8);
  }

  function furnishCaves({ PLACED, cg, objects, block, still, setBlock, inside, pathDistance, water, lights }) {
    for (const line of [[[0, 284], [140, 288], [240, 282], [292, 236], [404, 232]]]) for (let i = 1; i < line.length; i++) {   // cart rails
      const [ax, ay] = line[i - 1], [bx, by] = line[i], n = Math.hypot(bx - ax, by - ay);
      for (let k = 0; k < n; k += 7) rect(cg, ax + (bx - ax) * k / n, ay + (by - ay) * k / n - 5, 3, 11, WOOD.dark);
      for (let k = 0; k < n; k++) for (const o of [-3, 3]) { rect(cg, ax + (bx - ax) * k / n, ay + (by - ay) * k / n + o, 1, 1, '#9a96b8'); rect(cg, ax + (bx - ax) * k / n, ay + (by - ay) * k / n + o + 1, 1, 1, '#2a2648'); }
    }
    const taken = [...GEMS, ...PLACED.map(([, x, y]) => [x, y]), [142, 290], [606, 250], [262, 122]];
    for (let i = 0; i < 900; i++) {                      // small crystals and stalagmites, out of everyone's way
      const x = Math.round(noise(i, 71) * 700), y = Math.round(noise(i, 72) * 470);
      if (![[-12, 0], [12, 0], [0, -4], [0, 8]].every(([a, b]) => inside(x + a, y + b)) || pathDistance(x, y) < 20 || water(x, y) < 1.5 || taken.some(([a, b]) => Math.hypot(a - x, b - y) < 25)) continue;
      taken.push([x, y]); if (taken.length > 90) break;
      if (i % 3 === 0) { const hue = GEM_HUES[i % 9 / 3]; still(x - 8, y - 14, 17, 17, y, p => shards(p, x, y, [[-4, 6, 3], [0, 11, 4], [4, 7, 3]], hue)); lights.push({ x, y: y - 5, r: 22, level: () => .75, hue: hue.mid }); }
      else still(x - 7, y - 22, 15, 25, y, p => stalagmite(p, x, y, 10 + i % 9));
      block(x - 5, y - 5, 10, 7);
    }
    GEMS.forEach(([x, b], i) => {
      objects.push({ y: b, x: x - 24, top: b - 44, w: 49, h: 50, draw: levels => greatCrystal(g, x, b, GEM_HUES[i], levels[i], now) });
      block(x - 17, b - 10, 34, 12);
      lights.push({ x, y: b - 14, r: 30, level: () => .7 }, { x, y: b - 12, r: 110, level: levels => levels[i], hue: GEM_HUES[i].mid });
    });
    // Opal's camp
    still(84, 254, 46, 26, 274, p => mineCart(p, 106, 274)); block(92, 264, 30, 10);
    still(176, 254, 16, 24, 276, p => { rect(p, 178, 266, 11, 10, WOOD.line); rect(p, 179, 267, 9, 8, WOOD.mid); rect(p, 179, 270, 9, 1, WOOD.dark); lantern(p, 183, 266); }); block(178, 268, 12, 8);
    lights.push({ x: 183, y: 262, r: 56, level: () => 1, hue: '#d9772e' });
    objects.push({ y: 124, x: 246, top: 100, w: 34, h: 26, draw: () => sleepingBear(g, 262, 122, settings.calm ? 0 : now) }); block(250, 112, 24, 12);
    // the wall that keeps Nutmeg in
    still(498, 220, 28, 66, 262, p => { for (const [dx, y, h] of [[-5, 236, 17], [5, 240, 20], [-2, 249, 22], [6, 258, 21], [-6, 266, 20], [2, 276, 22], [-7, 280, 14]]) shards(p, 512 + dx, y, [[-3, h - 5, 4], [2, h, 5]], GEM_HUES[0]); });
    const wall = objects[objects.length - 1], d = drifts.wall = { cleared: false, set(cleared) { d.cleared = cleared; setBlock(500, 222, 24, 70, !cleared); } };
    wall.gone = () => d.cleared;
    lights.push({ x: 512, y: 256, r: 34, level: () => d.cleared ? 0 : .8, hue: '#3f7fb8' });
    d.set(false);
  }

  const TABLE = [206, 400], STILE = [966, 292];
  function furnishStation(kit) {
    const { cg, objects, block, still, signpost } = kit, [left, top, long] = AREAS.station.deck, end = left + long;
    // the platform: big slabs, a white line on each side to stand behind and a stone front
    for (let y = top; y < 246; y++) for (let x = left; x < end; x++) { const row = (y - top) / 10 | 0, i = x + row % 2 * 9, n = noise(i / 18 | 0, row), joint = i % 18 === 0 || (y - top) % 10 === 0; rect(cg, x, y, 1, 1, joint ? '#4f5d8c' : (y - top) % 10 === 1 ? '#a3b2d6' : n > .7 ? '#8a9ac4' : n > .3 ? '#7b8bb8' : '#6f7fae'); }
    for (const [x, y] of [[left, 208], [Train.BAY, 241]]) { rect(cg, x, y, end - x, 3, '#f2f6ff'); rect(cg, x, y + 3, end - x, 1, '#4f5d8c'); }
    rect(cg, left, 246, long, 6, '#3c4a7c'); for (let x = left; x < end; x += 13) rect(cg, x, 246, 1, 6, '#2a3664'); rect(cg, left, 246, long, 1, '#c3d2ee');
    for (let i = 0; i < 75; i++) { const x = left + 2 + noise(i, 21) * (long - 8), y = 213 + noise(i, 22) * 26; disc(cg, x, y, 2 + noise(i, 23) * 4, i % 2 ? SNOW.light : SNOW.mid, .45); }
    // the lines of the junction, and the siding by the turntable
    for (const line of Train.TRACKS) layRails(cg, line, 13);
    layRails(cg, Array.from({ length: 21 }, (_, i) => { const t = i / 20; return [400 + t * 90, 400 + 46 * t * t * (3 - 2 * t)]; }).concat([[694, 446]]), 12);
    for (const [door, low] of [[1068, 486], [1120, 486]]) layRails(cg, Array.from({ length: 34 }, (_, i) => [800 + i * 7, 400 + (low - 400) * (t => t * t * (3 - 2 * t))(Math.min(1, i / 18))]).concat(Array.from({ length: Math.round((door - 1060) / 7) + 1 }, (_, i) => [1034 + i * 7, low]), Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2; return [door - 26 + Math.sin(a) * 26, low - (low - 461) * (1 - Math.cos(a))]; })), 12);      // out of the shed and round to the yard
    rect(cg, 370, 148, 29, 53, '#6b4632'); for (let y = 148; y < 201; y += 4) { rect(cg, 370, y, 29, 1, '#3a2030'); rect(cg, 370, y + 1, 29, 1, '#a7683c'); }          // boards across the rails
    for (const y of [151, 164, 183, 196]) { rect(cg, 370, y, 29, 1, '#c3cfe8'); rect(cg, 370, y + 1, 29, 1, '#26315a'); }
    // Nobody walks on the lines, except over the boards and in the quiet west end of the yard.
    block(0, 148, 369, 52); block(400, 148, Train.WIDE - 400, 52); block(800, 200, Train.WIDE - 800, 78); block(Train.BAY - 8, 257, 260, 22);
    for (let x = Train.YARD; x < 1290; x += 4) block(x, Train.LINES.yard(x) - 10, 4, 19);
    Train.furnish(kit);
    // crossing gates, signals and the turntable all move
    for (const [x, b, dir] of [[362, 207, 1], [406, 145, -1]]) {
      objects.push({ y: b, x: x - 44, top: b - 52, w: 90, h: 58, draw() {
        const lift = Train.shut ? 0 : 1; rect(g, x - 2, b - 14, 5, 14, WOOD.line); rect(g, x - 1, b - 13, 3, 13, '#f7efe2'); rect(g, x - 1, b - 9, 3, 3, '#d2433f');
        for (let i = 0; i < 40; i++) { const px = lift ? x + dir * i * .16 : x + dir * i, py = lift ? b - 12 - i : b - 11; rect(g, px, py, 2, 2, (i >> 2) % 2 ? '#d2433f' : '#fffaf0'); }
        const blink = Train.shut && (settings.calm || now % .8 < .4); disc(g, x, b - 17, 3, WOOD.line); disc(g, x, b - 17, 2, blink ? '#ff5f52' : '#5a2a34'); if (blink) glow(g, x, b - 17, 14, '#ff5f52', .6);
      } }); block(x - 3, b - 4, 7, 5);
    }
    const signal = (x, b, clear) => { objects.push({ y: b, x: x - 18, top: b - 66, w: 44, h: 70, draw() {
      const go = clear(); rect(g, x - 1, b - 58, 4, 58, '#151022'); rect(g, x, b - 57, 2, 57, '#dfe5f0'); for (let j = 4; j < 56; j += 7) rect(g, x - 1, b - j, 4, 1, '#8b93ab'); rect(g, x - 2, b - 60, 6, 3, SNOW.hi);
      for (let i = 0; i < 16; i++) { const y = b - 52 + (go ? -i * .7 : 0); rect(g, x - i, y, 1, 6, '#151022'); rect(g, x - i, y + 1, 1, 4, i > 10 && i < 13 ? '#fffaf0' : '#d2433f'); }
      const c = go ? '#8ff08a' : '#ff5f52'; rect(g, x + 3, b - 54, 5, 7, '#151022'); rect(g, x + 4, b - 53, 3, 5, c); glow(g, x + 5, b - 50, 13, c, .6);
    } }); block(x - 4, b - 4, 8, 5); };
    signal(350, 174, () => Train.shut); signal(812, 250, () => Train.runs('branch')); signal(1066, 174, () => Train.runs('express')); signal(1210, 238, () => Train.runs('seven')); signal(730, 390, () => Train.runs('mail'));
    for (const x of [806, 1046, 1086, 1194, 1284]) { const y = x === 1284 ? 288 : x > 1080 ? 146 : x > 1000 ? 206 : 284; still(x - 8, y - 14, 17, 17, y, p => { rect(p, x - 6, y - 3, 13, 3, WOOD.line); rect(p, x - 5, y - 3, 11, 1, SNOW.hi); limb(p, x, y - 3, x + 3, y - 11, 1, '#c3cbe0'); disc(p, x + 3, y - 11, 2, x % 4 ? '#ffd86b' : '#d2433f'); }); block(x - 6, y - 4, 13, 5); }      // point levers beside each switch
    const [tx, ty] = TABLE;
    disc(cg, tx, ty, 37, '#26315a', .72); disc(cg, tx, ty, 35, '#8b93ab', .72); disc(cg, tx, ty + 1, 33, '#3c4470', .72); disc(cg, tx, ty + 2, 31, '#2c3358', .72); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; rect(cg, tx + Math.cos(a) * 34, ty + Math.sin(a) * 24, 2, 1, i % 2 ? '#c3cbe0' : '#525a7a'); }
    objects.push({ y: ty + 14, x: tx - 34, top: ty - 60, w: 69, h: 90, draw(_, time) { drawDot(g, tx, ty + 6, Train.table + .35, true); const a = Train.table + .35; smoke(g, tx + Math.cos(a) * 8, ty - 24 + Math.sin(a) * 5, .6, 1, time, 9); } }); block(tx - 34, ty - 24, 69, 50);
    for (const spot of [[440, 218], [570, 218], [712, 218], [360, 372], [160, 372], [528, 368], [354, 138], [746, 298], [866, 292], [1040, 306], [752, 138], [930, 138], [1150, 138], [780, 474], [1006, 474], [1176, 494]]) lampPost(kit, spot, () => 1);
    still(412, 112, 22, 24, 134, p => signpost(p, 422, 134)); block(417, 129, 10, 8);
  }

  const areas = Object.fromEntries(Object.entries(AREAS).map(([id, def]) => [id, makeArea(id, def)]));
  // World is whichever area you are in, plus the ways between them.
  return Object.assign(Object.create(null, Object.fromEntries(['id', 'eyes', 'roofed', 'indoors', 'WIDTH', 'HEIGHT', 'start', 'exits', 'houses', 'kind', 'onIce', 'free', 'clear', 'route', 'objects', 'props', 'lights', 'ground'].map(k => [k, { get: () => current[k] }]))), {
    // Standing in snow that nobody has dug out yet.
    drifted: (x, y) => current.id === 'hollow' && REGIONS.some(r => r.exit && current.exits[r.id] && !drifts[r.id].cleared && Math.hypot(x - current.exits[r.id].at[0], y - current.exits[r.id].at[1]) < 26),       // deep snow, out to where the drift was kicked about
    TREE_AT, LAMPS, GEMS, TABLE, STILE, HOME: AREAS.hollow.start, PRINTS, drifts, has: id => id in areas, arrival: (id, from) => areas[id].exits[from]?.arrive || areas[id].start,
    enter(id) { current = areas[id]; current.build(); },
  });
})();

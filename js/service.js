'use strict';
// The evening service: who sits where, what is said and sung, and when. The words of the prayers and readings are the
// 1662 prayer book, the King James Bible, or our own; the hymns are old tunes (see HYMNS in audio.js) with new words.
const CONGREGATION = (() => {
  Object.assign(LOOKS, {
    wren: { coat: { c: '#fbf7ff', t: '#e8c25a', style: 'dress' }, light: '#ffffff', skin: '#8a5638', scarf: { c: '#a8323f', t: '#ffd86b' }, legs: '#2b2233', hair: '#dfe5f0', hat: null, extra: { shape: 'glasses', c: '#e0a83c' } },
    bellows: { coat: { c: '#2b2f4a', style: 'tux', t: '#3d4468' }, light: '#444c70', skin: '#e8b48c', scarf: '#a8323f', hair: '#c9d3e4', beard: '#dfe5f0', hat: null },
    choirA: { coat: { c: '#a8323f', t: '#fffaf0', style: 'dress' }, light: '#c74a50', skin: '#c98d62', scarf: '#fffaf0', hair: '#3a2430', hat: null },
    choirB: { coat: { c: '#a8323f', t: '#fffaf0', style: 'dress' }, light: '#c74a50', skin: '#6b3f2c', scarf: '#fffaf0', hair: '#22142a', hat: { shape: 'bun', c: '#22142a' } },
    choirC: { child: true, coat: { c: '#a8323f', t: '#fffaf0', style: 'dress' }, light: '#c74a50', skin: '#f0c4a0', scarf: '#fffaf0', hair: '#c2553d', hat: null },
    choirD: { child: true, coat: { c: '#a8323f', t: '#fffaf0', style: 'dress' }, light: '#c74a50', skin: '#a86c48', scarf: '#fffaf0', hair: '#5b3a30', hat: { shape: 'halo', c: '#ffd86b' } },
    thistle: { coat: '#5a6b3c', light: '#7a8c52', skin: '#e0a57c', scarf: '#e08a45', beard: '#eceff5', hair: '#dfe5f0', hat: null },
    odette: { coat: '#6a4a8c', light: '#8a68ad', skin: '#7a4a34', scarf: '#ffd86b', hair: '#22142a', hat: { shape: 'beret', c: '#d2433f', t: '#d2433f' } },
    finch: { child: true, coat: '#3f86a8', light: '#5fa6c8', skin: '#e0a57c', scarf: '#ff9ab8', hair: '#e0a83c', hat: { shape: 'antlers', c: '#8a5638', t: '#8a5638' } },
    mabel: { coat: '#c98a52', light: '#e0a870', skin: '#f0c4a0', scarf: '#4fa36b', hair: '#93343f', hat: { shape: 'bun', c: '#93343f' } },
    ivor: { coat: '#34506b', light: '#4a6f8c', skin: '#6b3f2c', scarf: '#d2433f', hair: '#22142a', hat: null },
    dilly: { child: true, coat: '#d2433f', light: '#e8685a', skin: '#c98d62', scarf: '#fffaf0', hair: '#5b3a30', hat: { shape: 'muffs', c: '#fffaf0', t: '#fffaf0' } },
    gale: { coat: '#2f6350', light: '#417f64', skin: '#f0c4a0', scarf: '#ffc75c', hair: '#c9d3e4', hat: null },
    rufus: { coat: '#8c3a4a', light: '#ad5262', skin: '#a86c48', scarf: '#8ff0e0', beard: '#5b3a30', hair: '#5b3a30', hat: null },
    olive: { coat: '#7a8c3c', light: '#9cae58', skin: '#b97a52', scarf: '#fffaf0', hair: '#3a2430', hat: { shape: 'wreath', c: '#2f7a4a', t: '#ffd86b' } },
    hazel: { coat: '#b0632f', light: '#d08048', skin: '#f0c4a0', scarf: '#ffc75c', hair: '#6b4632', hat: { shape: 'beanie', c: '#e0a83c', t: '#fffaf0' } },
    otto: { coat: '#3a3f5c', light: '#525a80', skin: '#c98d62', scarf: '#8ff0e0', hair: '#eceff5', hat: null },
    wilf: { child: true, coat: '#4fa36b', light: '#6fc48a', skin: '#8a5638', scarf: '#d2433f', hair: '#22142a', hat: { shape: 'pom', c: '#d2433f', t: '#fffaf0' } },
    june: { coat: '#c9626c', light: '#e07f83', skin: '#6b3f2c', scarf: '#ffd86b', hair: '#3a2430', hat: { shape: 'bun', c: '#3a2430' } },
    basil: { coat: '#6b5a3c', light: '#8f7a52', skin: '#e8b48c', scarf: '#3f86a8', hair: '#8a5638', hat: { shape: 'flaps', c: '#6b4632', t: '#f7e6c8' } },
    bertie: { coat: '#4a5a8c', light: '#6878ad', skin: '#f0c4a0', scarf: '#d2433f', hair: '#c2553d', hat: null },
  });
  const stand = (id, name, x, y, part, ...said) => ({ id, name, look: id, home: [x, y], part, said }), sit = (id, name, row, seat, ...said) => ({ ...stand(id, name, ...Church.SEATS[row * 8 + seat], 'pew', ...said), reach: 34 });
  return [
    { ...stand('wren', 'Vicar Wren', 243, 185, 'vicar', 'Sit anywhere. Not on the cat.', 'I keep the sermon short. The soup gets cold.', 'The roof leaks only when I preach.'), reach: 40 },
    { ...stand('bellows', 'Mr. Bellows', 100, 180, 'organ', 'Shh. I am between verses.', 'Forty pipes. One of them is a drainpipe.', 'Low notes go through your boots. Lovely.'), reach: 28 },
    stand('choirA', 'Lark', 148, 162, 'choir', 'I sing high.', 'Bellows speeds up. We just hold on.'), stand('choirB', 'Dove', 165, 162, 'choir', 'I sing low.', 'Row C is a no-sweets row.'),
    stand('choirC', 'Wrenlet', 154, 177, 'choir', 'I know all the words! Most of them.'), stand('choirD', 'Peep', 172, 177, 'choir', 'My halo is a coat hanger.'),
    sit('thistle', 'Mr. Thistle', 0, 1, 'My seat since 1951.', 'I am not asleep. I am listening deeply.'), sit('odette', 'Odette', 0, 3, 'The windows are best at dusk.', 'I painted the third sheep.'),
    sit('mabel', 'Mabel', 0, 5, 'I bring the soup. Leek, tonight.'), sit('finch', 'Finch', 0, 6, 'Is it the loud bit yet?', 'I counted the candles. Lots.'),
    sit('ivor', 'Ivor', 1, 0, 'I hum. Nobody has noticed.'), sit('dilly', 'Dilly', 1, 2, 'My feet do not reach the floor.'), sit('gale', 'Gale', 1, 4, 'Best echo in the valley.'), sit('rufus', 'Rufus', 1, 7, 'Near the stove. I planned ahead.'),
    sit('olive', 'Olive', 2, 1, 'I made the garlands. All ninety metres.'), sit('bertie', 'Bertie', 2, 6, 'I only know the last line. I do it very well.'),
    sit('june', 'June', 1, 3, 'Sit by me. I share my mints.'), sit('hazel', 'Hazel', 2, 4, 'I came for the soup. I stay for the tunes.'), sit('wilf', 'Wilf', 2, 5, 'Is that cat allowed in here?', 'I dropped a mint. It is still rolling.'),
    sit('otto', 'Otto', 3, 2, 'I sit at the back. I leave first. Tactics.'), sit('basil', 'Basil', 3, 7, 'The cold nose is worth it.'),
  ].map(v => ({ ...v, area: 'church', fixed: true, roam: 0, lines: () => [v.said[Math.floor(Math.random() * v.said.length)]] }));
})();

const Service = (() => {
  const ALL = 'All', WREN = 'Vicar Wren';
  const say = (who, ...lines) => lines.map(words => ({ who, words }));
  const PRAYERS = [
    { title: "The Lord's Prayer", mode: 'prayer', lines: say(ALL, 'Our Father, which art in heaven,', 'hallowed be thy name.', 'Thy kingdom come. Thy will be done,', 'in earth, as it is in heaven.', 'Give us this day our daily bread.', 'And forgive us our trespasses,', 'as we forgive them that trespass against us.', 'And lead us not into temptation,', 'but deliver us from evil.', 'For thine is the kingdom, the power, and the glory,', 'for ever and ever. Amen.') },
    { title: 'A reading from Luke', mode: 'reading', lines: [...say(WREN, 'Fear not: for, behold, I bring you good tidings of great joy,', 'which shall be to all people.'), ...say(ALL, 'Glory to God in the highest,', 'and on earth peace, good will toward men.')] },
    { title: 'Evening thanks', mode: 'prayer', lines: [['For warm boots and open doors,', 'we give thanks.'], ['For those out on cold roads tonight,', 'keep them safe.'], ['For the one who left the lights on,', 'we give thanks.'], ['For whoever ate the last mince pie,', 'forgive them. We know who it was.'], ['Peace to this valley,', 'and to every valley. Amen.']].flatMap(([a, b]) => [...say(WREN, a), ...say(ALL, b)]) },
    { title: 'A reading from John', mode: 'reading', lines: [...say(WREN, 'And the light shineth in darkness;', 'and the darkness comprehended it not.'), ...say(ALL, 'Thanks be to God.')] },
  ];
  const bag = shuffleBag(HYMNS.map(h => h.title), 'snowbell-hymns'), draw = () => { const title = bag.next(); return HYMNS.find(h => h.title === title); };
  let part = 0, hymn = draw(), step = null, at = -1, left = 0, length = 1, on = false, sink = -5;
  // Prayer, hymn, a quiet moment, and round again.
  function begin() {
    const turn = part % 3;
    step = turn === 0 ? PRAYERS[(part / 3 | 0) % PRAYERS.length] : turn === 1 ? { title: hymn.title, mode: 'hymn', hymn, lines: hymn.lines } : { title: '', mode: 'quiet', lines: [] };
    at = -1; left = length = turn === 2 ? 5 : turn === 1 ? hymn.lines[0].from * hymn.beat + .4 : 2.6;
    if (turn === 0) Sound.play('toll'); if (turn === 1) Sound.sing(hymn, 0, hymn.lines[0].from, '');
  }
  function onward() {
    if (++at >= step.lines.length) { if (step.mode === 'hymn') hymn = draw(); part++; begin(); return; }
    const l = step.lines[at], last = at === step.lines.length - 1;
    if (step.hymn) { const to = last ? step.hymn.total : step.lines[at + 1].from; Sound.sing(step.hymn, l.from, to, l.words); left = (to - l.from) * step.hymn.beat + (last ? 1.6 : 0); }
    else left = Sound.chant(l.words, l.who === ALL) + (last ? 1.6 : .45);
    length = left;
  }
  return {
    get mode() { return on && step ? step.mode : 'quiet'; }, get sink() { return Math.round(sink); }, get line() { return on && step?.lines[at] || null; }, get title() { return step?.title || ''; },
    get sung() { return Math.min(1, (length - left) / length); }, get hymn() { return hymn; }, get part() { return part; }, set part(n) { part = n; begin(); },
    enter(yes) { if (on === yes) return; on = yes; Sound.place(yes); if (yes) { begin(); at = -1; if (part % 3 === 2) left = 1; } },
    rang() { if (step?.mode === 'quiet') left = Math.min(left, 1.4); },
    update(dt, announce) {
      if (!on) return;
      const want = step.mode === 'hymn' ? -11 : -5; sink = Math.abs(want - sink) < .1 ? want : sink + Math.sign(want - sink) * Math.min(Math.abs(want - sink), dt * 14);
      if ((left -= dt) > 0) return;
      onward(); const l = this.line; if (l) announce(l.who ? `${l.who}: ${l.words}` : l.words);
    },
    // How somebody holds themselves just now.
    pose(f, now, calm) {
      const m = this.mode, sing = m === 'hymn', beat = calm ? 0 : Math.floor(now * 1.6 + f.home[0]) % 2;
      if (f.part === 'vicar') return { view: 'down', pose: m === 'prayer' ? this.line?.who === WREN ? 'bless' : 'pray' : 'idle', carry: m === 'reading' || sing ? 'book' : '' };
      if (f.part === 'organ') return { view: 'up', pose: 'play', k: sing && !calm ? Math.floor(now * 4) % 4 : 0 };
      if (f.part === 'choir') return { view: 'down', pose: m === 'prayer' ? 'pray' : 'idle', carry: sing ? 'book' : '', sway: sing && !calm ? Math.round(Math.sin(now * 1.9 + f.home[0] * .1)) : 0, k: beat, sing: sing && at >= 0 && (calm || Math.floor(now * 5 + f.home[0]) % 3 > 0) };
      return { view: 'up', pose: m === 'prayer' ? 'pray' : 'idle', carry: sing ? 'book' : '', k: beat, down: this.sink };
    },
  };
})();

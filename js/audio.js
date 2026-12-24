'use strict';
// Everything is synthesised here, so there are no recordings to license. The tunes are all public domain.
// Notes are "pitch:beats" (1 beat if omitted); ' is an octave up, , an octave down, r is a rest.
const line = (s, times = 1) => Array(times).fill(s).join(' ');
const SILENT_A = 'g:1.5 a:.5 g e:3', SILENT_B = "a:2 a c':1.5 b:.5 a " + SILENT_A;
const JINGLE = 'e e e:2 e e e:2 e g c:1.5 d:.5 e:4 f f f:1.5 f:.5 f e e e:.5 e:.5';
const HALLS = 'g:1.5 f:.5 e d c d e c d:.5 e:.5 f:.5 d:.5 e:1.5 d:.5 c b, c:2';
const TREE_TUNE = 'f:.75 f:.25 f:1.5 g:.5 a:.75 a:.25 a:1.5 a:.5 g:.5 a:.5 bb e g f r:.5';
const SONGS = [
  { title: 'Silent Night', beats: 3, beat: .62, chords: 'C C C C G G C C F F C C F F C C G G C C C G C C',      // F. X. Gruber, 1818
    tune: `${line(SILENT_A, 2)} d':2 d' b:3 c':2 c' g:3 ${line(SILENT_B, 2)} d':2 d' f':1.5 d':.5 b c':3 e':3 c':1.5 g:.5 e g:1.5 f:.5 d c:6` },
  { title: 'Jingle Bells', beats: 4, beat: .3, chords: 'C C C C F C G G C C C C F C G C',                       // J. L. Pierpont, 1857
    tune: `${JINGLE} e d d e d:2 g:2 ${JINGLE} g g f d c:4` },
  { title: 'Deck the Halls', beats: 4, beat: .34, chords: 'C C G C C C G C G C G G C C F C',                    // Welsh, 16th century
    tune: `${line(HALLS, 2)} d:1.5 e:.5 f d e:1.5 f:.5 g d e:.5 f#:.5 g a:.5 b:.5 c' b a g:2 g:1.5 f:.5 e d c d e c a:.5 a:.5 a:.5 a:.5 g:1.5 f:.5 e d c:2` },
  { title: 'O Christmas Tree', beats: 3, beat: .58, chords: 'F F F Gm F F F Gm F F Gm Gm F F F Gm F',           // German folk tune
    tune: `r:2.5 c:.5 ${TREE_TUNE} c:.5 ${TREE_TUNE} c':.5 c':.5 a:.5 d':1.5 c':.5 c':.5 bb:.5 bb:1.5 bb:.5 bb:.5 g:.5 c':1.5 bb:.5 bb:.5 a:.5 a r:.5 c:.5 ${TREE_TUNE} r:.5` },
  { title: 'Joy to the World', beats: 2, beat: .56, chords: 'C G C C F G C C C C C C C G G C C G C C',         // tune published 1839
    tune: "c' b:.75 a:.25 g:1.5 f:.5 e d c:1.5 g:.5 a:1.5 a:.5 b:1.5 b:.5 c':1.5 c':.5 c':.5 b:.5 a:.5 g:.5 g:.75 f:.25 e:.5 c':.5 c':.5 b:.5 a:.5 g:.5 g:.75 f:.25 e:.5 e:.5 e:.5 e:.5 e:.5 e:.25 f:.25 g:1.5 f:.25 e:.25 d:.5 d:.5 d:.5 d:.25 e:.25 f:1.5 e:.25 d:.25 c:.5 c' a:.5 g:.75 f:.25 e:.5 f:.5 e d c:2 r:2" },
  { title: 'Carol of the Bells', beats: 3, beat: .33, chords: line('g g g g g f e d g f e d g f e d', 2),       // M. Leontovych, 1916
    tune: line(`${line('bb a:.5 bb:.5 g', 8)} ${line("d' c':.5 d':.5 bb", 4)} ${line("bb' a':.5 bb':.5 g'", 4)}`, 2) },
];
// The snowman night: it starts slowly and runs faster towards morning. E. Grieg, 1875.
const NIGHT_SONG = { title: 'In the Hall of the Mountain King', beats: 4, beat: .5, chords: 'Bm Bm Bm Bm F# F# F# F#',
  tune: "b,:.5 c#:.5 d:.5 e:.5 f#:.5 d:.5 f# f:.5 c#:.5 f e:.5 c:.5 e b,:.5 c#:.5 d:.5 e:.5 f#:.5 d:.5 f#:.5 b:.5 a:.5 f#:.5 d:.5 f#:.5 a:2 f#:.5 g#:.5 a#:.5 b:.5 c#':.5 a#:.5 c#' d':.5 a#:.5 d' c#':.5 a#:.5 c#' f#:.5 g#:.5 a#:.5 b:.5 c#':.5 a#:.5 c#' d':.5 a#:.5 d' c#':2" };
const CHORD_NOTES = { Bm: [35, 47, 54], 'F#': [42, 54, 58], C: [48, 55, 64], F: [53, 57, 60], G: [43, 55, 62], Gm: [48, 58, 64], g: [43, 55, 58], f: [41, 53, 58], e: [39, 51, 58], d: [38, 50, 57], Bb: [46, 58, 62], Am: [45, 57, 60] };
// Sung in the church. Old tunes, new words. line = [beat it starts on, words].
const HYMNS = [
  { title: 'Falling Snow', beats: 3, beat: .66, up: 0, chords: 'C C C C G G C C F F C C F F C C G G C C C G C C', tune: SONGS[0].tune,                                                  // Stille Nacht, 1818
    lines: [[0, 'Falling snow, soft and slow,'], [12, 'lamps are lit, windows glow.'], [24, 'Every bell in the valley is still,'], [36, 'starlight sleeps on the top of the hill.'], [48, 'Peace on all who are home,'], [60, 'peace on all who still roam.']] },
  { title: 'Come In from the Winter', beats: 4, beat: .52, up: 5, chords: 'C C G C C Am G G G C G G G C C C C F G C C',                                                                   // Adeste Fideles, 1751
    tune: "r:3 c c:2 g, c d:2 g,:2 e d e f e:2 d c c:2 b, a, b, c d e b,:2 a,:1.5 g,:.5 g,:3 r g:2 f e f:2 e:2 d e c d b,:1.5 a,:.5 g, c c b, c d c:2 g, e e d e f e:2 d e f e d c b,:2 c f e:2 d:1.5 c:.5 c:3 r",
    lines: [[3, 'Come in from the winter,'], [12, 'come in, friends and strangers,'], [19, 'the door is wide open, the fire is bright.'], [36, 'Ring, little snowbells,'], [44, 'ring across the valley.'], [51, 'The light is come to find us,'], [59, 'the dark could never hide us,'], [67, 'the light is come to find us, this Christmas night.']] },
  { title: 'A Very Small Song', beats: 3, beat: .6, up: 0, chords: 'F F F Bb F C C F F F F Bb F C F C F',                                                                               // J. R. Murray, 1887
    tune: "r:2 c' c':1.5 bb:.5 a a:1.5 g:.5 f f e d c:2 c c d c c g e d c f a:2 c' c' bb a a g f f e d c:2 c bb a g a g f g d e f:2 r",
    lines: [[2, 'The stable was cold and the night was so long,'], [14, 'but someone was singing a very small song.'], [26, 'The star leaned to listen, the sheep gathered near,'], [38, 'and everyone whispered: the morning is here.']] },
];
for (const h of HYMNS) h.lines = h.lines.map(([from, words]) => ({ from, words }));
// Which vowel each syllable of a line is built on: enough to give a voice its shape.
const vowelsOf = words => words.toLowerCase().split(/[^a-z']+/).filter(Boolean).flatMap(w => (w.replace(/(?<=[a-z]{2}[^aeiouyl])e$/, '').match(/[aeiouy]+/g) || ['e']).map(v => ({ y: 'i' })[v[0]] || v[0]));
const FORMANTS = { a: [780, 1180, 2750], e: [520, 1780, 2500], i: [320, 2150, 2900], o: [470, 850, 2600], u: [340, 760, 2500] };
for (const song of [...SONGS, ...HYMNS, NIGHT_SONG]) {
  song.chords = song.chords.split(' ');
  song.bars = song.chords.map(() => []); song.notes = [];
  song.total = song.tune.trim().split(/\s+/).reduce((at, token) => {
    const [pitch, beats = '1'] = token.split(':');
    if (pitch !== 'r') {
      const midi = 60 + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[pitch[0]] + (/^.b/.test(pitch) ? -1 : 0) + (pitch.includes('#') ? 1 : 0) + (pitch.includes("'") ? 12 : 0) - (pitch.includes(',') ? 12 : 0);
      song.bars[Math.floor(at / song.beats)].push([midi, at % song.beats]); song.notes.push([midi, at, Number(beats)]);
    }
    return at + Number(beats);
  }, 0);
}

const songBag = shuffleBag(SONGS.map(s => s.title), 'snowbell-songs');   // a different opening carol each visit
const songNamed = title => SONGS.findIndex(s => s.title === title);

const Sound = (() => {
  let ctx, musicBus, soundBus, songBus, hiss, songIndex = songNamed(songBag.next()), bar = 0, pass = 1, nextBar = 0, hushed = false, haunted = 0, score = null, wheels = null;
  const volume = { music: .6, sound: .6 };

  function tone(bus, midi, at, length, gain, type = 'sine', slideTo) {
    const osc = ctx.createOscillator(), env = ctx.createGain(), hz = 440 * 2 ** ((midi - 69) / 12);
    osc.type = type; osc.frequency.setValueAtTime(hz, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(440 * 2 ** ((slideTo - 69) / 12), at + length);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(gain, at + .008);
    env.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(env).connect(bus); osc.start(at); osc.stop(at + length + .02);
  }
  function burst(at, length, gain, from, to, attack = .01) {      // filtered noise: rumbles, booms, a sneeze
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain();
    src.buffer = hiss; src.loop = true; filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, at); filter.frequency.exponentialRampToValueAtTime(to, at + length);
    env.gain.setValueAtTime(.0001, at); env.gain.linearRampToValueAtTime(gain, at + attack);
    env.gain.exponentialRampToValueAtTime(.0001, at + length);
    src.connect(filter).connect(env).connect(soundBus); src.start(at); src.stop(at + length + .02);
  }
  function schedule() {
    if (inside || lent) return;                            // the organ, or something worse, has the floor
    while (nextBar < ctx.currentTime + 1) {
      const song = score ? score.song : haunted ? NIGHT_SONG : SONGS[songIndex], beatLong = song.beat / (score?.speed || haunted || 1);
      for (const [note, beat] of song.bars[bar]) {
        tone(songBus, note + 12, nextBar + beat * beatLong, haunted ? .5 : 1.6, .15);
        tone(songBus, note + 24, nextBar + beat * beatLong, .6, .04);
      }
      const chord = CHORD_NOTES[song.chords[bar]];
      for (let i = 0; i < song.beats; i++) tone(songBus, chord[[0, 1, 2, 1][i]], nextBar + i * beatLong, haunted ? .5 : 1.1, haunted ? .09 : .065, 'triangle');
      nextBar += beatLong * song.beats;
      if (++bar < song.bars.length) continue;
      bar = 0;
      // short carols play twice
      if (!haunted && !score && pass++ * song.total * song.beat > 28) { pass = 1; songIndex = songNamed(songBag.next()); nextBar += 1.2; }
    }
  }
  function startSong(index) {
    songIndex = index; bar = 0; pass = 1;
    if (!ctx || inside || lent) return;
    if (songBus) {                                                // silence notes already queued
      const old = songBus;
      old.gain.setTargetAtTime(0, ctx.currentTime, .08);
      setTimeout(() => old.disconnect(), 700);
    }
    songBus = ctx.createGain(); songBus.connect(musicBus);
    nextBar = ctx.currentTime + .3;
  }
  /* ---------- the church: an organ, a choir and people talking, all in one big stone room ---------- */
  let nave = null, pipes, inside = false, lent = false;
  function room() {                                      // built once per visit, so leaving silences everything at once
    const seconds = 2.6, echo = ctx.createBuffer(2, ctx.sampleRate * seconds | 0, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); let soft = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; soft += (Math.random() * 2 - 1 - soft) * (.75 - t * .6); d[i] = soft * (1 - t) ** 3; } }
    const make = (bus, wet) => { const dry = ctx.createGain(), hall = ctx.createConvolver(), back = ctx.createGain(); hall.buffer = echo; back.gain.value = wet; dry.connect(bus); dry.connect(hall).connect(back).connect(bus); return { dry, back }; };
    nave = { music: make(musicBus, .55), voice: make(soundBus, .5) };
    pipes = pipes || ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .55, .3, .28, 0, .12, 0, .1]));
  }
  function held(bus, midi, at, length, gain) {           // an organ pipe: full at once, and it stays until the key comes up
    const osc = ctx.createOscillator(), env = ctx.createGain(); osc.setPeriodicWave(pipes); osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    env.gain.setValueAtTime(0, at); env.gain.linearRampToValueAtTime(gain, at + .05); env.gain.setValueAtTime(gain, at + Math.max(.06, length - .06)); env.gain.linearRampToValueAtTime(0, at + length + .1);
    osc.connect(env).connect(bus); osc.start(at); osc.stop(at + length + .15);
  }
  // One voice. notes = [midi, start, length, vowel]; slide = how far the pitch falls within a note, as speech does.
  function voice(bus, notes, gain, { slide = 0, shake = 14, depth = 1 } = {}) {
    const osc = ctx.createOscillator(), env = ctx.createGain(), first = notes[0][1], end = notes[notes.length - 1][1] + notes[notes.length - 1][2] + .2; osc.type = 'sawtooth'; env.gain.setValueAtTime(0, first);
    const wave = ctx.createOscillator(), wide = ctx.createGain(); wave.frequency.value = 4.6 + Math.random() * 1.2; wide.gain.value = shake; wave.connect(wide).connect(osc.detune);
    const mouth = [0, 1, 2].map(i => { const f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = 'bandpass'; f.Q.value = [6, 9, 10][i]; v.gain.value = [1, .55, .2][i]; osc.connect(f).connect(v).connect(env); return f; });
    for (const [midi, at, length, vowel] of notes) {
      const hz = 440 * 2 ** ((midi - 69) / 12); osc.frequency.setTargetAtTime(hz, at, .018); if (slide) osc.frequency.setTargetAtTime(hz * 2 ** (-slide / 12), at + length * .4, .08);
      FORMANTS[vowel].forEach((f, i) => mouth[i].frequency.setTargetAtTime(f * depth, at, .03));
      env.gain.setTargetAtTime(gain, at, .03); env.gain.setTargetAtTime(gain * .12, at + length * .82, .035);
    }
    env.gain.setTargetAtTime(0, end - .2, .05); env.connect(bus); osc.start(first); wave.start(first); osc.stop(end + .1); wave.stop(end + .1);
  }
  function sing(hymn, from, to, words) {                 // the notes between two beats; without words, the organ plays alone
    const t = ctx.currentTime + .06, sec = b => t + (b - from) * hymn.beat, bus = nave.music.dry, notes = hymn.notes.filter(n => n[1] >= from && n[1] < to), said = vowelsOf(words);
    for (const [midi, at, beats] of notes) { held(bus, midi + hymn.up, sec(at), beats * hymn.beat, .075); held(bus, midi + hymn.up + 12, sec(at), beats * hymn.beat, .024); }
    for (let b = from; b < to;) { const bar = Math.floor(b / hymn.beats), next = Math.min(to, (bar + 1) * hymn.beats); for (const n of CHORD_NOTES[hymn.chords[bar]]) held(bus, n + hymn.up, sec(b), (next - b) * hymn.beat, .036); b = next; }
    if (!said.length) { notes.length || held(bus, 60 + hymn.up, t, .5, .03); return; }
    const line = move => notes.map(([midi, at, beats], i) => [midi + hymn.up + move, sec(at) + Math.random() * .03, beats * hymn.beat, said[Math.min(said.length - 1, i)]]);
    voice(bus, line(0), .26, { depth: 1.12 }); voice(bus, line(0), .17, { depth: 1.05, shake: 22 }); voice(bus, line(-12), .28, { depth: .92 }); voice(bus, line(-12), .2, { depth: .88, shake: 20 });
  }
  const pace = words => {                                // when each syllable of a spoken line falls, and how long the line takes
    let t = 0; const out = [];
    for (const piece of words.match(/[^,.;:]+[,.;:]*/g) || []) { vowelsOf(piece).forEach(v => { out.push([v, t]); t += .215; }); t += /[.;:]/.test(piece) ? .34 : /,/.test(piece) ? .2 : 0; }
    return [out, t];
  };
  function chant(words, many) {
    const t = ctx.currentTime + .05, [said] = pace(words), bus = nave.voice.dry, n = said.length;
    for (const [pitch, depth, gain, late] of many ? [[45, .95, .13, 0], [48, .98, .11, .05], [52, 1.05, .1, .02], [57, 1.12, .1, .07], [60, 1.18, .08, .04], [64, 1.3, .05, .09]] : [[53, 1.08, .3, 0]])
      voice(bus, said.map(([v, at], i) => [pitch + (many ? 1 : 2.6) * (1 - i / n) + (i % 3 === 1 ? .8 : 0) - (i === n - 1 ? 1.6 : 0), t + late + at + Math.random() * (many ? .05 : .012), i === n - 1 ? .34 : .2, v]), gain * 4, { slide: 1.2, shake: 6, depth });
    for (const [, at] of said) if (Math.random() < .6) burst(t + at - .02, .06, many ? .035 : .025, 5200, 2600);      // the s and t of it
  }
  function apply() {
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(hushed ? 0 : volume.music, ctx.currentTime, .05);
    soundBus.gain.setTargetAtTime(volume.sound, ctx.currentTime, .05);
  }
  return {
    // Tried as the page opens; browsers that block sound until the first click or key press resume it then.
    start() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      musicBus = ctx.createGain(); soundBus = ctx.createGain();
      musicBus.gain.value = volume.music; soundBus.gain.value = volume.sound;
      musicBus.connect(ctx.destination); soundBus.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      startSong(songIndex);
      setInterval(schedule, 250);
      document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
    },
    setVolume(kind, value) { volume[kind] = value; apply(); },
    place(on) {                                          // into the church, or out again
      inside = on; if (!ctx) return;
      if (nave) { const old = nave, t = ctx.currentTime; nave = null; for (const b of [old.music, old.voice]) { b.dry.gain.setTargetAtTime(0, t, .1); b.back.gain.setTargetAtTime(0, t, .25); } setTimeout(() => { for (const b of [old.music, old.voice]) { b.dry.disconnect(); b.back.disconnect(); } }, 1500); }
      if (on) { songBus?.gain.setTargetAtTime(0, ctx.currentTime, .2); room(); } else startSong(songIndex);
    },
    sing(hymn, from, to, words) { if (ctx?.state === 'running' && inside) { nave || room(); sing(hymn, from, to, words); } },
    chant(words, many) { if (ctx?.state === 'running' && inside) { nave || room(); chant(words, many); } return pace(words)[1] + (many ? .2 : 0); },
    haunt(speed) { const was = haunted; haunted = speed; if (!speed !== !was) startSong(songIndex); },      // 0: back to the carols
    // One tune over and over for a game, at any speed ('' gives the carols back). A new speed does not start it again.
    score(title, speed = 1) {
      if (!title) { if (score) { score = null; startSong(songIndex); } return; }
      if (score?.song.title === title) { score.speed = speed; return; }
      score = { song: title === NIGHT_SONG.title ? NIGHT_SONG : SONGS[songNamed(title)], speed }; startSong(songIndex);
    },
    // Any sound of play(), from the left (-1) to the right (1), near (1) or far (0).
    from(name, pan, near = 1, step = 0) {
      if (ctx?.state !== 'running' || near < .02) return;
      const bus = soundBus, gain = ctx.createGain(), side = ctx.createStereoPanner(); gain.gain.value = near; side.pan.value = Math.max(-1, Math.min(1, pan)); gain.connect(side).connect(bus);
      soundBus = gain; try { this.play(name, step); } finally { soundBus = bus; } setTimeout(() => side.disconnect(), 6000);
    },
    // The roll of wheels that never stops while a train is near: loudness, side, and how bright it sounds. 0 ends it.
    roll(level, pan = 0, tone = 160) {
      if (ctx?.state !== 'running') return; const t = ctx.currentTime;
      if (!wheels) { if (!level) return; const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain(), side = ctx.createStereoPanner(); src.buffer = hiss; src.loop = true; low.type = 'lowpass'; gain.gain.value = 0; src.connect(low).connect(gain).connect(side).connect(soundBus); src.start(); wheels = { src, low, gain, side }; }
      wheels.gain.gain.setTargetAtTime(level, t, .12); wheels.side.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, .08); wheels.low.frequency.setTargetAtTime(tone, t, .1);
      if (!level) { const old = wheels; wheels = null; setTimeout(() => { old.src.stop(); old.side.disconnect(); }, 900); }
    },
    // The 3D house makes its own noises: it gets the raw parts, and the carols wait until it gives them back.
    lend(on) { lent = on; if (!ctx) return null; if (on) songBus?.gain.setTargetAtTime(0, ctx.currentTime, .3); else startSong(songIndex); return { ctx, bus: soundBus, music: musicBus, hiss }; },
    hush(on) { hushed = on; apply(); },
    get song() { return SONGS[songIndex].title; },
    nextSong() { startSong(songNamed(songBag.next())); },
    playSong(title) { startSong(songNamed(songBag.take(title))); },
    play(name, step = 0) {
      if (ctx?.state !== 'running') return;
      const t = ctx.currentTime, s = (...a) => tone(soundBus, ...a);
      if (name === 'toll') for (const [ratio, gain, length] of [[.5, .16, 5], [1, .14, 3.4], [1.2, .1, 2.6], [1.5, .06, 2], [2, .08, 1.6], [2.67, .04, .9]]) tone(nave?.voice.dry || soundBus, 57 + 12 * Math.log2(ratio), t, length, gain);
      if (name === 'organ') for (const [i, d] of [0, 7, 12].entries()) { nave || room(); held(nave.music.dry, [36, 43, 48, 55, 60][step] + d, t, .9 - i * .05, .06); }
      if (name === 'thump') { s(36, t, .16, .3, 'sine', 28); s(34, t + .17, .2, .22, 'sine', 26); }
      if (name === 'move') s(79, t, .06, .06, 'triangle');
      if (name === 'select') { s(72, t, .12, .12, 'triangle'); s(79, t + .07, .2, .12, 'triangle'); }
      if (name === 'light') [76, 79, 84].forEach((n, i) => s(n, t + i * .06, .5, .1));
      if (name === 'dark') { s(72, t, .15, .09); s(67, t + .07, .25, .09); }
      if (name === 'tree') [72, 76, 79, 84, 88].forEach((n, i) => s(n, t + i * .09, 1.1, .11));
      if (name === 'meow') { s(74, t, .13, .09, 'triangle', 81); s(81, t + .12, .25, .09, 'triangle', 72); }
      if (name === 'bigmeow') { s(50, t, .3, .2, 'triangle', 60); s(60, t + .28, .8, .2, 'triangle', 46); }
      if (name === 'powerdown') s(64, t, 1, .12, 'triangle', 34);
      if (name === 'rumble') burst(t, 2.2, .5, 90, 160, .8);
      if (name === 'inhale') { burst(t, .5, .09, 900, 2200, .4); burst(t + .7, .6, .13, 900, 2800, .5); }
      if (name === 'sneeze') { burst(t, .9, .5, 5000, 300); s(70, t, .35, .16, 'triangle', 48); }
      if (name === 'launch') { burst(t, 2, .5, 300, 1800, .3); s(48, t, 1.6, .08, 'triangle', 84); }
      if (name === 'toot') { const n = [60, 65, 70, 72, 77, 82][step], own = step > 2; for (const d of own ? [0] : [0, 4, 7]) { s(n + d - 1, t, .1, own ? .1 : .05, own ? 'sine' : 'triangle', n + d); s(n + d, t + .06, .5, own ? .13 : .07, own ? 'sine' : 'triangle'); } burst(t, .4, own ? .03 : .06, 3200, 1800, .04); }     // 0-2 a train, 3-5 a tin whistle
      if (name === 'clank') { s(43, t, .07, .12, 'square', 36); burst(t, .06, .12, 4200, 1400); burst(t + .07, .05, .07, 3000, 1000); }
      if (name === 'chuff') { burst(t, .16, .16, 1500, 300); burst(t + .16, .12, .09, 1200, 260); }
      if (name === 'boom') { burst(t, 1, .5, 700, 60); s(45, t, .4, .25, 'sine', 28); }
      if (name === 'chime') s([72, 74, 76, 79, 81, 84, 86, 88, 91][step], t, .7, .08);
      if (name === 'hello') { s(76, t, .1, .1, 'triangle'); s(81, t + .1, .18, .1, 'triangle'); }
      if (name === 'woof') for (const d of [0, .18]) s(62, t + d, .1, .2, 'triangle', 50);
      if (name === 'tweet') [96, 100, 97, 101].forEach((n, i) => s(n, t + i * .09, .08, .06, 'sine', n + 3));
      if (name === 'jingle') for (let i = 0; i < 5; i++) { s(100, t + i * .14, .12, .04); s(105, t + i * .14, .1, .03); }
      if (name === 'crunch') { burst(t, .09, .22, 2400, 900); burst(t + .07, .08, .16, 1800, 700); }
      if (name === 'star') [88, 91, 96, 100].forEach((n, i) => s(n, t + i * .05, .4, .05));
      if (name === 'hoho') for (const d of [0, .32, .64]) s(52, t + d, .26, .22, 'triangle', 47);
      if (name === 'nom') { burst(t, .12, .35, 1500, 300); burst(t + .16, .12, .3, 1200, 250); }
      if (name === 'burp') s(43, t, .5, .22, 'sawtooth', 36);
      if (name === 'tap') { s(93, t, .3, .12); burst(t, .05, .2, 3000, 900); }
      if (name === 'ember') { s(50, t, .3, .2, 'triangle', 80); burst(t, .5, .32, 2600, 240); [81, 86, 93].forEach((n, i) => s(n, t + .05 + i * .05, .35, .05)); }
      if (name === 'melt') { burst(t, 1.3, .3, 6000, 500, .05); s(76, t, 1, .1, 'triangle', 40); }
      if (name === 'punch') { s(88, t, .05, .14, 'square', 76); s(96, t + .09, .3, .08); }
      if (name === 'brake') { for (const d of [0, .3, .7]) s(98 + d * 9, t + d, 2.2 - d, .035, 'sawtooth', 91); burst(t, 2.8, .4, 5200, 300, .3); }
      if (name === 'splash') { burst(t, .5, .4, 3000, 400); s(80, t + .08, .25, .06, 'sine', 60); }
      if (name === 'clack') { burst(t, .05, .2, 900, 300); burst(t + .13, .05, .15, 800, 260); }
      if (name === 'hop') s(57, t, .1, .1, 'sine', 69);
      if (name === 'pop') s(60, t, .18, .2, 'sine', 84);
    },
  };
})();

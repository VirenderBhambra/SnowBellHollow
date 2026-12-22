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
const CHORD_NOTES = { C: [48, 55, 64], F: [53, 57, 60], G: [43, 55, 62], Gm: [48, 58, 64], g: [43, 55, 58], f: [41, 53, 58], e: [39, 51, 58], d: [38, 50, 57] };
for (const song of SONGS) {
  song.chords = song.chords.split(' ');
  song.bars = song.chords.map(() => []);
  song.total = song.tune.trim().split(/\s+/).reduce((at, token) => {
    const [pitch, beats = '1'] = token.split(':');
    if (pitch !== 'r') {
      const midi = 60 + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[pitch[0]] + (/^.b/.test(pitch) ? -1 : 0) + (pitch.includes('#') ? 1 : 0) + (pitch.includes("'") ? 12 : 0) - (pitch.includes(',') ? 12 : 0);
      song.bars[Math.floor(at / song.beats)].push([midi, at % song.beats]);
    }
    return at + Number(beats);
  }, 0);
}

const songBag = shuffleBag(SONGS.map(s => s.title), 'snowbell-songs');   // a different opening carol each visit
const songNamed = title => SONGS.findIndex(s => s.title === title);

const Sound = (() => {
  let ctx, musicBus, soundBus, songBus, hiss, songIndex = songNamed(songBag.next()), bar = 0, pass = 1, nextBar = 0, hushed = false;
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
    while (nextBar < ctx.currentTime + 1) {
      const song = SONGS[songIndex];
      for (const [note, beat] of song.bars[bar]) {
        tone(songBus, note + 12, nextBar + beat * song.beat, 1.6, .15);
        tone(songBus, note + 24, nextBar + beat * song.beat, .6, .04);
      }
      const chord = CHORD_NOTES[song.chords[bar]];
      for (let i = 0; i < song.beats; i++) tone(songBus, chord[[0, 1, 2, 1][i]], nextBar + i * song.beat, 1.1, .065, 'triangle');
      nextBar += song.beat * song.beats;
      if (++bar < song.bars.length) continue;
      bar = 0;
      // short carols play twice
      if (pass++ * song.total * song.beat > 28) { pass = 1; songIndex = songNamed(songBag.next()); nextBar += 1.2; }
    }
  }
  function startSong(index) {
    songIndex = index; bar = 0; pass = 1;
    if (!ctx) return;
    if (songBus) {                                                // silence notes already queued
      const old = songBus;
      old.gain.setTargetAtTime(0, ctx.currentTime, .08);
      setTimeout(() => old.disconnect(), 700);
    }
    songBus = ctx.createGain(); songBus.connect(musicBus);
    nextBar = ctx.currentTime + .3;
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
    hush(on) { hushed = on; apply(); },
    get song() { return SONGS[songIndex].title; },
    nextSong() { startSong(songNamed(songBag.next())); },
    playSong(title) { startSong(songNamed(songBag.take(title))); },
    play(name, step = 0) {
      if (ctx?.state !== 'running') return;
      const t = ctx.currentTime, s = (...a) => tone(soundBus, ...a);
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
      if (name === 'pop') s(60, t, .18, .2, 'sine', 84);
    },
  };
})();

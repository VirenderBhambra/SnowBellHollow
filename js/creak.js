'use strict';
// The noises of the 3D house. Each comes from a place, so with headphones you can point at it, and walls between you and it muffle it.
const Creak = (() => {
  let kit = null, out, dull, low, room, beatAt = 0, tuneAt = 0, tune = 0, tense = 0;
  const hz = midi => 440 * 2 ** ((midi - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
  function tone(to, midi, at, length, gain, type = 'sine', slide) {
    const o = kit.ctx.createOscillator(), e = kit.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(hz(midi), at); if (slide) o.frequency.exponentialRampToValueAtTime(hz(slide), at + length);
    e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(gain, at + .008); e.gain.exponentialRampToValueAtTime(.0001, at + length); o.connect(e).connect(to); o.start(at); o.stop(at + length + .02);
  }
  function air(to, at, length, gain, from, end, attack = .008, type = 'lowpass', q = 1) {
    const n = kit.ctx.createBufferSource(), f = kit.ctx.createBiquadFilter(), e = kit.ctx.createGain(); n.buffer = kit.hiss; n.loop = true; n.loopStart = Math.random() * .5; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(end, at + length);
    e.gain.setValueAtTime(.0001, at); e.gain.linearRampToValueAtTime(gain, at + attack); e.gain.exponentialRampToValueAtTime(.0001, at + length); n.connect(f).connect(e).connect(to); n.start(at); n.stop(at + length + .02);
  }
  const growl = (to, at, length, gain, midi, end) => {      // two rough voices that do not agree
    for (const d of [0, .37, 6.6]) { const o = kit.ctx.createOscillator(), e = kit.ctx.createGain(), f = kit.ctx.createBiquadFilter(), w = kit.ctx.createOscillator(), a = kit.ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(midi + d), at); o.frequency.exponentialRampToValueAtTime(hz(end + d), at + length); w.frequency.value = rnd(19, 31); a.gain.value = 260; w.connect(a).connect(o.detune); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(420, at); f.frequency.linearRampToValueAtTime(900, at + length * .35); f.frequency.linearRampToValueAtTime(300, at + length); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(gain, at + .05); e.gain.exponentialRampToValueAtTime(.0001, at + length); o.connect(f).connect(e).connect(to); for (const x of [o, w]) { x.start(at); x.stop(at + length + .05); } }
  };
  const NOISES = {
    step: (b, t) => { air(b, t, .22, .9, 260, 60); tone(b, 33, t, .2, .7, 'sine', 24); air(b, t + rnd(.05, .1), .16, .1, 1500, 700, .03, 'bandpass', 9); if (Math.random() < .5) tone(b, rnd(98, 104), t + .04, .25, .03); },
    clack: (b, t) => { for (const d of [0, .07]) { tone(b, 74 - d * 60, t + d, .05, .4, 'square', 60); air(b, t + d, .04, .4, 3000, 1200); } },
    mine: (b, t) => { air(b, t, .09, .16, 420, 150); if (Math.random() < .12) air(b, t + .03, .3, .05, 700, 1100, .1, 'bandpass', 14); },
    bell: (b, t) => { for (const [r, g] of [[1, .22], [2.4, .1], [3.9, .05]]) tone(b, 88 + 12 * Math.log2(r), t, 1.1 / r + .3, g); tone(b, 95, t + .12, .7, .07); },
    tick: (b, t) => { tone(b, 86, t, .03, .12, 'triangle'); air(b, t, .02, .2, 3500, 2000); },
    fire: (b, t) => { for (let i = 0; i < 4; i++) air(b, t + rnd(0, .5), .03, rnd(.05, .2), 3800, 1400); },
    breath: (b, t) => { air(b, t, .8, .5, 500, 1300, .5, 'bandpass', 2.4); air(b, t + .95, 1.1, .6, 900, 240, .25, 'bandpass', 2); growl(b, t + .95, .9, .07, 30, 25); },
    sniff: (b, t) => { for (const d of [0, .3, .55, 1.2]) air(b, t + d, .22, .7, 900, 2600, .14, 'bandpass', 1.8); },
    hoho: (b, t) => { for (const d of [0, .62, 1.24]) { growl(b, t + d, .5, .5, 38 - d * 3, 31 - d * 3); air(b, t + d, .3, .2, 700, 300, .04); } },
    thud: (b, t) => { air(b, t, .9, 1.6, 420, 40); tone(b, 36, t, .7, 1, 'sine', 20); for (let i = 0; i < 9; i++) air(b, t + .2 + i * rnd(.05, .12), .06, .3, 2400, 700); },
    roar: (b, t) => { growl(b, t, 1.3, .8, 46, 34); air(b, t, 1.1, .5, 2600, 400, .06); },
    laugh: (b, t) => { for (let i = 0; i < 6; i++) tone(b, 84 - i, t + i * .11, .1, .1, 'triangle', 80 - i); },
  };
  const FLAT = {
    shut: t => air(out, t, .18, .25, 900, 160), open: t => air(out, t, .16, .18, 260, 1100, .06),
    sting: t => { for (const n of [82, 83, 88.5, 89.4]) tone(out, n, t, 1.5, .075, 'sawtooth', n - .6); air(out, t, .3, .35, 6000, 900); tone(out, 30, t, 1.3, .55, 'sine', 24); },
    scream: t => { growl(out, t, 1.25, 1.1, 58, 42); growl(out, t, 1, .7, 77, 60); air(out, t, 1.15, .95, 7000, 900, .012); for (const n of [90, 91.3, 96.6]) tone(out, n, t, 1, .13, 'sawtooth', n - 9); tone(out, 28, t, 1.2, .9, 'sine', 20); },
    bang: t => { air(out, t, .35, 1, 5000, 200); for (const d of [0, .09, .18]) tone(out, 76, t + d, .08, .3, 'square', 58); },
    nod: t => { tone(out, 62, t, .3, .12, 'triangle', 74); },
    got: t => [76, 83, 88].forEach((n, i) => tone(out, n, t + i * .09, 1.4, .13)),
    tuck: t => { air(out, t, .6, .3, 900, 200, .25); [64, 62, 59].forEach((n, i) => tone(out, n + .3, t + .5 + i * .35, 1, .07)); },
    won: t => { [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [72, 76, 79, 84, 88]].forEach((c, i) => c.forEach((n, k) => { tone(out, n, t + i * .42 + k * .03, i === 3 ? 4 : 1.2, .1); tone(out, n + 12, t + i * .42 + k * .05, 1, .04, 'triangle'); })); },
  };
  function start() {
    kit = Sound.lend(true); if (!kit) return; const { ctx, bus, hiss } = kit;
    out = ctx.createGain(); out.connect(bus); dull = ctx.createGain(); room = ctx.createConvolver();
    const n = ctx.sampleRate * 1.1 | 0, echo = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); let s = 0; for (let i = 0; i < n; i++) { s += (Math.random() * 2 - 1 - s) * .35; d[i] = s * (1 - i / n) ** 4; } } room.buffer = echo; dull.gain.value = .5; dull.connect(room).connect(out);
    low = ctx.createGain(); low.gain.value = 0; low.connect(out); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; f.connect(low);
    low.voices = [29, 29.35, 36.2].map(m => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.connect(f); o.start(); return o; });
    const w = ctx.createBufferSource(), wf = ctx.createBiquadFilter(), wg = ctx.createGain(); w.buffer = hiss; w.loop = true; w.playbackRate.value = .5; wf.type = 'bandpass'; wf.frequency.value = 330; wf.Q.value = 2.2; wg.gain.value = .05; w.connect(wf).connect(wg).connect(out); w.start(); low.voices.push(w);
    beatAt = 0; tune = 0; tuneAt = ctx.currentTime + 1;
  }
  function stop() { if (!kit) { Sound.lend(false); return; } const was = out, v = low.voices; was.gain.setTargetAtTime(0, kit.ctx.currentTime, .15); setTimeout(() => { v.forEach(o => o.stop()); was.disconnect(); }, 900); kit = null; Sound.lend(false); }
  const live = () => kit && kit.ctx.state === 'running';
  let ear = [0, 1, 0];
  return {
    start, stop,
    // Every frame: where your ears are, how frightened you are (0 to 1), and whether your eyes are shut.
    hear(at, yaw, fear, shut) {
      ear = at; if (!live()) return; const { ctx } = kit, L = ctx.listener, t = ctx.currentTime, f = [Math.sin(yaw), 0, Math.cos(yaw)];
      if (L.positionX) { L.positionX.value = at[0]; L.positionY.value = at[1]; L.positionZ.value = at[2]; L.forwardX.value = f[0]; L.forwardY.value = 0; L.forwardZ.value = f[2]; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(...at); L.setOrientation(...f, 0, 1, 0); }
      tense += (fear - tense) * .05; low.gain.setTargetAtTime((.05 + tense * .22) * (shut ? .5 : 1), t, .2);
      if (fear > .25 && t > beatAt) { const g = .25 + fear * .5; tone(out, 33, t, .14, g, 'sine', 27); tone(out, 31, t + .17, .16, g * .7, 'sine', 25); beatAt = t + 1.15 - fear * .65; }
    },
    // A noise at a place. walls: how many stand between it and you.
    at(name, [x, y, z], power = 1, walls = 0) {
      if (!live() || Math.hypot(x - ear[0], z - ear[2]) > 17) return; const { ctx } = kit, p = ctx.createPanner(), g = ctx.createGain(), f = ctx.createBiquadFilter(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.5; p.rolloffFactor = 1.15;
      if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); f.type = 'lowpass'; f.frequency.value = [9000, 1500, 750][Math.min(2, walls)]; g.gain.value = power; g.connect(f).connect(p); p.connect(out); p.connect(dull); NOISES[name](g, ctx.currentTime + .005); setTimeout(() => p.disconnect(), 5000);
    },
    flat(name) { if (live()) FLAT[name](kit.ctx.currentTime + .005); },
    // Silent Night on a music box that is running down. speed 1 is right, less is wrong.
    box(at, speed, walls) { if (!live() || kit.ctx.currentTime < tuneAt) return; const { notes, beat } = SONGS[0], n = notes[tune % notes.length], next = notes[(tune + 1) % notes.length]; tune = (tune + 1) % notes.length; tuneAt = kit.ctx.currentTime + Math.max(.2, tune ? next[1] - n[1] : 6) * beat / speed; NOISES.note = (b, t) => { tone(b, n[0] + 24 - (1 - speed) * 7 + rnd(-.12, .12), t, 1.3, .1); tone(b, n[0] + 36, t, .3, .03); }; this.at('note', at, .8, walls); },
  };
})();

/* All sound is made in the browser. The tune, "Trot Through the Snow", was written for this game. */
window.SND = (() => {
  const VOL = .8, MUS = .8;
  let ac = null, out, music, muted = false, song = null, timer = 0, next = 0, idx = 0, noiseBuf;
  try { muted = localStorage.getItem('santa-muted') === '1'; } catch (e) {}
  const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const hz = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + 12 * (+m[2] + 1) - 69) / 12); };
  /* ---------- the tune: 4/4, swung, G major, last chorus a step higher ----------
     Each bar: chord | notes as "name length" ("-" is a rest). Lengths are in beats. */
  const PART = {
    intro: ['G|- 4', 'G|- 4', 'Em|- 2,D5 .5,E5 .5,F#5 .5,A5 .5', 'D7|D6 1,- 1,D5 1,- 1'],
    a: ['G|D5 .5,G5 .5,B5 1,A5 .5,G5 .5,E5 1', 'Em|G5 1,E5 .5,D5 .5,B4 2', 'Am|C5 .5,E5 .5,A5 1,G5 .5,E5 .5,C5 1', 'D7|D5 .5,F#5 .5,E5 .5,F#5 .5,D5 2',
      'G|D5 .5,G5 .5,B5 1,D6 .5,B5 .5,G5 1', 'E7|G#5 1,B5 .5,G#5 .5,E5 2', 'Am|A5 1,E5 .5,A5 .5,C6 1,B5 .5,A5 .5', 'D7|F#5 1,A5 .5,F#5 .5,D5 2'],
    a2: ['G|D5 .5,G5 .5,B5 1,A5 .5,G5 .5,E5 1', 'Em|G5 1,E5 .5,D5 .5,B4 2', 'Am|C5 .5,E5 .5,A5 1,G5 .5,E5 .5,C5 1', 'D7|D5 .5,F#5 .5,E5 .5,F#5 .5,D5 2',
      'G|D5 .5,G5 .5,B5 1,D6 .5,B5 .5,G5 1', 'E7|G#5 1,B5 .5,G#5 .5,E5 2', 'D7|A5 .5,C6 .5,B5 .5,A5 .5,F#5 1,A5 1', 'G|G5 1,- .5,D5 .5,G5 1,- 1'],
    b: ['C|E5 1.5,G5 .5,C6 2', 'Cm|D#5 1.5,G5 .5,C6 2', 'G|B5 1,D6 1,B5 .5,A5 .5,G5 1', 'E7|G#5 1.5,B5 .5,E5 2',
      'Am|C6 1,B5 .5,A5 .5,E5 1,A5 1', 'D7|F#5 1,A5 .5,F#5 .5,D5 1,C6 1', 'G|B5 1.5,G5 .5,D5 1,G5 1', 'D7|A5 .5,B5 .5,C6 .5,C#6 .5,D6 1,- 1'],
    c: ['Em|E5 .5,F#5 .5,G5 .5,A5 .5,B5 1,- 1', 'B7|A5 .5,F#5 .5,D#5 .5,F#5 .5,B4 1,- 1', 'Em|E5 .5,F#5 .5,G5 .5,A5 .5,B5 .5,C6 .5,B5 1', 'G|D6 1,B5 1,G5 2',
      'C|C6 .5,B5 .5,A5 .5,G5 .5,E5 1,- 1', 'G|B5 .5,A5 .5,G5 .5,F#5 .5,D5 1,- 1', 'A7|C#5 .5,E5 .5,G5 .5,A5 .5,C#6 1,A5 1', 'E7|B5 .5,G#5 .5,E5 .5,G#5 .5,B5 1,- 1'],
    tag: ['G|G5 1,B4 .5,D5 .5,G5 1,- 1', 'Em|G5 1,B4 .5,E5 .5,G5 1,- 1', 'Am|A5 .5,G5 .5,E5 .5,C5 .5,A4 1,- 1', 'D7|D5 .5,E5 .5,F#5 .5,A5 .5,D6 1,- 1'],
  };
  // part, steps up, harmony voice, hooves, whip cracks at [bar, beat]
  const FORM = [['intro', 0, 0, 1, [[3, 1]]], ['a', 0, 0, 1], ['a2', 0, 1, 0, [[7, 3]]], ['b', 0, 1, 0, [[7, 3]]], ['a2', 0, 1, 1, [[7, 3]]], ['c', 0, 0, 2, [[0, 3], [1, 3], [4, 3], [5, 3], [7, 3]]], ['a', 2, 1, 1], ['a2', 2, 1, 1, [[7, 3]]], ['tag', 0, 0, 1, [[3, 3]]]];
  const CHORD = { G: ['G', 'B', 'D'], Em: ['E', 'G', 'B'], Am: ['A', 'C', 'E'], D7: ['D', 'F#', 'C'], E7: ['E', 'G#', 'D'], C: ['C', 'E', 'G'], Cm: ['C', 'D#', 'G'], B7: ['B', 'D#', 'A'], A7: ['A', 'C#', 'G'] }, FIFTH = { G: 'D', Em: 'B', Am: 'E', D7: 'A', E7: 'B', C: 'G', Cm: 'G', B7: 'F#', A7: 'E' };
  const BPM = 186, spb = 60 / BPM, tune = []; let LEN = 0, FINALE = 0;
  const swing = b => b % 1 === .5 ? b + .1 : b, st = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return N[m[1]] + 12 * +m[2]; }, sf = v => 440 * 2 ** ((v - 57) / 12);
  for (const [name, up, harm, hoof, whips = []] of FORM) {
    if (up && !FINALE) FINALE = LEN;
    PART[name].forEach((bar, bi) => {
      const at = LEN + bi * 4, [c, notes] = bar.split('|'), tones = CHORD[c].map(n => N[n]), add = (b, ...e) => tune.push([at + swing(b), ...e]); let b = 0;
      for (const p of notes.split(',')) {
        const [n, l] = p.split(' ');
        if (n !== '-') {
          const v = st(n), d = swing(b + +l) - swing(b); add(b, 'lead', sf(v + up), d);
          if (harm) { let h = v - 3; while (!tones.includes((h % 12 + 12) % 12)) h--; add(b, 'harm', sf(h + up), d); }
        }
        b += +l;
      }
      const low = n => { const v = N[n] + up; return sf((v > 8 ? v - 12 : v) + 36); };
      add(0, 'bass', low(CHORD[c][0]), .8); add(2, 'bass', low(FIFTH[c]), .8);
      for (const k of [1, 3]) { tones.forEach(v => add(k, 'stab', sf((v < 4 ? v + 12 : v) + 48 + up), .3)); add(k, 'brush', 0, 1); }
      for (let k = 0; k < 4; k += .5) add(k, 'bell', k % 1 ? 0 : k % 2 ? 1 : 2, 0);
      if (hoof) for (let k = 0; k < 4; k += .5) if (hoof === 2 || k % 2 !== 1.5) add(k, 'hoof', k % 1 ? 620 : 830, hoof);
    });
    for (const [bi, b] of whips) tune.push([LEN + bi * 4 + b, 'whip', 0, 0]);
    LEN += PART[name].length * 4;
  }
  tune.sort((x, y) => x[0] - y[0]);
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : VOL;
    const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0; music.connect(out);
    const e = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(); e.delayTime.value = spb * .75; fb.gain.value = .3; lp.frequency.value = 2600; // a soft echo, like the old consoles had
    music.connect(lp); lp.connect(e); e.connect(fb); fb.connect(e); fb.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (song) play(song, true);
  }
  function tone(f, t, d, type = 'square', v = .12, to = 0, dest = out) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + d * .55); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .02);
  }
  function noise(t, d, v = .1, f = 6000, q = 1, to = 0, dest = out) {
    if (!ac) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true;
    b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(b); b.connect(g); g.connect(dest); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  }
  function note([, k, f, d], t) {
    const L = d * spb;
    if (k === 'lead') { tone(f, t, L * .88, 'square', .075, 0, music); tone(f * 2, t, Math.min(L, .16), 'sine', .05, 0, music); }
    else if (k === 'harm') tone(f, t, L * .8, 'square', .03, 0, music);
    else if (k === 'bass') tone(f, t, L, 'triangle', .24, 0, music);
    else if (k === 'stab') tone(f, t, L, 'square', .02, 0, music);
    else if (k === 'brush') noise(t, .07, .05, 2600, .8, 0, music);
    else if (k === 'bell') { const v = [.5, .8, 1][f]; noise(t, .09, .075 * v, 8200, 5, 0, music); noise(t + .022, .06, .04 * v, 10800, 6, 0, music); }
    else if (k === 'hoof') { tone(f, t, .05, 'sine', d === 2 ? .17 : .09, f * .7, music); noise(t, .02, d === 2 ? .12 : .06, f * 2, 3, 0, music); }
    else if (k === 'whip') { noise(t - .05, .06, .12, 1800, 1, 5200, music); noise(t, .035, .9, 4200, .5, 0, music); noise(t + .012, .16, .35, 2600, .7, 900, music); }
  }
  function tick() {
    if (!ac || !song || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (next + tune[idx][0] * spb < now - .3) next = now + .05 - tune[idx][0] * spb; // fell behind (sleeping tab): carry on from the same note
    for (;;) {
      const t = next + tune[idx][0] * spb;
      if (t > now + .35) break;
      note(tune[idx], Math.max(t, now));
      if (++idx >= tune.length) { idx = 0; next += LEN * spb; }
    }
  }
  // play(null) pauses, play('music') carries on, 'title' starts over, 'finale' jumps to the last chorus
  function play(name, force) {
    if (song && name && name !== 'title' && name !== 'finale' && !force) return;
    song = name; clearInterval(timer);
    if (name === 'title') idx = 0; if (name === 'finale') idx = tune.findIndex(e => e[0] >= FINALE);
    if (!ac) return;
    const now = ac.currentTime, v = music.gain; v.cancelScheduledValues(now); v.setTargetAtTime(name ? MUS : 0, now, .015);
    if (name) { next = now + .1 - tune[idx][0] * spb; timer = setInterval(tick, 90); tick(); }
  }
  const seq = (ns, step, d, type, v) => ns.forEach((n, i) => n && tone(hz(n), ac.currentTime + i * step, d, type, v));
  const FX = {
    jump: t => tone(260, t, .16, 'square', .08, 620), land: t => noise(t, .06, .06, 900),
    cookie: t => { tone(988, t, .07, 'square', .08); tone(1319, t + .07, .22, 'square', .08); },
    bump: t => tone(150, t, .1, 'square', .1, 80), blip: t => tone(720, t, .025, 'square', .025),
    pick: t => { tone(660, t, .06, 'square', .07); tone(880, t + .06, .1, 'square', .07); }, move: t => tone(520, t, .04, 'square', .06),
    locked: t => { tone(180, t, .09, 'square', .1); tone(140, t + .1, .16, 'square', .1); },
    creak: t => { for (let i = 0; i < 5; i++) tone(95 + i * 14, t + i * .16, .15, 'sawtooth', .05, 130 + i * 18); },
    rise: t => { for (let i = 0; i < 26; i++) { const b = 262 * 2 ** (Math.floor(i / 4) * 2 / 12); tone(b * [1, 1.26, 1.5, 1.78][i % 4], t + i * .085 - i * i * .0008, .11, 'triangle', .1 + i * .003); } },
    fanfare: () => { seq(['G4', 'C5', 'E5', 'G5', 0, 'E5', 'G5', 'C6'], .11, .16, 'square', .1); seq(['C4', 0, 0, 'E4', 0, 0, 0, 'G4'], .11, .3, 'triangle', .2); ['C5', 'E5', 'G5', 'C6'].forEach(n => tone(hz(n), ac.currentTime + .99, 1.1, 'square', .05)); },
    equip: () => seq(['C5', 'G5', 'C6'], .07, .12, 'square', .08),
    unlock: t => { noise(t, .08, .2, 3000); tone(1200, t, .06, 'square', .08); tone(1600, t + .09, .14, 'square', .08); },
    gate: t => { noise(t, .9, .12, 260, 1, 120); tone(70, t, .9, 'sawtooth', .05, 45); },
    drum: t => { for (let i = 0; i < 34; i++) noise(t + i * .05, .05, .03 + i * .0035, 1500 + (i % 2) * 400, .8); },
    buzz: t => { tone(120, t, .22, 'sawtooth', .12); tone(120, t + .27, .5, 'sawtooth', .12, 90); },
    scratch: t => { noise(t, .16, .4, 900, 3, 4200); noise(t + .16, .22, .4, 4200, 3, 500); },
    stamp: t => { noise(t, .22, .4, 220, .7); tone(110, t, .25, 'square', .14, 45); },
    snow: t => noise(t, .8, .25, 1600, .6, 250), pop: t => tone(420, t, .09, 'sine', .14, 1100),
    boom: t => { noise(t, .5, .13, 700, .6, 160); tone(1500, t, .1, 'sine', .03, 500); }, sad: () => seq(['E4', 'D#4', 'D4'], .2, .22, 'triangle', .18),
  };
  return {
    init, play, fx: n => { if (ac && ac.state === 'running' && !muted) FX[n](ac.currentTime + .005); },
    get muted() { return muted; },
    toggle() { muted = !muted; init(); if (out) out.gain.setTargetAtTime(muted ? 0 : VOL, ac.currentTime, .02); try { localStorage.setItem('santa-muted', muted ? '1' : '0'); } catch (e) {} return muted; },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  };
})();

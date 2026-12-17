/* Music: music/sleigh-ride.mp3 if it is there, otherwise traditional carols (public domain) made in the
   browser. All sound effects are made in the browser. */
window.SND = (() => {
  const VOL = .8;
  let ac = null, out, music, muted = false, song = null, timer = 0, next = 0, idx = 0, noiseBuf;
  try { muted = localStorage.getItem('santa-muted') === '1'; } catch (e) {}
  const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const hz = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + 12 * (+m[2] + 1) - 69) / 12); };
  const SONGS = {
    jingle: { bpm: 176, bar: 4, chords: 'C C C C F C D G C C C C F C G C',
      lead: 'E5 1,E5 1,E5 2,E5 1,E5 1,E5 2,E5 1,G5 1,C5 1.5,D5 .5,E5 4,F5 1,F5 1,F5 1.5,F5 .5,F5 1,E5 1,E5 1,E5 .5,E5 .5,E5 1,D5 1,D5 1,E5 1,D5 2,G5 2,E5 1,E5 1,E5 2,E5 1,E5 1,E5 2,E5 1,G5 1,C5 1.5,D5 .5,E5 4,F5 1,F5 1,F5 1.5,F5 .5,F5 1,E5 1,E5 1,E5 .5,E5 .5,G5 1,G5 1,F5 1,D5 1,C5 4' },
    halls: { bpm: 148, bar: 4, chords: 'C C G C C C G C G C G G C C F C',
      lead: 'G5 1.5,F5 .5,E5 1,D5 1,C5 1,D5 1,E5 1,C5 1,D5 .5,E5 .5,F5 .5,D5 .5,E5 1.5,D5 .5,C5 1,B4 1,C5 2,G5 1.5,F5 .5,E5 1,D5 1,C5 1,D5 1,E5 1,C5 1,D5 .5,E5 .5,F5 .5,D5 .5,E5 1.5,D5 .5,C5 1,B4 1,C5 2,D5 1.5,E5 .5,F5 1,D5 1,E5 1.5,F5 .5,G5 1,D5 1,E5 .5,F#5 .5,G5 1,A5 .5,B5 .5,C6 1,B5 1,A5 1,G5 2,G5 1.5,F5 .5,E5 1,D5 1,C5 1,D5 1,E5 1,C5 1,A5 .5,A5 .5,A5 .5,A5 .5,G5 1.5,F5 .5,E5 1,D5 1,C5 2' },
    wish: { bpm: 172, bar: 3, pickup: 1, chords: 'C F D G E A F C C G D G C C F C',
      lead: 'G4 1,C5 1,C5 .5,D5 .5,C5 .5,B4 .5,A4 1,A4 1,A4 1,D5 1,D5 .5,E5 .5,D5 .5,C5 .5,B4 1,G4 1,G4 1,E5 1,E5 .5,F5 .5,E5 .5,D5 .5,C5 1,A4 1,G4 .5,G4 .5,A4 1,D5 1,B4 1,C5 2,G4 1,C5 1,C5 1,C5 1,B4 2,B4 1,C5 1,B4 1,A4 1,G4 2,D5 1,E5 1,D5 1,C5 1,G5 1,G4 1,G4 .5,G4 .5,A4 1,D5 1,B4 1,C5 2' },
  };
  const TRIAD = { C: ['C', 'E', 'G'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], D: ['D', 'F#', 'A'], E: ['E', 'G#', 'B'], A: ['A', 'C', 'E'] };
  for (const s of Object.values(SONGS)) {
    const ev = []; let b = 0;
    for (const p of s.lead.split(',')) { const [n, d] = p.split(' '); ev.push([b, 'lead', hz(n), +d]); b += +d; }
    s.len = b;
    s.chords.split(' ').forEach((c, i) => {
      const at = (s.pickup || 0) + i * s.bar, t = TRIAD[c];
      if (at >= b) return;
      ev.push([at, 'bass', hz(t[0] + '3'), 1]);
      if (s.bar === 4) ev.push([at + 2, 'bass', hz(t[2] + '3') / (t[2] === 'C' || t[2] === 'D' ? 1 : 2), 1]);
      for (let k = 1; k < s.bar; k += s.bar === 4 ? 2 : 1) for (const n of t) ev.push([at + k, 'chord', hz(n + '4'), .5]);
      for (let k = 0; k < s.bar; k += .5) ev.push([at + k, 'bell', 0, k % 1 ? .35 : 1]);
    });
    s.ev = ev.filter(e => e[0] < b).sort((x, y) => x[0] - y[0]);
  }
  // one long track for the whole game: it pauses for the cutscenes and carries on where it was
  let track = new Audio('music/sleigh-ride.mp3'); track.loop = true; track.preload = 'auto'; track.muted = muted;
  track.addEventListener('error', () => { track = null; if (song) play(song, true); });
  const roll = () => { if (track) { const p = song && !document.hidden ? track.play() : track.pause(); if (p) p.catch(() => {}); } };
  function init() {
    if (track && song && track.paused) roll();
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : VOL;
    const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
    music = ac.createGain(); music.gain.value = .35; music.connect(out);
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
  function tick() {
    if (!ac || !song || ac.state !== 'running') return;
    const s = SONGS[song], spb = 60 / s.bpm;
    if (next < ac.currentTime - .5) { next = ac.currentTime + .05; idx = 0; }
    for (;;) {
      const e = s.ev[idx], t = next + e[0] * spb;
      if (t > ac.currentTime + .35) break;
      if (e[1] === 'lead') { tone(e[2], t, e[3] * spb * .9, 'square', .085, 0, music); tone(e[2] * 2, t, .18, 'sine', .05, 0, music); }
      else if (e[1] === 'bass') tone(e[2], t, spb * .85, 'triangle', .22, 0, music);
      else if (e[1] === 'chord') tone(e[2], t, spb * .3, 'square', .022, 0, music);
      else noise(t, .05, .035 * e[3], 9000, 2, 0, music);
      if (++idx >= s.ev.length) { idx = 0; next += s.len * spb; }
    }
  }
  function play(name, force) {
    if (song === name && !force) return;
    song = name; idx = 0; clearInterval(timer);
    if (track) return roll();
    if (!ac) return;
    music.gain.cancelScheduledValues(ac.currentTime); music.gain.setValueAtTime(name ? .35 : 0, ac.currentTime + (name ? .02 : 0));
    if (name) { next = ac.currentTime + .08; timer = setInterval(tick, 90); tick(); }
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
    get track() { return track; },
    toggle() { muted = !muted; init(); if (track) track.muted = muted; if (out) out.gain.setTargetAtTime(muted ? 0 : VOL, ac.currentTime, .02); try { localStorage.setItem('santa-muted', muted ? '1' : '0'); } catch (e) {} return muted; },
    pause(p) { if (track) p ? track.pause() : ac && roll(); if (ac) p ? ac.suspend() : ac.resume(); },
  };
})();

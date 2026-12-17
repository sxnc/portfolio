/* Victor's Secret Santa Quest. Plain canvas, no libraries.
   Words live in story.js, characters in art/make_sprites.py, sound in sound.js. */
(() => {
'use strict';
const ST = window.STORY, AT = window.ATLAS, SND = window.SND;
const cv = document.getElementById('game'), g = cv.getContext('2d', { willReadFrequently: true }), stageEl = document.getElementById('stage'), sayEl = document.getElementById('say');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sheet = new Image(); sheet.src = 'sprites.png?v=20261217g';
const R = Math.round, F = Math.floor, PI = Math.PI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - F(s); };

/* ---------- screen ---------- */
let W = 320, H = 180, S = 4, GY = 144, dpr = 1, T = 0;
function resize() {
  const b = stageEl.getBoundingClientRect(); dpr = window.devicePixelRatio || 1;
  const dw = Math.max(1, b.width * dpr), dh = Math.max(1, b.height * dpr);
  S = dh > dw * .95 ? Math.max(1, F(dw / 194)) : Math.max(1, F(Math.min(dh / 180, dw / 300)));
  W = Math.ceil(dw / S); H = Math.ceil(dh / S);
  cv.width = W; cv.height = H; cv.style.width = W * S / dpr + 'px'; cv.style.height = H * S / dpr + 'px';
  GY = H - 34 - R(Math.max(0, H - 200) * .28); g.imageSmoothingEnabled = false; rayMap = null; skies = {};
}
// willReadFrequently keeps drawings in normal memory, so a graphics reset (sleep, background tab) cannot blank them
const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); fn((X, Y, w2, h2, col) => { x.fillStyle = col; x.fillRect(R(X), R(Y), R(w2), R(h2)); }, x); return c; };
const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); };
function spr(n, x, y, o = {}) { // x = centre, y = bottom
  const a = AT[n], s = o.s || 1, sy = o.sy || s, w = a[2] * s, h = a[3] * sy;
  g.save(); g.translate(R(x), R(y)); if (o.flip) g.scale(-1, 1); if (o.a != null) g.globalAlpha = o.a;
  g.drawImage(sheet, a[0], a[1], a[2], a[3], R(-w / 2), R(-h), R(w), R(h)); g.restore();
}

const rims = {};
function rim(n, x, y, o = {}) { // a thin light edge, so a character stands out from any background
  const a = AT[n], c = rims[n] = rims[n] || mk(a[2] + 2, a[3] + 2, (r, q) => { for (const [i, j] of [[0, 1], [2, 1], [1, 0], [1, 2]]) q.drawImage(sheet, a[0], a[1], a[2], a[3], i, j, a[2], a[3]); q.globalCompositeOperation = 'source-in'; r(0, 0, a[2] + 2, a[3] + 2, '#f4f8ff'); });
  g.save(); g.translate(R(x), R(y)); if (o.flip) g.scale(-1, 1); g.drawImage(c, R(-a[2] / 2) - 1, -a[3] - 1); g.restore(); spr(n, x, y, o);
}

/* ---------- pixel font ---------- */
const FD = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 0000000000 0000000000 0000000000 0000000000 4040404040 0000000000 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44'.split(' ');
const GL = {}; FD.forEach((h, i) => { const c = []; for (let k = 0; k < 10; k += 2) c.push(parseInt(h.substr(k, 2), 16)); GL[String.fromCharCode(32 + i)] = c; });
Object.assign(GL, { 'ä': [0x21, 0x54, 0x54, 0x79, 0x40], 'ö': [0x38, 0x45, 0x44, 0x45, 0x38], 'ü': [0x3D, 0x40, 0x40, 0x21, 0x7C], 'é': [0x38, 0x54, 0x56, 0x55, 0x18], 'è': [0x38, 0x55, 0x56, 0x54, 0x18], '♥': [0x0E, 0x1F, 0x3E, 0x1F, 0x0E], '’': GL["'"] });
for (const k in GL) { const c = GL[k]; if (k === ' ') { GL[k] = [0, 0, 0]; continue; } while (c.length > 1 && !c[0]) c.shift(); while (c.length > 1 && !c[c.length - 1]) c.pop(); }
const gl = c => GL[c] || GL['?'];
const tw = (s, k = 1) => { let w = 0; for (const c of s) w += gl(c).length + 1; return Math.max(0, w - 1) * k; };
const tcache = new Map();
function strip(s, col) {
  const key = col + s; let c = tcache.get(key);
  if (!c) { if (tcache.size > 600) tcache.clear(); c = mk(Math.max(1, tw(s)), 8, r => { let x = 0; for (const ch of s) { const G = gl(ch); G.forEach((v, i) => { for (let b = 0; b < 8; b++) if (v >> b & 1) r(x + i, b, 1, 1, ch === '♥' ? '#ff5a78' : col); }); x += G.length + 1; } }); tcache.set(key, c); }
  return c;
}
function text(s, x, y, col = '#fff', o = {}) {
  const k = o.k || 1, c = strip(s, col); x = R(o.c ? x - c.width * k / 2 : o.r ? x - c.width * k : x); y = R(y);
  if (o.sh !== 0) g.drawImage(strip(s, o.sh || '#180c1c').width ? shadow(s, o.sh || '#180c1c') : c, x + k, y + k, c.width * k, 8 * k);
  g.drawImage(c, x, y, c.width * k, 8 * k);
}
function shadow(s, col) { return strip(s.replace(/♥/g, 'o'), col).width === strip(s, col).width ? strip(s.replace(/♥/g, 'o'), col) : strip(s, col); }
const bcache = new Map();
function big(s, x, y, k, o = {}) { // gradient letters with a dark edge
  const top = o.top || [255, 250, 214], bot = o.bot || [255, 178, 54], key = s + k + top + bot;
  let c = bcache.get(key);
  if (!c) {
    const w = tw(s, k) + 6, h = 7 * k + 8, P = new Uint8Array(w * h); let X = 2;
    for (const ch of s) { const G = gl(ch); G.forEach((v, i) => { for (let b = 0; b < 7; b++) if (v >> b & 1) for (let a = 0; a < k * k; a++) P[(2 + b * k + F(a / k)) * w + X + i * k + a % k] = 1; }); X += (G.length + 1) * k; }
    c = mk(w, h, r => {
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        if (P[yy * w + xx]) { const t = (yy - 2) / (7 * k); r(xx, yy, 1, 1, yy > 2 && !P[(yy - 1) * w + xx] ? '#fff' : `rgb(${top.map((v, i) => R(lerp(v, bot[i], t)))})`); continue; }
        let e = 0; for (let j = -3; j <= 2 && !e; j++) for (let i = -2; i <= 2; i++) if (P[(yy + j) * w + xx + i] && xx + i >= 0 && xx + i < w && yy + j >= 0) { e = 1; break; }
        if (e) r(xx, yy, 1, 1, '#2a0c1c');
      }
    });
    if (bcache.size > 80) bcache.clear(); bcache.set(key, c);
  }
  const z = o.z == null ? 1 : o.z; if (z <= 0) return;
  g.save(); g.translate(R(x), R(y + c.height / 2)); if (o.rot) g.rotate(o.rot); g.scale(z, z); g.drawImage(c, R(-c.width / 2), R(-c.height / 2)); g.restore();
}
function wrap(s, w) { const out = []; let l = ''; for (const p of s.split(' ')) { const n = l ? l + ' ' + p : p; if (tw(n) > w && l) { out.push(l); l = p; } else l = n; } if (l) out.push(l); return out; }

/* ---------- input ---------- */
const held = {}, hit = {}; let taps = [];
const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', Enter: 'act', NumpadEnter: 'act', KeyE: 'act', KeyX: 'act', ArrowDown: 'down' };
const press = k => { if (!held[k]) hit[k] = true; held[k] = true; SND.init(); };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyM') return void mute(); const k = KEY[e.code]; if (!k || (e.target.id === 'mute' && k !== 'left' && k !== 'right')) return; e.preventDefault(); if (e.repeat) return; press(k); });
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) held[k] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
cv.addEventListener('pointerdown', e => { const b = cv.getBoundingClientRect(); taps.push([(e.clientX - b.left) * dpr / S, (e.clientY - b.top) * dpr / S]); SND.init(); cv.focus({ preventScroll: true }); });
const touchOn = () => { if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); resize(); } };
const isTouch = () => document.body.classList.contains('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchOn(); }, true);
const pad = document.getElementById('pad'), ptr = new Map();
function padKey(e) { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? (el.closest('[data-k]') || { dataset: {} }).dataset.k : null; }
function padSet(id, k) {
  const was = ptr.get(id); if (was === k) return;
  if (was) { ptr.delete(id); if (![...ptr.values()].includes(was)) held[was] = false; }
  if (k) { ptr.set(id, k); press(k); }
  pad.querySelectorAll('[data-k]').forEach(n => n.classList.toggle('on', [...ptr.values()].includes(n.dataset.k)));
}
pad.addEventListener('pointerdown', e => { e.preventDefault(); padSet(e.pointerId, padKey(e)); if (e.target.releasePointerCapture && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId); });
addEventListener('pointermove', e => { if (ptr.has(e.pointerId)) { const k = padKey(e); if (k === 'left' || k === 'right') padSet(e.pointerId, k); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => padSet(e.pointerId, null));
addEventListener('contextmenu', e => { if (isTouch()) e.preventDefault(); });
const muteBtn = document.getElementById('mute');
const mute = () => muteBtn.setAttribute('aria-pressed', SND.toggle());
muteBtn.setAttribute('aria-pressed', SND.muted); muteBtn.addEventListener('click', () => { mute(); cv.focus({ preventScroll: true }); });
document.addEventListener('visibilitychange', () => SND.pause(document.hidden));
const actKey = () => isTouch() ? 'A' : 'ENTER';

/* ---------- world art ---------- */
const BULB = ['#ff4a52', '#ffd24a', '#5ee07a', '#6ab4ff'], BULBD = ['#8a2432', '#8e7026', '#2c7a44', '#34609a'];
const tree = (w, dark) => mk(w, w * 1.5 | 0, r => {
  const h = w * 1.5 | 0, c = dark ? ['#0c2a3c', '#123a4a', '#b8cdea'] : ['#12503a', '#1e7450', '#f4faff'], m = w / 2;
  r(m - w * .07, h - w * .16, w * .14, w * .16, dark ? '#2a1c28' : '#6a4028');
  for (let k = 2; k >= 0; k--) { const y0 = k * h * .24, hh = h * .4, ww = w * (.52 + k * .24); for (let y = 0; y < hh; y++) { const q = ww * (y + 2) / hh; r(m - q / 2, y0 + y, q, 1, c[0]); r(m - q / 2, y0 + y, q * .42, 1, c[1]); if (y < hh * .3 || (y > hh - 3 && F((q + y) / 3) % 2)) r(m - q / 2, y0 + y, q * (y < hh * .3 ? .8 : .4), 1, c[2]); } }
});
const ART = {
  ground: mk(32, 16, r => { r(0, 0, 32, 16, '#a85c2c'); r(0, 15, 32, 1, '#7c3e1e'); r(0, 7, 32, 1, '#7c3e1e'); r(15, 0, 1, 7, '#7c3e1e'); r(31, 8, 1, 7, '#7c3e1e'); r(0, 0, 15, 1, '#cc8244'); r(16, 0, 16, 1, '#cc8244'); r(0, 8, 31, 1, '#cc8244'); for (const [x, y] of [[4, 4], [10, 3], [21, 5], [27, 3], [6, 12], [14, 11], [23, 12]]) r(x, y, 1, 1, '#f0c890'); }),
  icing: mk(64, 14, r => { r(0, 0, 64, 5, '#fff'); for (let x = 0; x < 64; x++) { const d = 5 + R(3 * Math.sin(x / 64 * PI * 8) + 2 * Math.sin(x / 64 * PI * 18)); r(x, 4, 1, Math.max(1, d), '#fff'); r(x, 4 + Math.max(1, d) - 1, 1, 1, '#6a3018'); } r(0, 0, 64, 1, '#2c4474'); r(0, 1, 64, 1, '#fff'); }),
  gift: mk(20, 20, r => { r(0, 0, 20, 20, '#3a0c1c'); r(1, 1, 18, 18, '#d8303c'); r(1, 1, 18, 2, '#ff7a72'); r(1, 1, 2, 18, '#ff7a72'); r(17, 2, 2, 17, '#8e1628'); r(2, 17, 17, 2, '#8e1628'); r(8, 1, 4, 18, '#ffd65a'); r(1, 8, 18, 4, '#ffd65a'); r(8, 1, 1, 18, '#fff2b0'); r(1, 8, 18, 1, '#fff2b0'); r(5, 5, 4, 3, '#ffe68a'); r(11, 5, 4, 3, '#ffe68a'); r(8, 7, 4, 4, '#c88a20'); }),
  giftUsed: mk(20, 20, r => { r(0, 0, 20, 20, '#3a2420'); r(1, 1, 18, 18, '#a8805c'); r(1, 1, 18, 2, '#c8a27c'); r(8, 1, 4, 18, '#94704e'); r(1, 8, 18, 4, '#94704e'); }),
  ginger: mk(20, 20, r => { r(0, 0, 20, 20, '#4a1e10'); r(1, 1, 18, 18, '#e0913c'); r(1, 5, 2, 14, '#f8c070'); r(17, 5, 2, 14, '#a85a24'); r(2, 17, 17, 2, '#a85a24'); r(1, 1, 18, 4, '#fff'); for (const [x, h] of [[2, 2], [6, 4], [11, 2], [15, 3]]) r(x, 5, 3, h, '#fff'); r(5, 12, 3, 3, '#d83040'); r(12, 12, 3, 3, '#3fae6a'); }),
  chim: mk(36, 60, r => { r(3, 0, 30, 60, '#3a1418'); r(4, 0, 28, 60, '#b8443a'); r(4, 0, 4, 60, '#e07058'); r(27, 0, 5, 60, '#7e2430'); for (let y = 0; y < 60; y += 6) { r(4, y, 28, 1, '#6c2028'); for (let x = (y / 6 % 2) * 5; x < 28; x += 10) r(4 + x, y, 1, 6, '#6c2028'); } r(0, 0, 36, 10, '#3a1418'); r(1, 1, 34, 8, '#d05a48'); r(1, 1, 5, 8, '#f08c70'); r(29, 1, 6, 8, '#8e2a34'); r(0, 0, 36, 4, '#fff'); for (const [x, h] of [[0, 8], [5, 6], [12, 9], [18, 6], [26, 8], [32, 7]]) { r(x, 3, 4, h - 3, '#fff'); r(x, h - 1, 4, 1, '#b8d0f0'); } }),
  cane: mk(18, 46, (r, x) => { const st = y => F(y / 4) % 2 ? '#fff' : '#e03040'; for (let y = 8; y < 46; y++) { r(11, y, 5, 1, st(y)); r(15, y, 1, 1, F(y / 4) % 2 ? '#c4cce0' : '#981828'); } for (let a = 0; a <= 60; a++) { const t = PI * a / 60; for (let q = 4; q < 9; q++) r(8.5 + Math.cos(t) * q - .5, 9 - Math.sin(t) * q, 1.4, 1.4, F(a / 10) % 2 ? '#fff' : '#e03040'); } r(0, 9, 5, 4, '#fff'); }),
  snowman: mk(34, 46, r => { const ball = (cx, cy, q) => { for (let y = -q; y <= q; y++) { const w = R(Math.sqrt(q * q - y * y)); r(cx - w, cy + y, w * 2, 1, '#fff'); r(cx + w * .45, cy + y, w * .55, 1, '#c8dcf6'); } }; ball(17, 33, 12); ball(17, 16, 8); r(8, 22, 18, 4, '#3fae6a'); r(20, 24, 4, 9, '#2c8850'); r(13, 13, 2, 3, '#201824'); r(20, 13, 2, 3, '#201824'); r(17, 17, 6, 2, '#ff8a30'); r(16, 30, 2, 2, '#201824'); r(16, 35, 2, 2, '#201824'); r(9, 7, 16, 3, '#201824'); r(12, 0, 10, 8, '#201824'); r(12, 5, 10, 2, '#d83040'); }),
  cloud: mk(60, 24, r => { for (const [x, y, q] of [[14, 15, 9], [27, 11, 11], [42, 14, 9], [50, 18, 6], [8, 18, 6]]) for (let j = -q; j <= q; j++) { const w = R(Math.sqrt(q * q - j * j)), yy = y + j; if (yy < 24) { r(x - w, yy, w * 2, 1, yy > 18 ? '#cfe2f8' : '#fff'); } } }),
  cookie: mk(12, 12, r => { const rows = [4, 8, 10, 10, 12, 12, 12, 12, 10, 10, 8, 4]; rows.forEach((w, y) => r(6 - w / 2, y, w, 1, '#5a3014')); rows.forEach((w, y) => y && y < 11 && r(7 - w / 2, y, w - 2, 1, y > 7 ? '#b87434' : '#dc9c50')); for (const [x, y] of [[3, 4], [7, 3], [5, 7], [8, 7]]) r(x, y, 2, 2, '#4c2410'); }),
  lamp: mk(16, 64, r => { r(7, 14, 3, 50, '#20243a'); r(5, 60, 7, 4, '#20243a'); r(3, 2, 10, 13, '#20243a'); r(5, 4, 6, 9, '#ffe9a0'); r(6, 5, 3, 5, '#fff'); r(2, 0, 12, 3, '#f0f6ff'); r(5, 18, 6, 3, '#d83040'); r(4, 20, 3, 4, '#d83040'); r(10, 20, 3, 4, '#d83040'); }),
  tree1: tree(44), tree2: tree(30), treeD: tree(40, true),
  house: [0, 1, 2].map(i => mk(64, 74, r => { const b = ['#4a2c4c', '#2c4062', '#54323a'][i], h = [38, 46, 34][i], y = 74 - h; r(6, y, 52, h, b); for (let k = 0; k < 26; k++) r(32 - k - 6, y - 24 + k, (k + 6) * 2, 1, k < 5 ? '#eaf2ff' : '#dfeaff'); for (let x = 0; x < 64; x += 7) r(x, y + 1, 4, 3 + (x % 3), '#dfeaff'); r(44, y - 24, 8, 16, b); r(43, y - 26, 10, 4, '#eaf2ff'); const win = (x, yy) => { r(x, yy, 10, 11, '#1c1428'); r(x + 1, yy + 1, 8, 9, '#ffc860'); r(x + 1, yy + 1, 8, 3, '#ffe8a0'); r(x + 4, yy + 1, 1, 9, '#7a4a24'); r(x + 1, yy + 5, 8, 1, '#7a4a24'); r(x - 1, yy + 11, 12, 2, '#eaf2ff'); }; win(12, y + 9); win(42, y + 9); r(27, 54, 11, 20, '#8a2436'); r(29, 58, 7, 6, '#3c8a54'); r(31, 60, 3, 2, b); })),
};
/* Reading the picture: everything behind the path fades into the air (cool, pale, low contrast, more with distance).
   Everything you can touch is warm, saturated and has a dark edge. Victor also gets a thin light rim. */
const haze = (im, c, a) => mk(im.width, im.height, (r, x) => { x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; r(0, 0, im.width, im.height, c); });
const AIR = { day: '#d6e8fa', night: '#6f86c6' };
Object.assign(ART, { cloudB: haze(ART.cloud, '#e4f0fc', .45), tree1B: haze(ART.tree1, AIR.day, .58), tree2B: haze(ART.tree2, AIR.day, .58), caneB: haze(ART.cane, AIR.day, .6), snowmanB: haze(ART.snowman, AIR.day, .55), treeN: haze(ART.treeD, AIR.night, .5), houseN: ART.house.map(h => haze(h, AIR.night, .42)), lampN: haze(ART.lamp, AIR.night, .3) });
function layer(w, h, fn) { return mk(w, h, (r, x) => fn(r, x)); }
const ridge = (w, h, f, cols, cap) => layer(w, h, r => { for (let x = 0; x < w; x++) { const y = R(f(x / w * 2 * PI)); r(x, y, 1, h - y, cols[0]); const s = cap ? cap(x) : 4; r(x, y, 1, s, cols[1]); if (cols[2]) for (let q = y + s + 3; q < h; q += 7) if ((x * 5 + q * 3) % 11 === 0) r(x, q, 2, 1, cols[2]); } });
const tri = (t, n) => Math.abs(((t / (2 * PI) * n) % 1 + 1) % 1 - .5) * 2;
const BGS = {
  day: { sky: ['#86bcf0', '#a0cbf4', '#bbdaf8', '#d2e6fa', '#e2effb'],
    far: ridge(360, 120, t => 90 - 62 * Math.max(tri(t, 2), tri(t + 1, 3) * .75, tri(t + 2.2, 5) * .5), ['#b9d2ef', '#e6f1fc'], x => 12 + F(hash(x) * 5)),
    mid: ridge(300, 90, t => 46 + 17 * Math.sin(t) + 10 * Math.sin(t * 2 + 1), ['#b4dade', '#eaf5fb'], () => 7),
    near: ridge(260, 60, t => 32 + 12 * Math.sin(t * 2) + 5 * Math.sin(t * 3 + 2), ['#9ad0c4', '#f2fafc'], () => 6) },
  night: { sky: ['#141c4c', '#202c66', '#344486', '#5064a8', '#7288c4'],
    far: ridge(360, 120, t => 90 - 62 * Math.max(tri(t, 2), tri(t + 1, 3) * .75, tri(t + 2.2, 5) * .5), ['#4c62a8', '#8ea4d8'], x => 10 + F(hash(x) * 5)),
    mid: ridge(300, 90, t => 46 + 14 * Math.sin(t) + 8 * Math.sin(t * 2 + 1), ['#5a72b4', '#9cb2e2'], () => 5),
    near: ridge(260, 60, t => 34 + 8 * Math.sin(t * 2) + 4 * Math.sin(t * 3 + 2), ['#8ea6dc', '#bccdf0'], () => 5) },
};
let skies = {};
function sky(n) { return skies[n] = skies[n] || mk(64, H, r => { const c = BGS[n].sky, m = c.length - 1; for (let y = 0; y < H; y++) { const v = clamp(y / (GY - 10), 0, .999) * m, i = F(v), f = v - i; r(0, y, 64, 1, c[i]); if (i < m) for (let x = 0; x < 64; x++) if (((x * 2 + y * 3) % 4 * 2 + (x + y) % 2 + .5) / 8 < f) r(x, y, 1, 1, c[i + 1]); } }); }
const tile = (im, x, y, w = W) => { x = R(x) % im.width; if (x > 0) x -= im.width; for (; x < w; x += im.width) g.drawImage(im, x, R(y)); };
function backdrop(n, cx) {
  const B = BGS[n]; tile(sky(n), 0, 0);
  if (n === 'day') { for (let i = 0; i < 5; i++) { const x = ((i * 110 + 20 - cx * .12 + T * .03) % 560 + 560) % 560 - 70; g.drawImage(ART.cloudB, R(x), R(GY * .12 + (i * 37 % 5) * GY * .07)); } }
  else {
    for (let i = 0; i < 70; i++) { const tw2 = (T + i * 37) % 160 < 14; box(hash(i) * W, hash(i + 99) * GY * .7, 1, 1, tw2 ? '#fff' : i % 3 ? '#7c8cd0' : '#c8d4ff'); }
    for (let x = 0; x < W; x += 2) { const u = (x + cx * .1) / 60, y = GY * .28 + 12 * Math.sin(u + T * .006) + 6 * Math.sin(u * 2.3 - T * .004), h = 24 + 10 * Math.sin(u * 1.7 + T * .01); g.globalAlpha = .13; box(x, y, 2, h, '#5effc0'); box(x, y + h * .5, 2, h * .7, '#58a8ff'); g.globalAlpha = 1; }
    const mx = W * .8, my = GY * .2; for (let y = -12; y <= 12; y++) { const w = R(Math.sqrt(144 - y * y)); box(mx - w, my + y, w * 2, 1, '#fff6d8'); } box(mx - 5, my - 4, 4, 3, '#e8dcb4'); box(mx + 2, my + 3, 5, 3, '#e8dcb4'); box(mx + 3, my - 6, 2, 2, '#e8dcb4');
  }
  tile(B.far, -cx * .18, GY - 102); tile(B.mid, -cx * .34, GY - 62);
  const p = cx * .55;
  if (n === 'day') for (let i = F(p / 62) - 1; i < (p + W) / 62 + 1; i++) { const t = hash(i + 5) > .5 ? ART.tree1B : ART.tree2B; g.drawImage(t, R(i * 62 + hash(i) * 30 - p), R(GY - 12 - t.height + hash(i + 3) * 8)); }
  else for (let i = F(p / 76) - 1; i < (p + W) / 76 + 1; i++) { const q = ((i % 3) + 3) % 3; g.drawImage(ART.treeN, R(i * 76 + 54 - p), GY - 70); g.drawImage(ART.houseN[q], R(i * 76 - p), GY - 84); }
  tile(B.near, -cx * .72, GY - 34);
}
function ground(cx, night) {
  box(0, GY, W, H - GY, '#a85c2c'); for (let y = GY; y < H; y += 16) tile(ART.ground, -cx, y); tile(ART.icing, -cx, GY - 3);
  if (night) { g.globalAlpha = .42; box(0, GY + 11, W, H, '#141048'); g.globalAlpha = 1; }
}
function bulbs(x0, x1, y, sag, step = 11) { // string of lights
  const n = R((x1 - x0) / step); let px = x0, py = y;
  for (let i = 0; i <= n * 4; i++) { const t = i / (n * 4), x = lerp(x0, x1, t), yy = y + sag * 4 * t * (1 - t); box(x, yy, Math.max(1, x - px), 1, '#143c28'); px = x; py = yy; }
  for (let i = 0; i <= n; i++) { const t = i / n, x = R(lerp(x0, x1, t)), yy = R(y + sag * 4 * t * (1 - t)), on = (i + F(T / 32)) % 2; box(x - 1, yy + 1, 3, 4, (on ? BULB : BULBD)[i % 4]); if (on) box(x - 1, yy + 1, 1, 1, '#fff'); }
}
function bigTree(x, y, h, star = true) {
  const w = h * .62; box(x - 5, y - 12, 10, 12, '#6a4028'); box(x - 5, y - 12, 3, 12, '#8c5a38');
  for (let k = 3; k >= 0; k--) { const y0 = y - h + k * h * .2, hh = h * .33, ww = w * (.36 + k * .21); for (let q = 0; q < hh; q++) { const v = ww * (q + 2) / hh; box(x - v / 2, y0 + q, v, 1, '#104c38'); box(x - v / 2, y0 + q, v * .4, 1, '#1c7450'); if (q > hh - 3) for (let i = -v / 2; i < v / 2; i += 5) box(x + i, y0 + q, 3, 1, '#e8f4ff'); } }
  for (let i = 0; i < 34; i++) { const v = .12 + .82 * (i / 34), z = (hash(i * 3) - .5) * w * v * .78, on = (i + F(T / 28)) % 3; box(x + z, y - h + v * h * .92, 3, 3, (on ? BULB : BULBD)[i % 4]); if (on === 1) box(x + z, y - h + v * h * .92, 1, 1, '#fff'); }
  if (star) starAt(x, y - h, 8);
}
function starAt(x, y, q, c = '#ffe05a') { for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const a = Math.atan2(j, i) + PI / 2, d = Math.hypot(i, j), m = ((a / (2 * PI / 5)) % 1 + 1) % 1; if (d < q * (1 - 1.25 * Math.min(m, 1 - m))) box(x + i, y + j, 1, 1, d < q * .3 ? '#fff' : c); } }

/* ---------- particles ---------- */
let parts = [];
const P = (x, y, vx, vy, life, c, o = {}) => { if (parts.length < 420) parts.push(Object.assign({ x, y, vx, vy, life, max: life, c, gr: 0, s: 2, k: 'dot' }, o)); };
const heart = (x, y, s, c = '#ff4a6e') => { const m = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; m.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === '1') box(x + (i - 3.5) * s, y + (j - 3) * s, Math.ceil(s), Math.ceil(s), j === 1 && i === 1 ? '#ffd0da' : j > 3 ? '#c81e46' : c); }); };
function stepParts() { for (const p of parts) { p.x += p.vx + (p.k === 'heart' ? Math.sin(T * .08 + p.max) * .35 : 0); p.y += p.vy; p.vy += p.gr; p.life--; } parts = parts.filter(p => p.life > 0); }
function drawParts(scr) { for (const p of parts) { if (!!p.scr !== scr) continue; if (p.k === 'heart') heart(p.x, p.y, p.life < 8 ? 1 : p.s); else if (p.k === 'spark') { const q = p.life > p.max * .4 ? 1 : 0; box(p.x - q, p.y, 1 + 2 * q, 1, p.c); box(p.x, p.y - q, 1, 1 + 2 * q, p.c); } else if (p.k === 'conf') box(p.x, p.y, (T + p.max) % 20 < 10 ? 3 : 1, 2, p.c); else box(p.x, p.y, p.s, p.s, p.c); } }
const CONF = ['#ffd65a', '#ff5a6a', '#5ee07a', '#6ab4ff', '#fff', '#d48cff'];
const FL = Array.from({ length: 70 }, (_, i) => [hash(i + 1) * 999, hash(i + 2) * 999, .35 + hash(i + 3) * .6, hash(i + 4) * 7]);
function snow(cx, front) { FL.forEach(([x, y, v, p], i) => { const z = i % 3 ? 1 : 2; if (front ? i % 6 : z === 2) return; box(((x + 10 * Math.sin(T * .015 + p) - cx * (z === 2 ? 1.1 : .7)) % (W + 10) + W + 10) % (W + 10) - 5, (y + T * v) % (H + 6) - 3, z, z, z === 2 ? '#fff' : '#d4e4fa'); }); }
function iris(x, y, q, c = '#0a0616') { g.fillStyle = c; x = R(x); y = R(y); const m = 8; for (let j = -m; j < H + m; j++) { const d = q * q - (j - y) ** 2; if (d <= 0) g.fillRect(-m, j, W + 2 * m, 1); else { const w = R(Math.sqrt(d)); if (x - w > -m) g.fillRect(-m, j, x - w + m, 1); if (x + w < W + m) g.fillRect(x + w, j, W + m - x - w, 1); } } }
let rayMap = null, rayImg, ray32;
function rays(cx, cy, n, A, B, sp = .004) {
  const key = [W, H, R(cx), R(cy), n].join(); if (!rayMap || rayMap.key !== key) { rayMap = new Float32Array(W * H); rayMap.key = key; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) rayMap[y * W + x] = Math.atan2(y - cy, x - cx) / (2 * PI) * n + n; rayImg = g.createImageData(W, H); ray32 = new Uint32Array(rayImg.data.buffer); }
  const pk = h => { const v = parseInt(h.slice(1), 16); return 255 << 24 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16; }, a = pk(A), b = pk(B), o = T * sp * n * (calm ? .3 : 1);
  for (let i = 0; i < ray32.length; i++) ray32[i] = (rayMap[i] + o) % 1 < .5 ? a : b; g.putImageData(rayImg, 0, 0);
}

/* ---------- things ---------- */
function miniScreen(x, y, w, h, kind, t = T) { // what the MiniToo shows
  if (kind === 'off') return;
  box(x, y, w, h, '#1c1440'); const m = x + w / 2, n = y + h / 2;
  if (kind === 'heart') { box(x, y, w, h, '#3a1030'); const b = t % 50 < 12 ? 1 : 0; heart(m + .5, n, w > 30 ? 3 + b : 1); }
  if (kind === 'love') { box(x, y, w, h, '#143c5c'); heart(m - w * .22, n - h * .1, w > 30 ? 2 : 1); heart(m + w * .24, n - h * .1, w > 30 ? 2 : 1); if (w > 30) { box(m - 7, n + 8, 14, 2, '#fff'); box(m - 9, n + 6, 2, 2, '#fff'); box(m + 7, n + 6, 2, 2, '#fff'); } }
}
function mini(x, y, kind, s = 1) { const a = AT.minitoo; if (s === 1) miniScreen(x - a[2] / 2 + 11, y - a[3] + 11, 42, 31, kind); spr('minitoo', x, y, { s }); if (s === 1) miniScreen(x - a[2] / 2 + 11, y - a[3] + 11, 42, 31, kind); }
function pack(x, y, flip) { rim('pack', x, y, { flip }); const f = flip ? -1 : 1; miniScreen(R(x) - 9 + (flip ? 4 : 4), R(y) - 22 + 4, 10, 7, 'heart'); }
function chest(x, y, o, glow) { // o: 0 shut .. 1 open
  x = R(x) - 22; y = R(y);
  const gold = (a, b, w, h) => { box(a, b, w, h, '#e8b43c'); box(a, b, w, 1, '#fff0a8'); box(a, b + h - 1, w, 1, '#a06a18'); };
  if (o > .6) { box(x + 1, y - 35, 42, 18, '#2a0c14'); box(x + 3, y - 33, 38, 15, '#7a1828'); box(x + 3, y - 33, 38, 2, '#a83040'); gold(x + 1, y - 36, 42, 3); gold(x + 1, y - 35, 4, 18); gold(x + 39, y - 35, 4, 18); }
  if (o > .12 && (glow || o < .6)) { const h = o > .6 ? 8 : 3 + o * 6; g.globalAlpha = .75 + .25 * Math.sin(T * .2); box(x + 4, y - 19 - h, 36, h + 2, '#fff6c0'); g.globalAlpha = 1; }
  box(x, y - 20, 44, 20, '#2a0c14'); box(x + 1, y - 19, 42, 18, '#b82838'); box(x + 1, y - 10, 42, 9, '#981c30'); gold(x + 1, y - 19, 42, 3); gold(x + 1, y - 4, 42, 3); gold(x + 1, y - 19, 5, 18); gold(x + 38, y - 19, 5, 18);
  for (const i of [12, 30]) { box(x + i, y - 16, 3, 12, '#3fae6a'); box(x + i, y - 16, 1, 12, '#8ce8a8'); }
  if (o <= .6) { const l = o * 12; box(x, y - 33 - l, 44, 14, '#2a0c14'); box(x + 2, y - 34 - l, 40, 2, '#2a0c14'); box(x + 1, y - 32 - l, 42, 12, '#d03a44'); box(x + 2, y - 33 - l, 40, 2, '#f07468'); gold(x + 1, y - 22 - l, 42, 2); gold(x + 1, y - 32 - l, 5, 12); gold(x + 38, y - 32 - l, 5, 12); for (const i of [12, 30]) box(x + i, y - 32 - l, 3, 10, '#3fae6a'); gold(x + 18, y - 24 - l, 8, 9); box(x + 21, y - 21 - l, 2, 4, '#4a2410'); box(x + 4, y - 34 - l, 36, 2, '#fff'); box(x + 8, y - 32 - l, 5, 2, '#fff'); box(x + 26, y - 32 - l, 7, 2, '#fff'); }
  if (glow) { for (let i = 0; i < 7; i++) { const sw = Math.sin(T * .03 + i) * 4, a = (i - 3) * 13 + sw; g.globalAlpha = glow * (.2 + .1 * (i % 2)); g.fillStyle = i % 2 ? '#fff6b0' : '#ffd65a'; for (let q = 0; q < 70; q++) g.fillRect(R(x + 22 + (i - 3) * 4 + a * q / 34), R(y - 20 - q), 3 + F(q / 9), 1); } g.globalAlpha = 1; }
}
function gateArt(x, y, o, shake) { // x = centre
  const L = x - 34, A = x + 34, sx = shake ? (T % 6 < 3 ? 1 : -1) : 0; x += sx;
  if (o < 1) { const h = R(66 * (1 - o)); box(x - 27, y - 66, 54, h, '#143c28'); for (let i = 0; i < 6; i++) { box(x - 26 + i * 9, y - 65, 8, Math.max(0, h - 2), i % 2 ? '#2c8850' : '#38a060'); box(x - 26 + i * 9, y - 65, 1, Math.max(0, h - 2), '#78d498'); } if (h > 40) { box(x - 27, y - 52, 54, 3, '#d83040'); box(x - 27, y - 24, 54, 3, '#d83040'); } }
  for (const p of [L, A]) { for (let q = 0; q < 74; q++) { const w = F((q + p) / 6) % 2; box(p - 5, y - q - 1, 10, 1, w ? '#fff' : '#e03040'); box(p + 3, y - q - 1, 2, 1, w ? '#c4cce0' : '#981828'); } box(p - 7, y - 4, 14, 4, '#fff'); box(p - 7, y - 78, 14, 6, '#fff'); box(p - 7, y - 73, 14, 1, '#b8d0f0'); }
  box(L - 8, y - 94, 84, 18, '#3a1418'); box(L - 7, y - 93, 82, 16, '#a86a3c'); box(L - 7, y - 93, 82, 2, '#d89860'); box(L - 9, y - 97, 86, 5, '#fff'); for (let i = 0; i < 82; i += 9) box(L - 6 + i, y - 93, 4, 2 + i % 4, '#fff');
  text('FINAL STAGE', x - sx, y - 88, '#fff2c0', { c: 1 }); bulbs(L - 4, A + 4, y - 75, 5, 9);
  if (o === 0) { box(x - 8, y - 46, 16, 3, '#6c7484'); box(x - 8, y - 46, 3, 10, '#6c7484'); box(x + 5, y - 46, 3, 10, '#6c7484'); box(x - 11, y - 37, 22, 18, '#5a3a10'); box(x - 10, y - 36, 20, 16, '#f0bc40'); box(x - 10, y - 36, 20, 2, '#fff0a8'); box(x - 2, y - 32, 4, 4, '#5a3a10'); box(x - 1, y - 29, 2, 5, '#5a3a10'); }
}
const bub = (x, y, s) => { const w = tw(s) + 10; x = R(x - w / 2); y = R(y + Math.sin(T * .1) * 1.5); box(x - 1, y - 1, w + 2, 15, '#2a0c1c'); box(x, y, w, 13, '#fff'); box(x + w / 2 - 3, y + 13, 6, 2, '#2a0c1c'); box(x + w / 2 - 2, y + 13, 4, 1, '#fff'); box(x + w / 2 - 1, y + 14, 2, 1, '#fff'); text(s, x + 5, y + 3, '#c81e3c', { sh: 0 }); };
function panel(x, y, w, h) { x = R(x); y = R(y); w = R(w); h = R(h); box(x, y, w, h, '#180a20'); box(x + 1, y + 1, w - 2, h - 2, '#fff'); box(x + 2, y + 2, w - 4, h - 4, '#c82c40'); box(x + 3, y + 3, w - 6, h - 6, '#241038'); box(x + 3, y + 3, w - 6, 1, '#40205c'); for (const [a, b] of [[x, y], [x + w - 5, y], [x, y + h - 5], [x + w - 5, y + h - 5]]) { box(a, b, 5, 5, '#180a20'); box(a + 1, b + 1, 3, 3, '#ffd65a'); box(a + 1, b + 1, 1, 1, '#fff'); } }

/* ---------- game state ---------- */
let scene = 'title', script = null, dlg = null, toast = null, letter = 0, dark = 0, flash = 0, shake = 0, irisR = -1, irisAt = null, card = 0;
const cam = { x: 0, z: 1, fx: 0, fy: 0 };
const pl = { x: 40, y: 0, vx: 0, vy: 0, dir: 1, ground: true, walk: 0, pose: null, pack: false, snowman: 0, hold: null };
let cookies = [], solids = [], fx1 = {}, santas = [], count = 0, guesses = 0, near = null, portrait = null, rv = null, winS = null, L = 1240, moved = 0, stage = 1, lockSaid = 0, arrowOff = false;
const CHEST = 968, GATE = 1096;
function stage1() {
  stage = 1; L = 1300; scene = 'world'; Object.assign(pl, { x: 40, y: 0, vx: 0, vy: 0, dir: 1, pose: null, pack: false, snowman: 0, hold: null, ground: true }); moved = 0; card = 1; arrowOff = false; arrow = 1; count = 0; guesses = 0; lockSaid = 0; parts = [];
  fx1 = { chest: 0, glow: 0, gate: 0, gshake: false };
  solids = [['gift', 226, -58], ['ginger', 206, -58], ['ginger', 246, -58], ['chim', 330, -26], ['chim', 440, -38], ['ginger', 520, -58], ['ginger', 540, -58], ['gift', 560, -58], ['ginger', 580, -58], ['chim', 690, -30], ['gift', 776, -58], ['gift', 820, -58]].map(([k, x, y]) => ({ k, x, y, w: k === 'chim' ? 36 : 20, h: k === 'chim' ? -y : 20, b: 0, used: false }));
  cookies = [[150, -14], [170, -14], [348, -62], [458, -76], [530, -78], [550, -78], [570, -78], [590, -78], [640, -14], [660, -14], [708, -66], [860, -14], [880, -14]].map(([x, y]) => ({ x, y, got: false }));
  SND.play('music');
}
function stage2() {
  stage = 2; scene = 'world'; solids = []; cookies = []; parts = []; card = 0; near = null;
  santas = ST.lineup.map((id, i) => ({ id, x: 210 + i * 82, tried: false, pose: 'idle', t: i * 23, hop: 0 })); L = 210 + santas.length * 82 + 150;
  Object.assign(pl, { x: 40, y: 0, vx: 0, vy: 0, dir: 1, pose: null, pack: true, snowman: 0, hold: null, ground: true });
  SND.play('music');
}
const camX = () => clamp(pl.x - W * .42, 0, Math.max(0, L - W));
const run = s => { script = s; dlg = null; };
document.body.classList.toggle('talking', false);

/* ---------- scripts (little cutscenes) ---------- */
function* wait(n) { while (n-- > 0) yield; }
function* tween(n, f) { for (let i = 1; i <= n; i++) { f(i / n); yield; } }
function* say(s, o = {}) {
  const w = Math.min(W - 16, 300) - 20, lines = wrap(s, w); sayEl.textContent = s; dlg = { lines, n: 0, len: lines.join('').length, o, age: 0 };
  while (true) { dlg.age++; const go = hit.act || hit.jump || taps.length; if (dlg.n < dlg.len) { dlg.n = go && dlg.age > 4 ? dlg.len : dlg.n + (T % 2 ? 1 : 0.6); if (T % 5 === 0) SND.fx('blip'); } else if (go) { SND.fx('pick'); break; } hit.act = hit.jump = false; taps = []; yield; }
  hit.act = hit.jump = false; taps = []; dlg = null; // no yield here: the next line must open in the same frame, or the window blinks
}
// several lines in one window that keeps its size
function* talk(list, each) {
  const rows = Math.max(...list.map(l => wrap(l, Math.min(W - 16, 300) - 20).length));
  for (let i = 0; i < list.length; i++) { if (each) each(i); yield* say(list[i], { rows }); }
}
function* ask(s, opts, sel = 0) {
  const w = Math.min(W - 16, 300) - 20, lines = wrap(s, w); sayEl.textContent = s + ' ' + opts.join(' or '); dlg = { lines, n: 0, len: lines.join('').length, o: {}, opts, sel, age: 0, hits: [] };
  while (true) {
    dlg.age++; let go = hit.act || hit.jump;
    if (dlg.n < dlg.len) { dlg.n = (go || taps.length) && dlg.age > 4 ? dlg.len : dlg.n + 1; if (T % 5 === 0) SND.fx('blip'); }
    else {
      if (hit.left || hit.right || hit.down) { dlg.sel = 1 - dlg.sel; SND.fx('move'); }
      for (const [x, y] of taps) dlg.hits.forEach((b, i) => { if (x >= b[0] && x <= b[0] + b[2] && y >= b[1] - 4 && y <= b[1] + b[3] + 4) { dlg.sel = i; go = true; } });
      if (go) { SND.fx('pick'); const r = dlg.sel; dlg = null; clearHits(); return r; }
    }
    clearHits(); yield;
  }
}
const clearHits = () => { for (const k in hit) hit[k] = false; taps = []; };
const sparkle = (x, y, n, scr) => { for (let i = 0; i < n; i++) P(x + (Math.random() - .5) * 40, y + (Math.random() - .5) * 26, (Math.random() - .5) * .6, -.3 - Math.random() * .7, 24 + Math.random() * 24, i % 2 ? '#fff6b0' : '#ffd65a', { k: 'spark', scr }); };
const hearts = (x, y, n, scr) => { for (let i = 0; i < n; i++) P(x + (Math.random() - .5) * 30, y, (Math.random() - .5) * 1.2, -.6 - Math.random() * .9, 60 + Math.random() * 40, '', { k: 'heart', s: 1 + (i % 3 === 0 ? 1 : 0), scr }); };
const confetti = n => { for (let i = 0; i < n; i++) P(Math.random() * W, -6 - Math.random() * 20, (Math.random() - .5) * .8, .8 + Math.random(), H / .9, CONF[i % 6], { k: 'conf', scr: true }); };
const firework = (x, y) => { SND.fx('boom'); const c = CONF[F(Math.random() * 6)]; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, v = 1 + (i % 2) * .7; P(x, y, Math.cos(a) * v, Math.sin(a) * v, 34 + Math.random() * 14, i % 3 ? c : '#fff', { gr: .02, scr: true }); } };
function* walkTo(x) { while (Math.abs(pl.x - x) > 1.5) { pl.dir = Math.sign(x - pl.x); pl.x += pl.dir * 1.4; pl.walk += .2; pl.auto = true; yield; } pl.x = x; pl.auto = false; }
function* land() { while (!pl.ground) yield; }

function* chestScene() {
  yield* land(); yield* walkTo(CHEST - 46); pl.dir = 1; SND.play(null);
  const z1 = H > 240 ? 2.4 : 2.2; cam.fx = CHEST - 22; cam.fy = -30;
  yield* tween(70, t => { const e = ease(t); cam.z = lerp(1, z1, e); letter = e; dark = e * .62; });
  yield* wait(20); SND.fx('creak'); yield* tween(62, t => { fx1.chest = t * .58; if (T % 6 === 0) sparkle(CHEST, -24, 1); });
  SND.fx('rise'); yield* tween(34, t => { fx1.chest = .58 + t * .42; fx1.glow = t * .6; });
  yield* tween(96, t => { fx1.glow = .6 + t * .4; cam.z = lerp(z1, z1 + .5, ease(t)); if (T % 3 === 0) sparkle(CHEST, -30, 2); });
  flash = 1; scene = 'item'; parts = []; letter = 0; dark = 0; rv = { t: 0, kind: 'off' }; cam.z = 1; SND.fx('fanfare');
  yield* tween(46, t => { rv.t = t; if (T % 4 === 0) sparkle(W * .5, H * .4, 2, true); });
  rv.kind = 'heart'; hearts(W * .4, H * .6, 14, true); yield* wait(50);
  yield* talk(ST.chest, i => { if (i === 1) rv.kind = 'love'; });
  flash = 1; scene = 'world'; parts = []; fx1.glow = 0; pl.pack = true; pl.pose = 'cheer'; SND.fx('equip'); sparkle(pl.x, -30, 16); hearts(pl.x, -40, 8);
  cam.z = 1; SND.play('music'); yield* wait(55); pl.pose = null;
  // the gate opens
  const from = camX(), to = clamp(GATE - W * .55, 0, L - W); yield* tween(50, t => { cam.over = lerp(from, to, ease(t)); });
  SND.fx('unlock'); sparkle(GATE, -30, 14); fx1.gate = .001; yield* wait(26); fx1.gshake = true; SND.fx('gate'); yield* tween(56, t => { fx1.gate = .001 + t * .999; shake = calm ? 0 : 1; }); fx1.gshake = false; shake = 0;
  yield* wait(16); const c2 = camX(); yield* tween(40, t => { cam.over = lerp(to, c2, ease(t)); }); cam.over = null; toast = { s: ST.gateOpen, t: 260 };
}
function* nextStage() {
  SND.play(null); yield* irisTo(0, 46); yield* wait(14); stage2(); irisR = 0;
  scene = 'card'; yield* wait(120); scene = 'world'; yield* irisTo(1, 46); irisR = -1;
  yield* talk(ST.intro2);
}
function* irisTo(open, n) { const m = Math.hypot(W, H); irisAt = () => [pl.x - camNow(), GY - 24]; yield* tween(n, t => { irisR = m * (open ? ease(t) : 1 - ease(t)); }); if (!open) irisR = 0; }
const camNow = () => cam.over != null ? cam.over : camX();

function* drumroll(s, n) { near = s; SND.play(null); portrait = null; yield* tween(16, t => { dark = lerp(.5, .78, t); }); /* .5 = as dark as behind the question */ SND.fx('drum'); yield* tween(n, t => { s.hop = calm ? 0 : Math.sin(T * 1.2) * .8; }); s.hop = 0; }
function* pickSanta(s) {
  yield* land(); const sd = s.x >= pl.x ? 1 : -1; yield* walkTo(s.x - 34 * sd); pl.dir = sd; near = s; const me = ST.people[s.id];
  if (s.tried) { portrait = s.id; yield* say(ST.already.replace('{name}', me.name)); portrait = null; return; }
  portrait = s.id; const isM = s.id === 'miri';
  const r = isM ? yield* ask(ST.miri.ask, [ST.miri.yes, ST.miri.no]) : yield* ask(`Is ${me.name} Victor's Secret Santa?`, ['Yes!', 'Not sure']);
  portrait = null; if (r === 1) return;
  if (s.id === ST.winner) { yield* winScene(s); return; }
  guesses++; yield* drumroll(s, isM ? 60 : 84);
  if (isM) { yield* miriScene(s); return; }
  SND.fx('buzz'); s.pose = 'shrug'; shake = calm ? 0 : 3; yield* wait(16); shake = 0; s.cross = true; yield* wait(44); s.cross = false; dark = 0; portrait = s.id;
  yield* say(me.wrong); portrait = null; s.tried = true; s.pose = 'idle'; SND.play('music');
}
function* miriScene(s) {
  // the original reveal plays on the MiniToo... and then it crashes
  flash = 1; dark = 0; scene = 'reveal'; parts = []; rv = { t: 0, kind: 'show', stamps: [] }; SND.play('music');
  yield* tween(190, t => { rv.t = t; if (t > .55 && T % 5 === 0) confetti(5); });
  SND.play(null); SND.fx('scratch'); rv.kind = 'glitch'; parts = []; yield* wait(44);
  rv.kind = 'nope';
  for (let i = 0; i < 3; i++) { rv.stamps.push({ s: ST.miri.stamps[i], t: 0 }); SND.fx(i < 2 ? 'stamp' : 'buzz'); if (i === 2) SND.fx('stamp'); shake = calm ? 0 : 3 + i; const st = rv.stamps[i]; yield* tween(12, t => { st.t = t; }); shake = 0; yield* wait(26 + i * 18); }
  flash = .8; scene = 'world'; s.pose = 'shrug'; yield* wait(26);
  SND.fx('snow'); const x = pl.x; yield* tween(34, t => { for (let i = 0; i < 4; i++) P(x + (Math.random() - .5) * 30, -130 + Math.random() * 40, 0, 4, 24, '#fff', { s: 3 }); if (t > .6) pl.snowman = 1; }); SND.fx('stamp'); shake = calm ? 0 : 2; yield* wait(8); shake = 0; yield* wait(40);
  SND.fx('sad'); yield* wait(40); portrait = 'miri'; yield* talk(ST.miri.after, i => { if (i === ST.miri.after.length - 1) s.tried = true; }); portrait = null;
  pl.snowman = 0; SND.fx('pop'); for (let i = 0; i < 30; i++) P(pl.x + (Math.random() - .5) * 24, -10 - Math.random() * 34, (Math.random() - .5) * 3, -1 - Math.random() * 2, 40, '#fff', { gr: .12, s: 2 + i % 2 });
  s.tried = true; s.pose = 'cheer'; hearts(s.x, -50, 10); SND.fx('fanfare'); toast = { s: ST.miri.trophy, t: 300, trophy: true }; yield* wait(80); s.pose = 'idle'; SND.play('music');
}
function* winScene(s) {
  guesses++; yield* drumroll(s, 100); yield* wait(22);
  flash = 1; dark = 0; scene = 'win'; parts = []; winS = { t: 0, msg: -1, n: 0, end: 0 }; SND.fx('fanfare'); confetti(90);
  yield* tween(70, t => { winS.t = t; if (T % 22 === 0) firework(W * (.15 + Math.random() * .7), H * (.1 + Math.random() * .3)); }); for (const q of [-1, 1]) hearts(W / 2 + q * Math.min(W / 2 - 16, 84), H * .7, 12, true);
  yield* wait(40); SND.play('finale'); clearHits();
  for (let i = 0; i < ST.thanks.length; i++) { winS.msg = i; winS.n = 0; sayEl.textContent = ST.thanks[i]; SND.fx('cookie'); for (let k = 0; k < 230; k++) { winS.n++; party(); if (k > 12 && (hit.act || hit.jump || taps.length)) break; clearHits(); yield; } clearHits(); yield; }
  winS.end = 1; sayEl.textContent = 'You win! The end. Press Enter to play again.'; winS.n = 0;
  while (true) { winS.n++; party(); if (winS.n > 40 && (hit.act || hit.jump || taps.length)) break; clearHits(); yield; }
  clearHits(); SND.play(null); flash = 1; stage1(); title();
}
const party = () => { if (T % 9 === 0) confetti(3); if (T % 70 === 0) firework(W * (.1 + Math.random() * .8), H * (.06 + Math.random() * .3)); if (T % 24 === 0) hearts(W / 2 + (T % 48 < 24 ? -1 : 1) * Math.min(W / 2 - 12, 72 + Math.random() * 70), H * .78, 2, true); };
function title() { scene = 'title'; parts = []; Object.assign(pl, { x: 40 }); SND.play('title'); script = null; clearHits(); }

/* ---------- update ---------- */
function physics(free) {
  let d = 0; if (free) d = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  pl.vx = clamp(lerp(pl.vx, d * 1.75, pl.ground ? .22 : .12), -1.75, 1.75); if (Math.abs(pl.vx) < .04) pl.vx = 0; if (d) pl.dir = d;
  if (free && hit.jump) pl.jb = 8; if (pl.jb > 0) pl.jb--; pl.co = pl.ground ? 6 : Math.max(0, (pl.co || 0) - 1);
  if (free && pl.jb > 0 && pl.co > 0) { pl.vy = -5.75; pl.ground = false; pl.jb = pl.co = 0; SND.fx('jump'); }
  pl.vy = Math.min(pl.vy + .27, 6); const hw = 7, ph = 38; let nx = pl.x + pl.vx;
  for (const s of solids) if (pl.y > s.y + 1 && pl.y - ph < s.y + s.h && nx + hw > s.x && nx - hw < s.x + s.w) { nx = pl.vx > 0 ? s.x - hw : pl.vx < 0 ? s.x + s.w + hw : pl.x; pl.vx = 0; }
  const lim = stage === 1 && fx1.gate < 1 ? GATE - 44 : L - 12; if (nx > lim) { nx = lim; pl.vx = 0; if (stage === 1 && d > 0 && fx1.gate < 1 && T - lockSaid > 240) { lockSaid = T; SND.fx('locked'); toast = { s: ST.gateLocked, t: 220 }; } }
  moved += Math.abs(nx - pl.x); pl.x = Math.max(10, nx);
  const was = pl.ground; let ny = pl.y + pl.vy; pl.ground = false;
  for (const s of solids) if (pl.x + hw - 1 > s.x && pl.x - hw + 1 < s.x + s.w) {
    if (pl.vy >= 0 && pl.y <= s.y + .01 && ny >= s.y) { ny = s.y; pl.vy = 0; pl.ground = true; }
    else if (pl.vy < 0 && pl.y - ph >= s.y + s.h - .01 && ny - ph < s.y + s.h) { ny = s.y + s.h + ph; pl.vy = .5; s.b = 8; SND.fx('bump'); if (s.k === 'gift' && !s.used) { s.used = true; count++; SND.fx('cookie'); P(s.x + 10, s.y - 8, 0, -2.4, 34, '', { k: 'cookie', gr: .12 }); sparkle(s.x + 10, s.y - 10, 5); } }
  }
  if (ny >= 0) { ny = 0; pl.vy = 0; pl.ground = true; } pl.y = ny; if (pl.ground && !was) { for (let i = 0; i < 4; i++) P(pl.x + (i - 1.5) * 4, pl.y - 2, (i - 1.5) * .4, -.5, 14, '#fff'); }
  pl.walk += Math.abs(pl.vx) * .13; for (const s of solids) if (s.b) s.b--;
  for (const c of cookies) if (!c.got && Math.abs(c.x - pl.x) < 13 && c.y > pl.y - 44 && c.y - 8 < pl.y) { c.got = true; count++; SND.fx('cookie'); sparkle(c.x, c.y, 4); }
}
function update() {
  T++; stepParts(); if (flash > 0) flash = Math.max(0, flash - .045); if (toast && --toast.t <= 0) toast = null;
  if (scene === 'title') { if (hit.act || hit.jump || hit.right || taps.length) { clearHits(); SND.fx('equip'); run(function* () { irisR = 400; yield* irisTo(0, 40); yield* wait(10); stage1(); yield* irisTo(1, 44); irisR = -1; }()); scene = 'titleout'; } return tick2(); }
  if (scene === 'item' && rv.t >= 1 && rv.at) { const [a, b, c, d] = rv.at; if (T % 5 === 0) hearts(a + (Math.random() - .5) * 90, b - 50 - Math.random() * 40, 1, true); if (T % 14 === 0) hearts(c, d - 70, 1, true); if (T % 9 === 0) sparkle(c, d - 50, 1, true); }
  if (scene === 'world') {
    const free = !script; physics(free);
    if (free) {
      if (card === 1 && moved > 150) card = 2;
      if (pl.x > CHEST - 100) arrowOff = true; arrow = clamp(arrow + (arrowOff ? -.05 : .05), 0, 1);
      const tap = taps.length > 0;
      if (stage === 1) { near = !pl.pack && Math.abs(pl.x - CHEST) < 46 ? 'chest' : null; if (near && pl.ground && (hit.act || tap)) { near = null; card = 2; run(chestScene()); } else if (fx1.gate >= 1 && pl.x > GATE) run(nextStage()); }
      else { let b = 30; near = null; for (const s of santas) { const q = Math.abs(s.x - pl.x); if (q < b) { b = q; near = s; } } if (near && (hit.act || tap)) run(pickSanta(near)); }
    }
  }
  tick2();
}
function tick2() { if (script) { const r = script.next(); if (r.done) script = null; } document.body.classList.toggle('talking', !!script); clearHits(); }

/* ---------- draw ---------- */
function drawVictor(x, y) {
  if (pl.snowman) { g.drawImage(ART.snowman, R(x) - 17, R(y) - 46); box(x - 6, y - 35, 5, 1, '#201824'); box(x + 1, y - 35, 6, 1, '#201824'); box(x - 1, y - 33, 3, 1, '#201824'); return; }
  const f = pl.dir < 0;
  if (pl.pose === 'cheer') { if (pl.pack) pack(x, y - 10, false); rim('victor_heart', x, y); return; }
  const moving = Math.abs(pl.vx) > .15 || pl.auto, n = !pl.ground ? 5 : moving ? 1 + F(pl.walk) % 4 : 0;
  if (pl.pack) pack(x - pl.dir * 14, y - 8 - (n === 2 || n === 4 ? 1 : 0), f);
  rim('victor_side' + n, x, y + 1, { flip: f });
}
function keycap(x, y, s) { const w = Math.max(13, tw(s) + 8); box(x, y, w, 14, '#180a20'); box(x + 1, y + 1, w - 2, 12, '#8a90a8'); box(x + 1, y + 1, w - 2, 10, '#f4f6ff'); text(s, x + w / 2 + .5, y + 2, '#281a3c', { c: 1, sh: 0 }); return w; }
function arrowCap(x, y, d) { keycap(x, y, ' '); for (let i = 0; i < 4; i++) box(x + 6 + (d < 0 ? i - 1 : 1 - i), y + 6 - i, 1, 1 + i * 2, '#281a3c'); }
let arrow = 0; // how visible the arrow is, 0 to 1
function thisWay() {
  const slim = W < 296, beside = card === 1 && !slim && W < 440, k = beside ? 1 : 2, w = tw(ST.arrow, k) + 6 * k, h = 11 * k + (beside ? 4 : 0), hl = R(h * .95), hh = R(h * 1.75);
  const x = W - 10 - w - hl + (calm ? 0 : R(Math.abs(Math.sin(T * .07)) * -5)), y = card === 1 ? (slim ? 124 : 62) : slim ? 70 : 42;
  const shape = (q, c) => { box(x - q, y - h / 2 - q, w + 1, h + 2 * q, c); for (let i = -q; i <= hl + q; i++) { const v = Math.max(0, R((hh / 2 + q * 1.4) * (1 - i / (hl + q)))); box(x + w + i, y - v, 1, v * 2, c); } };
  g.globalAlpha = arrow; shape(3, '#2a0c1c'); shape(2, '#fff'); shape(0, '#e03040'); box(x, y - h / 2, w, 1, '#ff8a80'); box(x, y + h / 2 - 1, w, 1, '#a01830');
  text(ST.arrow, x + 4 * k, y - 3.5 * k, '#fff', { k, sh: '#7a1024' }); g.globalAlpha = 1;
}
function howTo() {
  const w = Math.min(W - 16, 214), x = W >= 296 && W < 440 ? 8 : (W - w) / 2, y = 30; panel(x, y, w, 66); text('HOW TO PLAY', x + w / 2, y + 8, '#ffd65a', { c: 1 }); const t = isTouch(), c = x + (t ? 9 : 14), tx = x + (t ? 46 : 72);
  arrowCap(c, y + 19, -1); arrowCap(c + 16, y + 19, 1); text('walk', tx, y + 22);
  if (t) { keycap(c, y + 34, ' '); for (let i = 0; i < 4; i++) box(c + 6 - i, y + 38 + i, 1 + i * 2, 1, '#281a3c'); } else { keycap(c, y + 34, ' '); for (let i = 0; i < 4; i++) box(c + 6 - i, y + 38 + i, 1 + i * 2, 1, '#281a3c'); keycap(c + 16, y + 34, 'SPACE'); } text('jump', tx, y + 37);
  keycap(c, y + 49, t ? 'A' : 'ENTER'); text('open things, pick people', tx, y + 52);
}
function world() {
  const cx = camNow(), z = cam.z, n = stage === 2;
  g.save(); if (shake) g.translate(R((Math.random() - .5) * shake * 2), R((Math.random() - .5) * shake * 2));
  if (z !== 1) { const sx = cam.fx - cx, sy = GY + cam.fy, t = clamp((z - 1) / 1.2, 0, 1); g.translate(R(lerp(sx, W / 2, t)), R(lerp(sy, H * .52, t))); g.scale(z, z); g.translate(-R(sx), -R(sy)); }
  backdrop(n ? 'night' : 'day', cx); if (z === 1) snow(cx); const X = x => x - cx, Y = y => GY + y, vis = (x, m = 60) => x - cx > -m && x - cx < W + m;
  if (!n) {
    for (const x of [90, 290, 480, 640, 900, 1010, 1180]) if (vis(x)) g.drawImage(ART.caneB, R(X(x)), Y(-44));
    if (vis(745)) g.drawImage(ART.snowmanB, R(X(745)), Y(-44)); if (vis(400)) { g.drawImage(ART.snowmanB, R(X(396)), Y(-44)); }
    if (vis(1230, 90)) bigTree(X(1230), Y(0), 110);
    gateArt(R(X(GATE)), Y(0), fx1.gate, fx1.gshake);
  } else {
    for (let i = 0; i * 164 < L + 160; i++) { const x = 100 + i * 164; if (vis(x, 200)) { bulbs(X(x), X(x + 164), Y(-60), 13); g.globalAlpha = .12; for (const q of [20, 14, 9]) for (let j = -q; j <= q; j++) { const w = R(Math.sqrt(q * q - j * j)); box(X(x) - w, Y(-54) + j, w * 2, 1, '#ffe080'); } g.globalAlpha = 1; g.drawImage(ART.lampN, R(X(x)) - 8, Y(-63)); } }
    const tx = L - 74; if (vis(tx, 100)) { bigTree(X(tx), Y(0), 124); for (const [a, b] of [[-34, '#6ab4ff'], [-18, '#ffd65a'], [20, '#5ee07a'], [36, '#ff5a6a']]) { box(X(tx + a) - 7, Y(-12), 14, 12, '#2a0c1c'); box(X(tx + a) - 6, Y(-11), 12, 10, b); box(X(tx + a) - 1, Y(-11), 3, 10, '#fff'); } }
  }
  for (const s of solids) if (vis(s.x)) { const dy = s.b ? -Math.sin(s.b / 8 * PI) * 5 : 0; if (s.k === 'chim') { g.drawImage(ART.chim, 0, 0, 36, s.h, R(X(s.x)), Y(s.y), 36, s.h); if (T % 26 === F(s.x) % 26) P(s.x + 12 + Math.random() * 10, s.y - 2, .12, -.4, 70, '#e8f0fa', { s: 3 }); } else g.drawImage(s.k === 'gift' ? (s.used ? ART.giftUsed : ART.gift) : ART.ginger, R(X(s.x)), R(Y(s.y) + dy)); }
  ground(cx, n);
  for (const c of cookies) if (!c.got && vis(c.x)) g.drawImage(ART.cookie, R(X(c.x)) - 6, R(Y(c.y) - 6 + Math.sin(T * .07 + c.x) * 2));
  if (!n) { chest(X(CHEST), Y(0), fx1.chest, fx1.glow); }
  else {
    box(X(168), Y(0), santas.length * 82, 4, '#b81c34'); box(X(168), Y(0), santas.length * 82, 1, '#f05a60'); box(X(168), Y(3), santas.length * 82, 1, '#ffd65a');
    for (const s of santas) if (vis(s.x)) {
      s.t++; const sel = near === s, hop = (sel && !script && !calm ? Math.abs(Math.sin(T * .12)) * 3 : 0) + s.hop, pose = s.pose === 'idle' ? (s.t % 190 < 8 ? 'idle2' : 'idle') : s.pose;
      box(X(s.x) - 12, Y(0), 24, 2, '#7a1024'); spr(s.id + '_' + pose, X(s.x), Y(1) - hop); const nm = ST.people[s.id].name, w = tw(nm) + 8;
      box(X(s.x) - w / 2 - 1, Y(7), w + 2, 13, '#2a0c1c'); box(X(s.x) - w / 2, Y(8), w, 11, s.tried ? '#6c5468' : sel ? '#ffd65a' : '#fff'); text(nm, X(s.x) + .5, Y(10), s.tried ? '#c8b4c8' : '#8e1628', { c: 1, sh: 0 });
      if (s.tried) { text('NOPE', X(s.x), Y(22), '#ff8a94', { c: 1 }); }
    }
  }
  if (dark && n && near) { const x = X(near.x), y = Y(-24); g.globalAlpha = dark; iris(x, y, 34 + Math.sin(T * .1), '#06041a'); g.globalAlpha = 1; } else if (dark) { g.globalAlpha = dark; box(-W, -H, W * 3, H * 3, '#0a0620'); g.globalAlpha = 1; chest(X(CHEST), Y(0), fx1.chest, fx1.glow); }
  if (!(dark && n)) drawVictor(X(pl.x), Y(pl.y));
  if (near && near.cross) big('X', X(near.x), Y(-60), 6, { top: [255, 140, 130], bot: [200, 20, 40] });
  if (near === 'chest') bub(X(CHEST), Y(-58), `${actKey()}: open`); else if (n && near && near.id && !script) bub(X(near.x), Y(-68), `${actKey()}: pick`);
  g.save(); g.translate(-R(cx), GY); for (const p of parts) if (p.k === 'cookie') g.drawImage(ART.cookie, R(p.x) - 6, R(p.y) - 6); drawParts(false); g.restore();
  g.restore(); snow(cx, true);
  if (letter) { const h = R(letter * H * .09); box(0, 0, W, h, '#06040e'); box(0, H - h, W, h, '#06040e'); }
  if (!letter && !portrait) { const ins = 8; g.drawImage(ART.cookie, ins, 8); text('x ' + count, ins + 16, 10); text(n ? 'FINAL STAGE' : 'STAGE 1', ins + 48, 10, '#ffe9a0'); }
  if (arrow > 0 && !n && !script) thisWay();
  if (card === 1 && !n && !script) howTo();
  if (toast && !dlg) { if (toast.trophy) { const w = Math.min(W - 12, 190), x = (W - w) / 2; panel(x, 30, w, 34); box(x + 12, 38, 12, 8, '#ffd65a'); box(x + 10, 39, 16, 4, '#ffd65a'); box(x + 16, 46, 4, 5, '#c88a20'); box(x + 12, 51, 12, 3, '#ffd65a'); text('ACHIEVEMENT UNLOCKED', x + 34, 37, '#ffd65a'); text(toast.s, x + 34, 49); } else { const l = wrap(toast.s, Math.min(W - 40, 210)), w = Math.max(...l.map(s => tw(s))) + 20; panel((W - w) / 2, 30, w, l.length * 11 + 12); l.forEach((s, i) => text(s, W / 2, 37 + i * 11, '#fff', { c: 1 })); } }
}
function dialog() {
  if (!dlg) return; const w = Math.min(W - 16, 300), rows = Math.max(2, dlg.lines.length, dlg.o.rows || 0), h = rows * 11 + (dlg.opts ? 32 : 18), x = R((W - w) / 2), y = H - h - 6 - (H > 240 ? 8 : 0);
  if (portrait) { g.globalAlpha = .5; box(0, 0, W, H, '#0a0620'); g.globalAlpha = 1; const s = santas.find(q => q.id === portrait), k = s && (s.pose === 'cheer' || (dlg.lines && s.tried)) ? '_happy' : T % 170 < 8 ? '_blink' : '_bust'; spr(portrait + k, W / 2, y + 2); }
  panel(x, y, w, h); let n = F(dlg.n); dlg.lines.forEach((l, i) => { text(l.slice(0, Math.max(0, n)), x + 10, y + 9 + i * 11); n -= l.length; });
  if (dlg.n >= dlg.len) {
    if (dlg.opts) { const bw = (w - 30) / 2; dlg.hits = dlg.opts.map((o, i) => { const bx = x + 10 + i * (bw + 10), by = y + h - 22, on = dlg.sel === i; box(bx, by, bw, 15, on ? '#ffd65a' : '#5a3a78'); box(bx + 1, by + 1, bw - 2, 13, on ? '#d83040' : '#38205a'); text(o, bx + bw / 2, by + 4, on ? '#fff' : '#c8b4e0', { c: 1 }); if (on) heart(bx + 8, by + 7, 1); return [bx, by, bw, 15]; }); }
    else if (T % 40 < 26) for (let i = 0; i < 4; i++) box(x + w - 14 + i, y + h - 9 + i - 2, 7 - i * 2, 1, '#ffd65a');
  }
}
function itemScene() {
  const t = rv.t, bh = 48, by = H - bh - 4, tall = H > 240; rays(W / 2, H * .42, 12, '#7a1838', '#a82844');
  const mx = tall ? W / 2 : W * .68, my = tall ? by - 112 + 6 : by - 22, bx = tall ? W / 2 : W * .68 - 108;
  g.globalAlpha = .28; for (let q = 64; q > 20; q -= 14) { for (let y = -q; y <= q; y += 1) { const w = R(Math.sqrt(q * q - y * y)); box(mx - w, my - 44 + y, w * 2, 1, '#ffd65a'); } } g.globalAlpha = 1;
  spr('victor_love', bx, by + 6 + (1 - ease(clamp(t * 2, 0, 1))) * 120 + (calm ? 0 : Math.abs(Math.sin(T * .1)) * -2));
  mini(mx, my + (1 - back(clamp(t * 1.3, 0, 1))) * 90 + Math.sin(T * .06) * 2, rv.kind);
  rv.at = [bx, by, mx, my]; drawParts(true);
}
function revealScene() {
  const s = 2, a = AT.minitoo, mw = a[2] * s, top = Math.max(4, R((H - a[3] * s) / 2)), x0 = R(W / 2 - mw / 2), sx = x0 + 22, sy = top + 22, sw = 84, sh = 62;
  if (rv.kind === 'show') rays(W / 2, top + 50, 12, '#14603c', '#1c7a4c'); else box(0, 0, W, H, '#3c0c1c');
  g.drawImage(sheet, a[0], a[1], a[2], a[3], x0 + (shake ? R((Math.random() - .5) * shake * 2) : 0), top, mw, a[3] * s);
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip(); box(sx, sy, sw, sh, '#122058'); for (let i = 0; i < 14; i++) box(sx + (hash(i) * sw + T * .1) % sw, sy + (hash(i + 7) * sh + T * .25) % sh, 1, 1, '#fff');
  const m = sx + sw / 2 + 1;
  if (rv.kind === 'show') { if (rv.t < .5) { text("VICTOR'S", m, sy + 10, '#ffe9a0', { c: 1 }); if (rv.t > .14) text('SECRET SANTA', m, sy + 24, '#fff', { c: 1 }); if (rv.t > .28) text('IS' + '...'.slice(0, 1 + F((rv.t - .28) * 14) % 4), m, sy + 40, '#ffe9a0', { c: 1 }); } else { big('MIRI!', m, sy + 2, 1 + (rv.t > .54), {}); spr('miri_cheer', m, sy + sh + 14 - Math.abs(Math.sin(T * .14)) * 4); } }
  else { const gt = rv.kind === 'glitch'; box(sx, sy, sw, sh, gt ? '#1a1030' : '#2038c8'); if (gt) { for (let i = 0; i < 12; i++) box(sx + hash(i + F(T / 5)) * 30 - 10, sy + hash(i * 3 + F(T / 5)) * sh, 70 * hash(i + 2), 2 + 4 * hash(i + 9), CONF[i % 6]); } else { text(':(', sx + 6, sy + 6, '#fff', { k: 2, sh: 0 }); text('SANTA ERROR', sx + 6, sy + 28, '#fff', { sh: 0 }); text('not Miri', sx + 6, sy + 42, '#b8c8ff', { sh: 0 }); } }
  g.restore();
  (rv.stamps || []).forEach((q, i) => { const k = W < 260 ? 2 + (i === 0) : 3 + (i === 2 && W > 300 ? 1 : 0), fit = Math.min(k, F((W - 12) / tw(q.s))); big(q.s, W / 2 + [-14, 12, 0][i], H * [.14, .42, .68][i], Math.max(1, fit), { top: [255, 220, 210], bot: [230, 30, 50], rot: [-.1, .07, -.04][i], z: lerp(2.6, 1, ease(q.t)) }); });
  drawParts(true);
}
function cardScene() { box(0, 0, W, H, '#0a0616'); big('FINAL STAGE', W / 2, H * .3, W < 260 ? 2 : 3); spr('victor_side' + (1 + F(T / 7) % 4), W / 2 + 10, H * .3 + 92); pack(W / 2 - 1, H * .3 + 83, false); text('The Secret Santa line-up', W / 2, H * .3 + 102, '#c8b4e0', { c: 1 }); }
function winDraw() {
  const t = winS.t, tall = H > 250, k = W > 290 ? 4 : 3, ph = 30, py = H - ph - 5 - (tall ? 10 : 0); rays(W / 2, H * .45, 14, '#8e1c38', '#c83a48', .003);
  const nm = ST.people[ST.winner], y0 = tall ? R(H * .07) : 5, rowY = tall ? py - 8 : py + 3, by = tall ? rowY - 56 : py + 2;
  g.globalAlpha = .3; for (const q of [78, 62, 46]) for (let y = -q; y <= q; y++) { const w = R(Math.sqrt(q * q - y * y)); box(W / 2 - w, by - 60 + y, w * 2, 1, '#ffd65a'); } g.globalAlpha = 1;
  const others = ST.lineup.filter(i => i !== ST.winner), hop = i => calm ? 0 : Math.abs(Math.sin(T * .1 + i * .7)) * 7;
  const rg = Math.min(34, (W - 40) / 6); if (tall) { others.forEach((id, i) => spr(id + '_cheer', W / 2 + (i < 3 ? i - 3 : i - 2) * rg, rowY - hop(i))); }
  else { const g2 = Math.min(34, (W / 2 - 56) / 3); others.forEach((id, i) => { const l = i < 3; spr(id + '_cheer', l ? W / 2 - 62 - (i + .35) * g2 : W / 2 + 62 + (i - 3 + .35) * g2, rowY - 10 - hop(i)); }); }
  spr(nm === 0 ? '' : ST.winner + (T % 100 < 60 ? '_happy' : '_bust'), W / 2, by + (1 - back(clamp(t * 1.4, 0, 1))) * 130 - (calm ? 0 : Math.abs(Math.sin(T * .08)) * 3));
  const vx = tall ? W / 2 : W / 2 - 54, vy = rowY; pack(vx, vy - 12 - hop(9), false); spr('victor_heart', vx, vy - hop(9));
  text("VICTOR'S SECRET SANTA IS", W / 2, y0, '#ffe9a0', { c: 1 }); const z = clamp(t * 2, 0, 1); big(nm.name.toUpperCase() + '!', W / 2, y0 + 10 + Math.sin(T * .07) * 1.5, k, { z: z < 1 ? back(z) : 1 });
  drawParts(true);
  if (winS.msg >= 0) { const w = Math.min(W - 12, 280), x = (W - w) / 2; panel(x, py, w, ph); if (winS.end) { text('YOU WIN! THE END.', W / 2, py + 6, '#ffd65a', { c: 1 }); text(`${guesses} ${guesses === 1 ? 'guess' : 'guesses'}, ${count} cookies.` + (T % 60 < 42 ? ` ${isTouch() ? 'Tap' : 'ENTER'}: again` : ''), W / 2 - (T % 60 < 42 ? 0 : tw(` ${isTouch() ? 'Tap' : 'ENTER'}: again`) / 2), py + 17, '#fff', { c: 1 }); } else { const l = wrap(ST.thanks[winS.msg], w - 22), q = winS.n * 1.2; let n = F(q); l.forEach((s, i) => { text(s.slice(0, Math.max(0, n)), W / 2 - tw(s) / 2, py + (l.length > 1 ? 6 : 11) + i * 11); n -= s.length; }); } }
}
function titleDraw() {
  const cx = T * .35; backdrop('night', cx); snow(cx); ground(cx, true); snow(cx, true); bulbs(-6, W / 2, 2, 12); bulbs(W / 2, W + 6, 2, 12);
  const k = W > 270 ? 3 : 2, y = R(Math.max(18, GY * .16)); const [a, b, c] = ST.title; big(a, W / 2, y, 2, { top: [255, 255, 255], bot: [180, 214, 255] }); big(b, W / 2, y + 20, k, { top: [255, 190, 170], bot: [222, 34, 52] }); big(c, W / 2, y + 22 + k * 8 + 2, 2);
  rim('victor_side' + (1 + F(T / 8) % 4), W / 2 + 2, GY + 1);
  if (T % 60 < 42) text(isTouch() ? 'TAP TO START' : 'PRESS ENTER', W / 2, GY + 14, '#fff', { c: 1 });
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  if (scene === 'title' || scene === 'titleout') titleDraw(); else if (scene === 'world') world(); else if (scene === 'item') itemScene(); else if (scene === 'reveal') revealScene(); else if (scene === 'card') cardScene(); else if (scene === 'win') winDraw();
  dialog();
  if (irisR >= 0 && scene !== 'card') { const [x, y] = scene === 'titleout' || !irisAt ? [W / 2, GY - 24] : irisAt(); iris(x, y, irisR); }
  if (flash > 0) { g.globalAlpha = flash * (calm ? .5 : .95); box(0, 0, W, H, '#fff8e8'); g.globalAlpha = 1; }
}

/* ---------- go ---------- */
let last = 0, acc = 0;
function frame(t) { acc = Math.min(acc + t - last, 100); last = t; while (acc >= 16.6) { acc -= 16.6; update(); } draw(); requestAnimationFrame(frame); }
if (matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && Math.min(innerWidth, innerHeight) < 500)) document.body.classList.add('touch');
addEventListener('resize', resize); new ResizeObserver(resize).observe(stageEl); resize();
sheet.onload = () => {
  stage1(); title();
  if (['localhost', '127.0.0.1', ''].includes(location.hostname)) { // shortcuts, only when played locally
    const h = location.hash; if (h === '#chest') { stage1(); pl.x = CHEST - 120; moved = 999; } if (h === '#final') stage2(); if (h === '#win') { stage2(); run(winScene(santas.find(s => s.id === ST.winner))); }
    window.SANTA = { pl, hit, held, taps: (x, y) => taps.push([x, y]), step(n) { for (let i = 0; i < n; i++) update(); draw(); }, get s() { return { scene, stage, dlg, busy: !!script, count, guesses, W, H, S, near, rv, winS, gate: fx1.gate, toast }; }, freeze() { frame = () => {}; } };
  }
  requestAnimationFrame(t => { last = t; frame(t); });
};
})();

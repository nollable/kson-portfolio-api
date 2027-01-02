// Allt som ritas en gång och återanvänds: skogslager, marktexturer, hojar och förare.
import { min, max, abs, sin, cos, PI, floor, ceil, round, sqrt, atan2, hypot, clamp, mix, rng, hex, rgb, mixc, BAY } from './util.js'
import { SPRITES } from './sprites.js'
import { pose } from './physics.js'

export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g] }

/* ---------- Ljus ---------- */
export const light = { L: {}, night: 0, t: 0 }
let memo = new Map(), puffs = {}
/** Färgen som den ser ut i ljuset just nu. */
export const sh = c => { let v = memo.get(c); if (!v) { const a = hex(c); memo.set(c, v = rgb(a.map((q, i) => q * light.L.amb[i] / 255))) } return v }

/* ---------- Former ---------- */
export function poly(g, p, c) { g.fillStyle = c; let a = 1e9, b = -1e9; for (const q of p) { a = min(a, q[1]); b = max(b, q[1]) } for (let y = floor(a); y <= b; y++) { const yy = y + .5; let l = 1e9, r = -1e9; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; if ((u[1] <= yy) !== (v[1] <= yy)) { const x = u[0] + (yy - u[1]) / (v[1] - u[1]) * (v[0] - u[0]); l = min(l, x); r = max(r, x) } } if (r >= l) { const q = round(l); g.fillRect(q, y, max(1, round(r) - q), 1) } } }
export function disc(g, p, r, c) { g.fillStyle = c; const x0 = round(p[0] - .5), y0 = round(p[1] - .5), q = ceil(r); for (let y = -q; y <= q; y++) { const w = r * r - y * y; if (w < 0) continue; const k = floor(sqrt(w)); g.fillRect(x0 - k, y0 + y, k * 2 + 1, 1) } }
export function limb(g, a, b, w, c, w2 = w) { const dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1, nx = -dy / d / 2, ny = dx / d / 2; poly(g, [[a[0] + nx * w, a[1] + ny * w], [b[0] + nx * w2, b[1] + ny * w2], [b[0] - nx * w2, b[1] - ny * w2], [a[0] - nx * w, a[1] - ny * w]], c); disc(g, a, w / 2, c); disc(g, b, w2 / 2, c) }

/* ---------- Lagren bakom banan. Ritas som färgnummer och färgas om när ljuset ändras.
   1 grund, 2 ljus, 3 mörk, 4 fönster, 5 accent, 6 nästan vit, 7 blek ---------- */
export const SW = 1280
const strip = (h, f) => { const a = new Uint8Array(SW * h), set = (x, y, v) => { x = ((x | 0) % SW + SW) % SW; y |= 0; if (y >= 0 && y < h) a[y * SW + x] = v }; f(set); const [c, g] = mk(SW, h); return { a, h, c, g } }
const noise = (r, n) => { const p = Array.from({ length: n }, () => r()); return x => { x = ((x % n) + n) % n; const i = floor(x), t = x - i; return mix(p[i], p[(i + 1) % n], t * t * (3 - 2 * t)) } }
const box = (set, x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, typeof v === 'function' ? v(i, j) : v) }
function spruce(set, x, base, h, r, snow) {
  const w = h * .22, tier = max(5, h / 9 | 0)
  for (let y = 0; y < h; y++) { const t = y / h, br = (y % tier) / tier, hw = max(.5, w * t * (.5 + .65 * br) + (r() - .5) * 2.4); for (let i = -hw; i <= hw; i++) set(x + i, base - h + y, snow && br > .62 && i < hw * .75 && r() < .85 ? 6 : i < -hw * .3 && br > .3 ? (r() < .7 ? 2 : 1) : i > hw * .25 ? (r() < .85 ? 3 : 1) : r() < .16 ? 3 : 1) }
  box(set, x - (h > 60 ? 1 : 0), base, h > 60 ? 3 : 1, h * .06 + 3, 3)
}
function birch(set, x, base, h, r) {
  for (let y = 0; y < h * .92; y++) if (y < h * .45 || r() < .6) { const q = h * .012 * (1 - y / h) + 2; for (let i = -q; i <= q; i++) set(x + i + sin(y / 40) * 2, base - y, i > q * .4 ? 3 : (y % 11 < 2 && r() < .6) ? 3 : 7) }
  for (let k = 0; k < 64; k++) { const t = r(), cx = x + (r() - .5) * h * .46 * sin(PI * min(1, t * .8 + .2)), cy = base - h * (.36 + t * .66), q = 3 + r() * h * .045; for (let j = -q; j < q; j++) for (let i = -q; i < q; i++) if (i * i + j * j < q * q && r() < .7) set(cx + i, cy + j, i + j < -q * .3 ? 2 : i + j > q * .5 ? 3 : 1) }
}
function cabin(set, x, y, snow) {
  box(set, x, y - 30, 56, 31, (i, j) => j % 5 === 0 ? 3 : 5); for (let j = 0; j < 20; j++) box(set, x - 6 + j, y - 31 - j, 68 - j * 2, 1, j > 17 || snow && j < 19 ? 6 : 3)
  for (const wx of [7, 38]) { box(set, x + wx - 1, y - 21, 13, 13, 6); box(set, x + wx, y - 20, 11, 11, (i, j) => i === 5 || j === 5 ? 6 : 4) }
  box(set, x + 23, y - 18, 10, 19, 3); box(set, x + 24, y - 17, 8, 18, 6); box(set, x, y - 30, 2, 31, 6); box(set, x + 54, y - 30, 2, 31, 6); box(set, x + 40, y - 60, 8, 17, 3); if (snow) box(set, x + 39, y - 62, 10, 3, 6)
}
function house(set, x, base, w, h, r, big) {
  box(set, x, base - h, w, h + 40, (i, j) => i < 2 ? 2 : i > w - 4 ? 3 : 1); box(set, x - 1, base - h - 2, w + 2, 3, 3)
  const cw = big ? 11 : 8, ch = big ? 15 : 10; for (let j = 7; j < h - 10; j += ch) for (let i = 6; i < w - cw + 2; i += cw) { const on = r() < .42; box(set, x + i, base - h + j, cw - 5, ch - 7, on ? 4 : 3) }
  if (r() < .5) { const q = x + w * .3 | 0; box(set, q, base - h - 12, 1, 12, 3); box(set, q - 3, base - h - 9, 7, 1, 3) }
}
function neon(set, x, y, w, h) { box(set, x, y, w, h, 3); box(set, x + 1, y + 1, w - 2, h - 2, (i, j) => i === 0 || j === 0 || i === w - 3 || j === h - 3 || ((i >> 1) % 3 && j > 3 && j < h - 6) ? 5 : 3) }
const ground = (set, h, g, v = 2, d = 3) => { for (let x = 0; x < SW; x++) { const t = g(x); for (let y = 0; y < t; y++) set(x, h - 1 - y, y > t - d ? v : 1) } }

const cloud = (r, q0) => strip(140, set => { const n = noise(r, 20), m = noise(r, 64), v = noise(r, 16); for (let y = 0; y < 140; y++) for (let x = 0; x < SW; x++) { const q = n(x / 64 + y * .055) * .6 + m(x / 20) * .16 + v(y / 10) * .5 - abs(y - 70) / 180; if (q > q0 + BAY[(y & 3) * 4 + (x & 3)] * .1) set(x, y, q > q0 + .18 ? 2 : 1) } })
function peaks(r, amp, snow, rough) { return strip(200, set => { const n = noise(r, 8), m = noise(r, 40), q = noise(r, 160), w = noise(r, 430); const f = x => amp * n(x / 160) + 30 * m(x / 32) + 9 * q(x / 8) * rough; for (let x = 0; x < SW; x++) { const t = f(x), up = f(x + 5) - t; for (let y = 0; y < t; y++) { const d = t - y; set(x, 199 - y, t > snow && d < (t - snow) * .5 + 12 * q(x / 6) + 5 * w(x / 3) ? (up > -1 ? 6 : 7) : up > .5 - d * .012 ? 2 : (x + y) % 9 === 0 ? 3 : 1) } } }) }

const LAYERS = {
  skog(r) { return {
    far: peaks(r, 104, 92, 1),
    ridge: strip(120, set => { const n = noise(r, 10), g = x => 28 + 44 * n(x / 128); ground(set, 120, g, 1); for (let x = 0; x < SW; x += 3 + r() * 5) spruce(set, x, 124 - g(x), 14 + r() * 16, r) }),
    mid: strip(192, set => { const n = noise(r, 8), g = x => 20 + 28 * n(x / 160); ground(set, 192, g, 2, 4); for (let x = 0; x < SW; x += 9 + r() * 24) { if (x > 600 && x < 745) continue; spruce(set, x, 194 - g(x), 46 + r() * 70, r) } cabin(set, 644, 194 - g(670) | 0) }),
    near: strip(340, set => { const n = noise(r, 12), g = x => 32 + 28 * n(x / 106.67); ground(set, 340, g, 2, 5); for (let x = 0; x < SW; x += 28 + r() * 76) { if (x > 840 && x < 1000) continue; r() < .22 ? birch(set, x, 342 - g(x), 108 + r() * 80, r) : spruce(set, x, 342 - g(x), 108 + r() * 168, r) } }),
    cloud: cloud(r, .66) } },
  grus(r) { return {
    far: strip(200, set => { const n = noise(r, 8), m = noise(r, 64); for (let x = 0; x < SW; x++) { const q = n(x / 160), t = 30 + floor(q * 4) * 22 + (q * 4 % 1) ** 3 * 22 + 5 * m(x / 20); for (let y = 0; y < t; y++) set(x, 199 - y, y > t - 4 ? 2 : (y / 7 + m(x / 20) * 2 | 0) % 3 === 0 ? 3 : 1) } }),
    ridge: strip(120, set => { const n = noise(r, 10), g = x => 30 + 46 * n(x / 128); ground(set, 120, g, 2); for (let x = 0; x < SW; x += 9 + r() * 40) spruce(set, x, 123 - g(x), 12 + r() * 13, r) }),
    mid: strip(192, set => { const n = noise(r, 6), m = noise(r, 80); for (let x = 0; x < SW; x++) { const q = n(x / 213.4) * 3.2 + .7, t = (floor(q) + min(1, (q % 1) * 5)) * 32 + 4 * m(x / 16); for (let y = 0; y < t; y++) { const s = y % 32; set(x, 191 - y, s > 28 || y > t - 3 ? 2 : s < 3 ? 3 : (x * 3 + (m(x / 16) * 9 | 0)) % 13 < 2 ? 3 : 1) } }
      const X = 560, Y = 150; box(set, X, Y + 14, 52, 10, (i, j) => (i + 2 >> 2) % 2 && j > 2 && j < 8 ? 7 : 3); box(set, X + 4, Y - 6, 44, 20, (i, j) => j < 2 ? 2 : 5); box(set, X + 30, Y - 20, 17, 15, (i, j) => i < 2 || j < 2 ? 5 : 4); for (let i = 0; i < 44; i++) box(set, X + 4 - i, Y - 6 - i * .8, 7, 6, 5); for (let i = 0; i < 34; i++) box(set, X - 42 - i * .35, Y - 42 + i * 1.5, 5, 4, 5); box(set, X - 66, Y + 6, 18, 12, (i, j) => j > 9 && i % 5 > 2 ? 0 : 3) }),
    near: strip(340, set => { const n = noise(r, 10), m = noise(r, 90), g = x => 34 + 60 * n(x / 128) ** 1.6 + 4 * m(x / 14.3); for (let x = 0; x < SW; x++) { const t = g(x); for (let y = 0; y < t; y++) set(x, 339 - y, y > t - 4 ? 2 : r() < .05 ? 3 : r() < .03 ? 2 : 1) } for (let x = 40; x < SW; x += 130 + r() * 190) for (let k = 0; k < 1 + r() * 2; k++) spruce(set, x + k * 26, 343 - g(x + k * 26), 70 + r() * 90, r) }),
    cloud: cloud(r, .76) } },
  fjall(r) { return {
    far: peaks(r, 150, 44, 1.3),
    ridge: strip(120, set => { const n = noise(r, 8), g = x => 30 + 62 * n(x / 160); ground(set, 120, g, 6, 9); for (let x = 0; x < SW; x += 6 + r() * 26) spruce(set, x, 123 - g(x), 10 + r() * 12, r, 1) }),
    mid: strip(192, set => { const n = noise(r, 8), g = x => 22 + 40 * n(x / 160); ground(set, 192, g, 6, 11); for (let x = 0; x < SW; x += 14 + r() * 44) { if (x > 600 && x < 745) continue; spruce(set, x, 192 - g(x), 36 + r() * 54, r, 1) } cabin(set, 644, 194 - g(670) | 0, 1) }),
    near: strip(340, set => { const n = noise(r, 10), g = x => 30 + 40 * n(x / 128); ground(set, 340, g, 6, 13); for (let x = 0; x < SW; x += 50 + r() * 130) spruce(set, x, 341 - g(x), 80 + r() * 130, r, 1) }),
    cloud: cloud(r, .7) } },
  stad(r) { return {
    far: strip(200, set => { for (let x = 0; x < SW;) { const w = 18 + r() * 34 | 0; house(set, x, 200, w, 36 + r() ** 2 * 130, r); x += w + r() * 8 | 0 } }),
    ridge: strip(120, set => { for (let x = 0; x < SW;) { const w = 26 + r() * 44 | 0; house(set, x, 120, w, 30 + r() * 62, r); x += w + r() * 14 | 0 } }),
    mid: strip(192, set => { for (let x = 0, i = 0; x < SW - 40; i++) { const w = min(SW - x, 70 + r() * 70 | 0), h = 66 + r() * 84 | 0; house(set, x, 192, w, h, r, 1); if (i % 2) r() < .5 ? neon(set, x + 8, 192 - h + 20, 15, 44) : neon(set, x + w * .25 | 0, 192 - h - 22, 46, 17); x += w + r() * 20 | 0 } }),
    near: strip(340, set => { box(set, 0, 300, SW, 40, (i, j) => j < 3 ? 2 : j % 9 === 0 || (i + (j / 9 | 0) * 7) % 16 === 0 ? 3 : 1); for (let x = 30; x < SW; x += 150 + r() * 130) birch(set, x, 302, 84 + r() * 50, r); for (const x of [420, 1030]) { box(set, x, 244, 104, 58, (i, j) => j < 3 ? 2 : 1); box(set, x + 6, 262, 62, 26, (i) => i % 21 < 2 ? 3 : 4); box(set, x + 76, 262, 18, 40, 3); box(set, x - 4, 246, 112, 9, (i, j) => (i >> 3) % 2 ? 5 : 6); neon(set, x + 20, 222, 62, 19) } }),
    cloud: cloud(r, .72) } },
  mane(r) { return {
    far: strip(200, set => { const n = noise(r, 9), m = noise(r, 50); for (let x = 0; x < SW; x++) { const g = y => 26 + 74 * n(y / 142.2) ** 2 + 12 * m(y / 25.6), t = g(x), up = g(x + 5) - t; for (let y = 0; y < t; y++) set(x, 199 - y, up > .6 ? 2 : up < -1 ? 3 : 1) } }),
    ridge: strip(120, set => { const n = noise(r, 12), g = x => 24 + 40 * n(x / 106.67); ground(set, 120, g, 2); for (let k = 0; k < 26; k++) { const x = r() * SW, y = 120 - r() * 26, q = 7 + r() * 16; for (let i = -q; i < q; i++) { const e = sqrt(1 - i * i / q / q) * q * .25; set(x + i, y - e, 3); set(x + i, y + e, 2); for (let j = -e + 1; j < e; j++) set(x + i, y + j, j < 0 ? 3 : 1) } } }),
    mid: strip(192, set => { const n = noise(r, 10), g = x => 18 + 42 * n(x / 128); ground(set, 192, g, 2, 4);
      const X = 640, Y = 190 - g(664) | 0; for (const i of [-12, 52]) for (let k = 0; k < 26; k++) box(set, X + i + (i < 0 ? k * .6 : -k * .6), Y - k, 3, 1, 7); box(set, X, Y - 32, 44, 17, (i, j) => (i * 3 + j * 5) % 11 < 2 ? 2 : 5); box(set, X + 7, Y - 55, 30, 24, (i, j) => i < 3 ? 6 : i > 25 ? 3 : 7); box(set, X + 12, Y - 49, 9, 9, 4); box(set, X + 21, Y - 66, 1, 11, 7); box(set, X + 16, Y - 67, 12, 2, 6) }),
    near: strip(340, set => { const n = noise(r, 14), m = noise(r, 120), g = x => 26 + 46 * n(x / 91.43) + 5 * m(x / 10.67); for (let x = 0; x < SW; x++) { const t = g(x), up = g(x + 4) - t; for (let y = 0; y < t; y++) set(x, 339 - y, y > t - 4 ? 2 : up < -1 && y > t - 20 ? 3 : r() < .03 ? 3 : 1) } }),
    cloud: strip(2, () => {}) } },
}
LAYERS.arena = r => ({ ...LAYERS.skog(r), near: strip(340, set => {
  box(set, 0, 306, SW, 34, (i, j) => j < 3 ? 2 : j < 16 ? (i >> 5) % 4 === 1 ? 5 : (i >> 5) % 4 === 3 ? 6 : 3 : 1)
  for (const X of [60, 700]) { const W = 470; for (let k = 0; k < 9; k++) { const y = 292 - k * 15, x = X + k * 5, w = W - k * 10; box(set, x, y, w, 15, (i, j) => j > 12 ? 2 : 3); for (let i = 5; i < w - 8; i += 9) if (r() < .86) { const c = [2, 5, 6, 7, 1][r() * 5 | 0], j = r() * 3 | 0; box(set, x + i, y + 4 + j, 6, 8 - j, c); box(set, x + i + 1, y + j, 4, 4, 7); if (r() < .16) { box(set, x + i - 1, y - 5 + j, 2, 9, c); box(set, x + i + 5, y - 5 + j, 2, 9, c) } } } box(set, X + 30, 152, W - 60, 7, 3); box(set, X + 30, 152, W - 60, 2, 2); for (const q of [44, W / 2, W - 48]) box(set, X + q, 158, 3, 26, 3) }
  for (const x of [26, 620, 1232]) { box(set, x, 70, 5, 240, i => i < 2 ? 2 : 3); box(set, x - 24, 46, 54, 30, (i, j) => i % 11 < 2 || j % 10 < 2 ? 3 : 4) }
}) })
const ACCENT = { arena: '#e2533f', skog: '#a8392f', grus: '#e8a526', fjall: '#a8392f', stad: '#ff4f9a', mane: '#d9a84a' }, sets = {}
export const layersOf = th => sets[th] ||= LAYERS[th](rng(99))

/* ---------- Marken: fyra nyanser uppifrån och ned ---------- */
const TH = 300, TW = 512, GROUND = [
  ['#a8703f', '#8a5832', '#6d4329', '#4f3123'], ['#5f4431', '#4b3527', '#3b2a21', '#2b1f1b'], ['#a39a90', '#857c75', '#6a5347', '#4f3b31'], ['#4b4d5c', '#3f404e', '#5a4a44', '#3d322f'],
  ['#f2f7fd', '#d3e0f0', '#a9bcd6', '#7c8fae'], ['#bfe3f2', '#93c6e0', '#6c9fc4', '#4f7ca3'], ['#b9bac2', '#97989f', '#77787f', '#55565e'], ['#c6a57c', '#aa8660', '#85664a', '#5f4836']]
export const LIP = ['#d9a066', '#7d5c44', '#cfc8bd', '#7a7c8c', '#ffffff', '#eefaff', '#dfe0e8', '#ead0a4']
const tex = {}
export const texOf = t => tex[t] ||= (() => {
  const r = rng(5 + t), [c, g] = mk(TW, TH), base = GROUND[t].map(hex), d = new Uint8ClampedArray(TW * TH * 4), n = noise(r, 32), n2 = noise(r, 64), hard = t === 3
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    let q = hard ? (y < 22 ? (r() < .5 ? 0 : 1) : 2 + (y - 22) / 60 + n(x / 16) * .6) : y / 46 + n(x / 16 + y * .015) * .9 + n2(x / 8) * .3 + BAY[(y & 3) * 4 + (x & 3)] * .55 - .6
    const i = clamp(floor(q), 0, 3); let k = r() < .06 ? 1.13 : r() < .06 ? .85 : 1
    if (t === 5 && (x * 2 + y * 3) % 61 < 2) k = 1.25
    if (!hard && !n && 0) k = 1
    if (y > 140) k *= max(.1, 1 - (y - 140) / 150); for (let j = 0; j < 3; j++) d[(y * TW + x) * 4 + j] = base[i][j] * k; d[(y * TW + x) * 4 + 3] = 255 }
  const st = { 2: 420, 7: 380, 3: 90, 5: 30, 4: 40 }[t] ?? 130, sc = t === 4 || t === 5 ? [168, 184, 210] : t === 6 ? [150, 151, 160] : [128, 118, 112]
  for (let s = 0; s < st; s++) { const cx = r() * TW | 0, cy = ((t === 2 || t === 7 ? r() ** 2 : r()) * (TH - 50) + (hard ? 40 : 10)) | 0, q = 1.5 + r() * (t === 2 ? 5 : t === 7 ? 3.4 : 6.5), f = .8 + r() * .4
    for (let j = -q | 0; j <= q; j++) for (let i = -q * 1.4 | 0; i <= q * 1.4; i++) if (i * i / 2 + j * j <= q * q && cy + j < TH) { const o = ((cy + j) * TW + ((cx + i + TW) % TW)) * 4, l = f * (i + j < -q * .5 ? 1.4 : i + j > q * .7 ? .55 : 1) * (cy > 140 ? max(.1, 1 - (cy - 140) / 150) : 1); for (let e = 0; e < 3; e++) d[o + e] = sc[e] * l } }
  return { d, c, g }
})()

/* ---------- Ljuset ändras: färga om ett lager i taget så att bilden inte hackar ---------- */
let jobs = [], bucket = '', gen = 0
export const lightGen = () => gen
export function relight(theme, keys, t, used, now) {
  const b = theme + round(t * 30); if (b !== bucket) {
    bucket = b; t = round(t * 30) / 30; let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++
    const A = keys[i], B = keys[i + 1], q = clamp((t - A.t) / (B.t - A.t), 0, 1), L = {}
    for (const n in A) if (n !== 't') L[n] = mixc(A[n], B[n], q)
    light.L = L; light.t = t; light.night = theme === 'mane' ? .35 : theme === 'grus' ? 0 : theme === 'stad' || theme === 'arena' ? clamp((t + .1) / .4, 0, 1) : clamp((t - .55) / .35, 0, 1); memo = new Map(); puffs = {}
    const lay = layersOf(theme), win = mixc(L.mids, [255, 214, 110], theme === 'grus' ? .25 : clamp(t * 2.2, theme === 'stad' || theme === 'arena' ? .9 : .15, 1)), dim = a => a.map((v, j) => v * L.amb[j] / 255)
    const acc = theme === 'stad' ? () => hex(ACCENT.stad) : c => mixc(dim(hex(ACCENT[theme])), c, .3), snow = theme === 'fjall'
    const paint = (s, c, lit, dk) => () => { const p = [null, c, mixc(c, L.hor, lit), mixc(c, [8, 6, 24], dk), mixc(win, c, s === lay.mid || s === lay.near ? 0 : .45), acc(c), mixc(c, dim([255, 252, 246]), snow ? .8 : .5), mixc(c, dim([240, 235, 225]), .5)], im = s.g.createImageData(SW, s.h), d = new Uint32Array(im.data.buffer), u = p.map(z => z ? 0xff000000 | (z[2] & 255) << 16 | (z[1] & 255) << 8 | (z[0] & 255) : 0); for (let k = 0; k < d.length; k++) d[k] = u[s.a[k]]; s.g.putImageData(im, 0, 0) }
    jobs = [() => { for (const k of used) { const T = texOf(k), im = T.g.createImageData(TW, TH), a = L.amb.map(v => v / 255), d = im.data, s = T.d; for (let k = 0; k < d.length; k += 4) { d[k] = s[k] * a[0]; d[k + 1] = s[k + 1] * a[1]; d[k + 2] = s[k + 2] * a[2]; d[k + 3] = 255 } T.g.putImageData(im, 0, 0) } gen++ }, paint(lay.far, L.far, .35, .12), paint(lay.ridge, L.ridge, .22, .15), paint(lay.mid, L.mids, .26, .28), paint(lay.near, L.near, .2, .4), paint(lay.cloud, L.cl, .5, 0)]
  }
  do jobs.shift()?.(); while (now && jobs.length)
}
export const forceLight = () => { bucket = '' }

export function puffImg(t, r, l) { const k = t + '_' + r + '_' + l; if (puffs[k]) return puffs[k]; const [c, g] = mk(r * 2 + 1, r * 2 + 1), col = ['#c79a6c', '#9a9aa6', '#f2f2f5', '#c9cad4'][t], a = sh(col), b = sh('#' + hex(col).map(v => min(255, v * 1.2) | 0).map(v => v.toString(16).padStart(2, '0')).join('')); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = sqrt(x * x + y * y) / r; if (d < 1 && BAY[((y + 32) & 3) * 4 + ((x + 32) & 3)] < (1.15 - d * .7) * l / 4) { g.fillStyle = x + y < -r * .3 ? b : a; g.fillRect(x + r, y + r, 1, 1) } } return puffs[k] = c }

/* ---------- Hojarna ---------- */
function unpack(q) { const [c, g] = mk(q.w, q.h), im = g.createImageData(q.w, q.h), pal = q.p.split(' ').map(h => hex('#' + h)), r = q.d.split(' ').map(Number); let o = 0; for (let i = 0; i < r.length; i += 2) for (let n = r[i]; n--; o += 4) if (r[i + 1]) { im.data.set(pal[r[i + 1] - 1], o); im.data[o + 3] = 255 } g.putImageData(im, 0, 0); return c }
/** Gör bilden dubbelt så stor med släta kanter (EPX), så att den tål att vridas. */
function epx(c) { const w = c.width, h = c.height, s = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), [o, g] = mk(w * 2, h * 2), im = g.createImageData(w * 2, h * 2), d = new Uint32Array(im.data.buffer), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : s[y * w + x]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), i = y * 2 * w * 2 + x * 2; d[i] = C === A && C !== D && A !== B ? A : P; d[i + 1] = A === B && A !== C && B !== D ? B : P; d[i + w * 2] = D === C && D !== B && C !== A ? C : P; d[i + w * 2 + 1] = B === D && B !== A && D !== C ? D : P } g.putImageData(im, 0, 0); return o }
/** Hjulet i hög fart: ekrarna flyter ihop till en ring per avstånd från navet. */
function spin(c) { const g0 = c.getContext('2d'), n = c.width, d = g0.getImageData(0, 0, n, n).data, R = []; const m = n / 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = hypot(x + .5 - m, y + .5 - m) | 0, o = (y * n + x) * 4, e = R[q] ||= [0, 0, 0, 0, 0]; if (d[o + 3]) { e[0] += d[o]; e[1] += d[o + 1]; e[2] += d[o + 2]; e[3]++ } e[4]++ } const [o, g] = mk(n, n), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const e = R[hypot(x + .5 - m, y + .5 - m) | 0], k = (y * n + x) * 4; if (e?.[3]) { for (let j = 0; j < 3; j++) im.data[k + j] = e[j] / e[3]; im.data[k + 3] = min(255, e[3] / e[4] * 300) } } g.putImageData(im, 0, 0); return o }
export const IMG = {}
export function loadBikes() {
  for (const k in SPRITES) { const S = SPRITES[k], body = unpack(S.body), w = []; for (const q of S.wheels) { const c = unpack(q.img); w.push({ still: epx(epx(c)), fast: spin(epx(epx(c))), c }) }
    const [full, g] = mk(120, 64); S.wheels.forEach((q, i) => g.drawImage(w[i].c, q.x - 20, q.y - 20)); g.drawImage(body, 0, 0); IMG[k] = { body: epx(epx(body)), w, full } }
}

export const GEAR = {
  you: { a: '#ff4a2a', d: '#b52a1c', j: '#fff3dc', j2: '#ff4a2a', t: '#2c3350', h: '#ff4a2a', v: '#fff3dc' },
  riv: { a: '#2f7fe0', d: '#1b4f9c', j: '#ffd23e', j2: '#2f7fe0', t: '#e8ecf5', h: '#2f7fe0', v: '#ffd23e' } }
const BS = 232, [bc, bg] = mk(BS, BS), [oc, og] = mk(BS, BS)
function rider(g, J, p, back) {
  const [hd, sl, hip, kn, ft, el, ha] = J
  if (back) { const o = q => [q[0] + 3, q[1] - 1]; limb(g, o(hip), o(kn), 7, '#1d2136', 6); limb(g, o(kn), o(ft), 5.5, '#1a1822'); limb(g, o(sl), o(el), 5, p.d); limb(g, o(el), o(ha), 4.2, p.d); return }
  const off = (q, x, y) => [q[0] + x, q[1] + y]
  limb(g, hip, kn, 9, p.t, 7); limb(g, off(hip, -1, -2), off(kn, 0, -2), 2, '#47507a', 1.4)
  const fx = ft[0] - kn[0], fy = ft[1] - kn[1], fd = hypot(fx, fy) || 1, nx = fy / fd, ny = -fx / fd
  limb(g, kn, ft, 7, '#ece8e2', 6); limb(g, off(kn, 1.5, 2), off(ft, 1.5, -2), 1.6, p.a); limb(g, ft, [ft[0] + max(.5, nx) * 7, ft[1] + ny * 7 + 1], 4.6, '#2a2630'); disc(g, kn, 3.4, p.a)
  limb(g, hip, sl, 10.5, p.j, 14); const m = [(hip[0] + sl[0]) / 2, (hip[1] + sl[1]) / 2]; limb(g, m, hip, 9, p.j2, 9); limb(g, off(m, -2, 1), off(hip, -2, 0), 1.6, p.d)
  const ux = hd[0] - sl[0], uy = hd[1] - sl[1], u = hypot(ux, uy) || 1, X = -uy / u, Y = ux / u, T = (a, b) => [hd[0] + a * X - b * Y, hd[1] + a * Y + b * X]
  disc(g, hd, 8.3, p.h); poly(g, [T(0, 1), T(10, 1.6), T(10, 6.6), T(2, 8)], p.h); poly(g, [T(2.6, -3.4), T(8.8, -3.2), T(9, 2), T(2.6, 2)], '#25203a'); poly(g, [T(5, -2.8), T(8, -2.8), T(7.4, -.6), T(5, -.6)], '#8fd8ff')
  poly(g, [T(-2, -8.6), T(12.5, -7.6), T(12.5, -5.8), T(0, -5)], p.v); poly(g, [T(-7.4, -1.6), T(0, -1.6), T(0, .9), T(-7.4, .9)], p.v); poly(g, [T(6, 4), T(10, 3.8), T(10, 5), T(6, 5.2)], '#2a2630')
  limb(g, sl, el, 6.4, p.j, 5.4); limb(g, el, ha, 5, p.j2, 4.2); disc(g, ha, 2.4, '#2a2630')
}
function outline(g, x0, y0, tint) {
  if (tint) { og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, BS, BS); og.drawImage(bc, 0, 0); bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = 'multiply'; bg.fillStyle = rgb(light.L.amb); bg.fillRect(0, 0, BS, BS); bg.globalCompositeOperation = 'destination-in'; bg.drawImage(oc, 0, 0); bg.globalCompositeOperation = 'source-over' }
  og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, BS, BS); og.drawImage(bc, 0, 0); og.globalCompositeOperation = 'source-in'; og.fillStyle = rgb(mixc(light.L.near, [10, 6, 20], .6)); og.fillRect(0, 0, BS, BS)
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1]]) g.drawImage(oc, x0 + i, y0 + j)
  og.fillStyle = rgb(mixc(light.L.sun, light.L.hor, .4)); og.fillRect(0, 0, BS, BS); g.globalAlpha = .8; g.drawImage(oc, x0, y0 - 1); g.globalAlpha = 1; g.drawImage(bc, x0, y0)
}
/** x och y är tyngdpunkten i pixlar. */
export function drawBike(g, b, x, y, gear, al = 1, sil = null) {
  const s = b.s, I = IMG[s.bike.id], W = SPRITES[s.bike.id].wheels, x0 = floor(x) - BS / 2, y0 = floor(y) - BS / 2, fx = x - x0, fy = y - y0, ca = cos(b.a), sa = sin(b.a)
  const T = ([u, v]) => [fx + (u * ca - v * sa) * 2, fy + (u * sa + v * ca) * 2], lift = b.cr * .9
  bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = 'source-over'; bg.clearRect(0, 0, BS, BS)
  let J = null; if (!b.dead) { J = pose(b).map(q => T([q[0], q[1] - lift * .5])); rider(bg, J, gear, true) }
  for (let i = 0; i < 2; i++) { const E = (i ? s.ef : s.er) - b.comp[i], c = T([i ? s.half : -s.half, E]), fast = clamp((abs(b.ws) - 16) / 12, 0, 1); bg.save(); bg.translate(c[0], c[1]); bg.rotate(b.wa % (PI * 2)); if (fast < 1) { bg.globalAlpha = 1 - fast * .85; bg.drawImage(I.w[i].still, -20.5, -20.5, 41, 41) } bg.globalAlpha = fast; if (fast) bg.drawImage(I.w[i].fast, -20.5, -20.5, 41, 41); bg.restore() }
  bg.save(); bg.translate(fx, fy); bg.rotate(b.a); bg.drawImage(I.body, -s.cx, -s.cy - lift, 120, 64); bg.restore()
  if (J) rider(bg, J, gear, false)
  if (sil) { og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, BS, BS); og.drawImage(bc, 0, 0); og.globalCompositeOperation = 'source-in'; og.fillStyle = sil; og.fillRect(0, 0, BS, BS); g.globalAlpha = al; g.drawImage(oc, x0, y0); g.globalAlpha = 1; return }
  outline(g, x0, y0, true)
}
export function drawRag(g, b, ox, oy, gear) { const c = b.rag[2], x0 = floor(c.x * 2 - ox) - BS / 2, y0 = floor(c.y * 2 - oy) - BS / 2; bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = 'source-over'; bg.clearRect(0, 0, BS, BS); const J = b.rag.map(q => [q.x * 2 - ox - x0, q.y * 2 - oy - y0]); rider(bg, J, gear, true); rider(bg, J, gear, false); outline(g, x0, y0, true) }

/** Text i hela pixlar, utan suddiga kanter. */
const labels = {}
export function label(t, size, color) { const k = t + size + color; if (labels[k]) return labels[k]; const [c, g] = mk(t.length * size, size + 4); g.font = `${size}px "Jersey 15",monospace`; g.textBaseline = 'top'; g.fillStyle = color; g.fillText(t, 1, 1); const w = ceil(g.measureText(t).width) + 2, im = g.getImageData(0, 0, w, size + 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0; c.width = w; g.putImageData(im, 0, 0); return labels[k] = c }

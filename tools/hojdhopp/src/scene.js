// Ritar banan, pyntet och vädret. All placering räknas i pixlar: två per längdenhet i fysiken.
import { min, max, abs, sin, cos, PI, floor, ceil, round, random, sqrt, clamp, hex, rgb, mixc, BAY } from './util.js'
import { mk, sh, light, poly, disc, limb, layersOf, texOf, LIP, SW, puffImg, drawBike, drawRag, label, lightGen, GEAR } from './art.js'
import { world, ht } from './physics.js'

export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
export const view = { VW: 0, VH: 0, RW: 0, RH: 0, R: null, rg: null }
export const cam = { x: 200, y: 0, z: 1 }
export const fx = { shake: 0, clock: 0, foot: .5 }
let rg, RW, RH, skyC, skyGen = -1
export function resize(w, h) {
  const v = view; if (w > h) { v.VH = clamp(h / 2.1, 178, 250); v.VW = v.VH * w / h; if (v.VW > 470) { v.VW = 470; v.VH = v.VW * h / w } } else { v.VW = clamp(w / 1.75, 205, 300); v.VH = v.VW * h / w }
  RW = v.RW = ceil(v.VW * 2.72); RH = v.RH = ceil(v.VH * 2.72);[v.R, v.rg] = mk(RW, RH); rg = v.rg; skyGen = -1
}
const F = (c, x, y, w, h) => { rg.fillStyle = c; rg.fillRect(round(x), round(y), w, h) }

/* ---------- Partiklar ---------- */
export let parts = []
const SOIL = ['#8a5a35', '#4a3426', '#8d8780', '#6a6c7a', '#eef4fc', '#d6eef8', '#a9aab2', '#a8865f'], PUFF = [0, -1, 0, 1, 3, -1, 3, 0]
const room = () => parts.length < (calm ? 120 : 460)
export const clearParts = () => { parts = [] }
export function dirt(x, y, vx, vy, s = 0) { if (room() && s !== 3) parts.push({ k: 0, x, y, vx, vy, l: 1 + random(), c: SOIL[s], z: 1 + floor(random() * 3) }) }
export function puff(x, y, vx, vy, t) { if (room()) parts.push({ k: 1, x, y, vx, vy, l: 1, t, r: 4 + random() * 4, d: t === 1 ? 2.2 : 1.3 }) }
export function spark(x, y, vx) { if (room()) parts.push({ k: 2, x, y, vx: -vx * .2 + random() * 60 - 30, vy: -60 - random() * 80, l: .5, c: '#ffd76a', z: 2 }) }
export const dust = s => PUFF[s]
export function stepParts(dt) { for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 1) { p.vx *= 1 - 2 * dt; p.vy -= 6 * dt; p.r += 12 * dt; p.l -= p.d * dt } else { p.vy += world.G * dt; p.l -= dt * .9; const g = ht(p.x); if (p.y > g) { p.y = g; p.vy *= -.25; p.vx *= .5; p.l -= .15 } } } parts = parts.filter(p => p.l > 0) }
export function emit(b, u, dt) {
  if (b.dead) return; const s = b.s, ca = cos(b.a), sa = sin(b.a), wx = b.x - s.half * ca - s.er * sa, wy = ht(wx) - 1, sp = abs(b.vx), f = b.surf || 0
  if (b.touch & 1 && b.comp[0] > .5) { const q = (sp / 300 * .5 + b.slip * 1.6) * (u.gas ? 1 : .3) * (f === 1 || f === 4 ? 1.8 : 1); if (random() < q * dt * 80) dirt(wx - 5, wy - 2, b.vx * .35 - 60 - random() * 90, -30 - random() * 110, f); if (PUFF[f] >= 0 && world.rain < .3 && random() < (f === 3 ? b.slip * 30 : sp / 300 * 26) * dt) puff(wx - 6, wy - 2, b.vx * .25, -8, PUFF[f]) }
  const ex = b.x - (s.half + 1) * ca + 2 * sa, ey = b.y - (s.half + 1) * sa + 2 * ca
  if (u.gas && random() < dt * (s.bike.snd === 'tvatakt' ? 22 : 7)) puff(ex, ey, b.vx * .5 - 30, -8, 1)
  if (b.cook && random() < dt * 40) puff(b.x, b.y - 4, b.vx * .5, -40, 2)
  if (b.tb && random() < dt * 70) parts.push({ k: 2, x: ex, y: ey, vx: b.vx * .6 - 90 * ca, vy: -90 * sa + random() * 30 - 15, l: .22, c: random() < .5 ? '#ff8a3a' : '#ffe08a', z: 3 })
}

/* ---------- Marken ritas i bitar om 256 pixlar och sparas ---------- */
const CW = 256, chunks = new Map(); let budget = 0
export const clearChunks = () => chunks.clear()
world.touched = px => { const c = chunks.get(floor(px * 2 / CW)); if (c) c.dirty = 1 }
const GRASS = { arena: ['#6f8a48', '#4c6a3d', '#86a052'], skog: ['#6f9a48', '#4c7a3d', '#86ad52'], grus: ['#a99a4e', '#8a7c40', '#c2b162'], fjall: ['#dfeaf6', '#b9cce2', '#8a9a6a'], stad: null, mane: null }
function paintChunk(i, th) {
  let c = chunks.get(i); const { H, S } = world, n = H.length - 1, wx = k => min(n - 1, max(0, (i * CW + k) / 2))
  let a = 1e9, b = -1e9; for (let k = 0; k <= CW; k += 2) { const y = ht(wx(k)) * 2; a = min(a, y); b = max(b, y) }
  const top = floor(a) - 26, h = ceil(b - a) + 330
  if (!c || c.h < h) { const [cc, g] = mk(CW, h), [f, fg] = mk(CW, h); c = { c: cc, g, f, fg, h }; chunks.set(i, c) } else { c.g.clearRect(0, 0, CW, c.h); c.fg.clearRect(0, 0, CW, c.h) }
  c.top = top; c.dirty = 0; c.gen = lightGen(); c.at = fx.clock
  // Mjuka och hårda partier ligger som en skål ovanpå grunden, så att de inte slutar med en rak kant.
  const base = S[0], deep = w => { let e = 0; while (e < 40 && S[max(0, w - e)] !== base && S[min(n, w + e)] !== base) e++; return e }
  const g = c.g, gr = GRASS[th], put = (G, col, x, y, w, hh) => { G.fillStyle = sh(col); G.fillRect(x, y, w, hh) }
  for (let k = 0; k < CW; k++) {
    const X = i * CW + k, w = wx(k), s = S[w | 0], y = round(ht(w) * 2) - top, q = Math.imul(X, 7919) >>> 4, soft = s === 1 || s === 5 || s === 2
    if (gr) { const e = (q % 7) + 3 + (q % 23 === 0 ? 8 : 0) - (soft ? 3 : 0), col = soft && s === 1 ? '#4f5c38' : gr[q % 3 === 0 ? 2 : q % 5 < 3 ? 0 : 1]; if (e > 0) put(g, col, k, y - e, 1, e + 2) }
    g.drawImage(texOf(base).c, X & 511, 0, 1, 300, k, y, 1, 300); if (s !== base) { const e = round(min(78, deep(w | 0) * 2.6) + 5 * sin(X * .11) + 4 * sin(X * .043) + q % 4); if (e > 0) g.drawImage(texOf(s).c, X & 511, 0, 1, e, k, y, 1, e) }
    put(g, LIP[s], k, y, 1, 2); if (q % 3 === 0) put(g, LIP[s], k, y + 2, 1, 1)
    if (s === 3) { if ((X % 120 + 120) % 120 < 56) put(g, '#e9e2c8', k, y + 7, 1, 2); put(g, '#2c2d38', k, y + 20, 1, 2) }
    if (s === 4) put(g, '#ffffff', k, y - 2, 1, 4 + q % 3)
    if (s === 6 && q % 41 < 2) put(g, '#8a8b94', k, y + 4, 1, 3)
    if (gr && !soft && q % 11 === 0) { const e = 2 + q % 4; put(c.fg, gr[q % 2], k, y - e, 1, e + 3) }
  }
  return c
}
function ground(ox, oy, th) {
  const n = ceil((ox + RW) / CW), front = []; budget = 1
  for (let i = floor(ox / CW); i < n; i++) { let c = chunks.get(i); if (!c || c.gen !== lightGen()) c = paintChunk(i, th); else if (budget && c.dirty && fx.clock - c.at > .35) { budget--; c = paintChunk(i, th) } const x = i * CW - ox, y = c.top - oy; rg.drawImage(c.c, x, y); front.push([c.f, x, y]); if (y + c.h - 30 < RH) F(sh('#0b0707'), x, y + c.h - 40, CW, RH) }
  for (const k of chunks.keys()) if (k < floor(ox / CW) - 3 || k > n + 3) chunks.delete(k)
  return front
}

/* ---------- Pynt ---------- */
function drawDeco(d, ox, oy, P, theme) {
  const x = d.x * 2 - ox; if (x < -360 || x > RW + 300) return; const Y = w => ht(w) * 2 - oy, y = Y(d.x) - (d.t === 'tyres' || d.t === 'stump' || d.t === 'bin' ? 5 : 0), s = sh, ck = fx.clock
  switch (d.t) {
    case 'bush': case 'snowbush': { const n = 11 + d.s * 13 | 0, sn = d.t === 'snowbush', dry = theme === 'grus'; for (let i = -n; i <= n; i++) { const q = Math.imul(i * 7 + d.x, 7919) >>> 5, k = sqrt(1 - i * i / n / n) * n * .85 + q % 5; F(s(dry ? (i < 0 ? '#9a8f48' : '#756a36') : i < -n * .2 ? '#5d8a3f' : '#3e6a38'), x + i, y - k, 1, k + 6); if (q % 3 === 0) F(s(dry ? '#bfb05e' : '#86ad52'), x + i, y - k * .7, 1, 3); if (q % 4 === 0) F(s(dry ? '#5f562c' : '#2c5030'), x + i, y - k * .4, 1, 4); if (sn) F(s('#ffffff'), x + i, y - k - 2, 1, 5 + q % 4) } break }
    case 'rock': { const n = 6 + d.s * 11 | 0, g = { fjall: '#ffffff', skog: '#6f9a48' }[theme]; for (let i = -n; i <= n; i++) { const k = sqrt(max(0, n * n - i * i)) * .8 + ((i * 5 + d.x) % 4 === 0 ? 1 : 0); F(s(i < -n * .15 ? '#a7a3a6' : i > n * .5 ? '#5e5a66' : '#7d7982'), x + i, y - k, 1, k + 5); F(s(g && i > -n * .7 && i < n * .5 ? g : '#cbc6c4'), x + i, y - k, 1, g ? 3 : 2) } F(s('#5e5a66'), x - n * .3, y - n * .4, 1, n * .3); break }
    case 'stump': F(s('#6a4a35'), x - 8, y - 15, 17, 20); F(s('#8d6547'), x - 8, y - 15, 6, 20); F(s('#543a2b'), x + 1, y - 12, 1, 14); F(s('#543a2b'), x + 5, y - 9, 1, 10); F(s('#e0b986'), x - 8, y - 18, 17, 4); F(s('#b98a5a'), x - 4, y - 17, 9, 2); F(s('#e0b986'), x - 1, y - 17, 3, 1); if (theme === 'fjall') F(s('#ffffff'), x - 8, y - 21, 17, 4); break
    case 'tyres': for (let j = 0; j < 3; j++) { F(s('#26232e'), x - 11, y - 8 * (j + 1) + 3, 23, 7); F(s('#47424f'), x - 9, y - 8 * (j + 1) + 3, 19, 2); for (let i = -9; i < 11; i += 4) F(s('#14121a'), x + i, y - 8 * j - 3, 2, 2) } F(s(d.s > .5 ? '#ff5a36' : '#fff3dc'), x - 9, y - 14, 19, 3); break
    case 'cone': F(s('#d9541c'), x - 6, y - 2, 13, 3); for (let j = 0; j < 14; j++) { const w = 1 + j * .28 | 0; F(s(j > 5 && j < 9 ? '#fff3dc' : '#f47b20'), x - w, y - 16 + j, w * 2 + 1, 1) } break
    case 'bin': F(s('#2f8f5a'), x - 8, y - 22, 17, 24); F(s('#46b377'), x - 8, y - 22, 3, 24); F(s('#1f6a42'), x - 9, y - 25, 19, 4); F(s('#fff3dc'), x - 2, y - 15, 6, 5); break
    case 'crater': { const n = 16 + d.s * 16 | 0; for (let i = -n; i <= n; i++) { const e = sqrt(1 - i * i / n / n) * 5; F(s('#dfe0e8'), x + i, y - e - 1, 1, 3); F(s('#55565e'), x + i, y - e + 2, 1, e * 1.3) } break }
    case 'snowman': disc(rg, [x, y - 9], 11, s('#dfeaf6')); disc(rg, [x - 2, y - 11], 9, s('#ffffff')); disc(rg, [x, y - 27], 8, s('#dfeaf6')); disc(rg, [x - 1, y - 28], 6.5, s('#ffffff')); disc(rg, [x, y - 41], 6, s('#ffffff')); F(s('#e23b2e'), x - 7, y - 35, 15, 3); F(s('#e23b2e'), x + 3, y - 34, 3, 9); F(s('#26232e'), x - 7, y - 47, 15, 2); F(s('#26232e'), x - 4, y - 54, 9, 8); F(s('#26232e'), x - 3, y - 42, 1, 2); F(s('#26232e'), x + 2, y - 42, 1, 2); F(s('#f47b20'), x - 1, y - 40, 6, 2); break
    case 'moonflag': F(s('#d9d3c8'), x, y - 70, 2, 72); F(s('#d9d3c8'), x, y - 70, 42, 1); F(s('#2f6fc0'), x + 2, y - 69, 40, 25); F(s('#ffd23e'), x + 13, y - 69, 6, 25); F(s('#ffd23e'), x + 2, y - 60, 40, 6); break
    case 'lamp': { const on = light.night > .1; F(s('#4a4d60'), x, y - 150, 4, 154); F(s('#6c7088'), x, y - 150, 1, 154); F(s('#4a4d60'), x, y - 152, 34, 3); F(s('#33354a'), x + 20, y - 150, 18, 5); F(on ? '#ffe9a8' : s('#c4dcea'), x + 22, y - 145, 14, 2); if (on) lights.push({ cone: [[x + 23, y - 143], [x + 35, y - 143], [x + 78, Y(d.x + 39)], [x - 22, Y(d.x - 11)]], c: [255, 222, 150], a: .17 * light.night, y0: y - 143, y1: y }); break }
    case 'car': { const col = ['#c93a32', '#3f8fb0', '#e8c34a', '#f0e6d2'][d.c], a = (Y(d.x + 60) - y) / 120, q = (i, j, w, h, c) => { for (let k = 0; k < w; k++) F(s(c), x + i + k, y + a * (i + k) + j, 1, h) }; q(-4, -24, 148, 16, col); q(34, -40, 66, 17, col); q(-4, -24, 148, 2, '#fff3dc'); q(39, -37, 26, 13, '#2c3350'); q(68, -37, 27, 13, '#2c3350'); q(41, -36, 8, 4, '#8fb4d8'); q(-6, -12, 152, 3, '#d9dde8'); q(140, -21, 5, 6, '#ffe9a8'); q(-5, -21, 4, 7, '#ff4a2a'); q(-4, -33, 12, 9, col); q(-6, -35, 8, 3, col); for (const i of [24, 114]) { const cy = y + a * i - 7; disc(rg, [x + i, cy], 10, s('#1d1a24')); disc(rg, [x + i, cy], 6, s('#fff3dc')); disc(rg, [x + i, cy], 4, s('#b9c0cf')) } break }
    case 'fence': for (let i = 0; i < d.w; i++) { const fxx = x + i * 32, fy = Y(d.x + i * 16) - 6; F(s('#7d6249'), fxx, fy - 30, 4, 36); F(s('#a78763'), fxx, fy - 30, 2, 36); F(s('#c4a277'), fxx, fy - 31, 4, 1); if (i < d.w - 1) { const g = Y(d.x + i * 16 + 16) - 6; for (const k of [-25, -13]) { poly(rg, [[fxx, fy + k], [fxx + 34, g + k], [fxx + 34, g + k + 4], [fxx, fy + k + 4]], s('#94775a')); poly(rg, [[fxx, fy + k], [fxx + 34, g + k], [fxx + 34, g + k + 1], [fxx, fy + k + 1]], s('#b99871')) } } if (theme === 'fjall') F(s('#ffffff'), fxx - 1, fy - 33, 6, 3) } break
    case 'flag': { F(s('#e9e4da'), x, y - 68, 3, 72); F(s('#a9a4a0'), x + 2, y - 68, 1, 72); disc(rg, [x + 1.5, y - 69], 2.5, s('#ffd23e')); const still = theme === 'mane'; for (let i = 0; i < 28; i++) { const k = still ? 0 : sin(ck * 9 - i * .3 + d.x) * 3.2 * i / 20; F(s((i >> 2) % 2 ? (d.c ? '#2f7fe0' : '#ff4a2a') : '#fff3dc'), x + 3 + i, y - 66 + k, 1, 18 - i * .3) } break }
    case 'sign': F(s('#8b8f9c'), x, y - 48, 3, 52); poly(rg, [[x - 18, y - 48], [x + 1.5, y - 81], [x + 21, y - 48]], s('#e23b2e')); poly(rg, [[x - 11, y - 52], [x + 1.5, y - 73], [x + 14, y - 52]], s('#ffd94a')); F(s('#2a2433'), x, y - 66, 3, 8); F(s('#2a2433'), x, y - 56, 3, 2); break
    case 'folk': for (let i = 0; i < d.n; i++) { const w = d.x + i * 9, fxx = x + i * 18 + (i * 5 % 4) * 2, near = abs(P.x - d.x) < 230, j = near ? max(0, sin(ck * (theme === 'mane' ? 4 : 9) + i * 2.1)) * (theme === 'mane' ? 26 : 12) : 0, fy = Y(w) - j - 3, c = s(['#e2533f', '#3f7fc4', '#f2c14b', '#5aa06a', '#b56bb0'][(i * 3 + d.x) % 5]), c2 = s(['#2f2b45', '#4a5a80', '#5a4636'][(i + d.x) % 3]), up = near && j > 2; if (theme === 'mane') { F(s('#e6e8f0'), fxx - 1, fy - 13, 4, 15); F(s('#c2c5d2'), fxx + 5, fy - 13, 4, 15); F(s('#f4f6ff'), fxx - 2, fy - 28, 12, 16); F(c, fxx + 1, fy - 24, 5, 4); F(s('#f4f6ff'), fxx - 5, fy - (up ? 37 : 26), 3, 12); F(s('#c2c5d2'), fxx + 10, fy - (up ? 37 : 26), 3, 12); disc(rg, [fxx + 4, fy - 33], 6, s('#f4f6ff')); F(s('#d9a84a'), fxx, fy - 36, 8, 6); F(s('#ffe9b0'), fxx + 1, fy - 35, 3, 2); continue } F(c2, fxx, fy - 13, 3, 16); F(c2, fxx + 5, fy - 13, 3, 16); F(c, fxx - 1, fy - 26, 10, 14); F(s('#f0c3a0'), fxx + 1, fy - 34, 6, 8); F(s(['#5b3a22', '#e0b45a', '#2c2230'][i % 3]), fxx, fy - 37, 8, 4); if (theme === 'fjall') { F(c, fxx, fy - 39, 8, 5); F(s('#fff3dc'), fxx + 3, fy - 41, 2, 2) } const ay = up ? fy - 36 : fy - 25; F(c, fxx - 4, ay, 3, 12); F(c, fxx + 9, ay, 3, 12); F(s('#f0c3a0'), fxx - 4, up ? ay - 2 : ay + 12, 3, 2); F(s('#f0c3a0'), fxx + 9, up ? ay - 2 : ay + 12, 3, 2) } break
    case 'arch': { const w = d.m ? 140 : 120, c = d.m ? '#ff4a2a' : '#2f8f83', y2 = min(y, Y(d.x + w / 2)) - 138; for (const q of [0, w]) { const by = Y(d.x + q / 2); F(s('#d9d3c8'), x + q, y2, 8, by - y2 + 4); F(s('#f4efe4'), x + q, y2, 2, by - y2 + 4); F(s('#8d8894'), x + q + 6, y2, 2, by - y2 + 4); for (let j = 12; j < by - y2; j += 12) F(s('#a9a4a0'), x + q + 2, y2 + j, 4, 2) } F(s(c), x - 5, y2 - 12, w + 18, 32); F(s('#fff3dc'), x - 5, y2 - 12, w + 18, 2); F(s('#00000000'.slice(0, 7)), x - 5, y2 + 19, w + 18, 1); const t = label(d.m ? 'MÅL' : 'START', 30, '#fff3dc'); if (d.m) for (const e of [0, w - 26]) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) F(s((i + j) % 2 ? '#fff3dc' : '#2a2433'), x + e + 2 + i * 5, y2 - 6 + j * 5, 5, 5); rg.drawImage(t, round(x + w / 2 + 4 - t.width / 2), round(y2 - 13)); break }
    case 'moose': { const g = Y(d.x + d.dx) - 8, mx = x + d.dx * 2, r = d.run, st = i => r ? sin(ck * 15 + i * 1.7) * 9 : 0, c = s('#5b4032'), c2 = s('#7b5a44'), lg = s('#a99a8c'), q = (...a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([mx + a[i], g + a[i + 1]]); return o }, hop = d.moon && r ? abs(sin(ck * 3)) * 26 : 0; rg.save(); rg.translate(0, -round(hop))
      for (const [i, e] of [[0, 7], [1, 17], [2, 48], [3, 58]]) { limb(rg, [mx + e, g - 36], [mx + e + st(i) * .5, g - 16], 5, i % 2 ? c : lg, 3.4); limb(rg, [mx + e + st(i) * .5, g - 16], [mx + e + st(i), g + 2], 3.2, lg); F(s('#3a2c28'), mx + e + st(i) - 2, g + 1, 5, 3) }
      poly(rg, q(0, -54, 8, -62, 22, -64, 46, -70, 58, -68, 67, -58, 64, -38, 42, -31, 10, -35, 2, -44), c); poly(rg, q(8, -57, 24, -62, 48, -67, 62, -60, 30, -52, 12, -50), c2); F(c, mx - 2, g - 53, 3, 8)
      const hy = r ? -70 : -62 + sin(ck * .7) * 6; limb(rg, [mx + 61, g - 57], [mx + 76, g + hy], 13, c, 9); limb(rg, [mx + 76, g + hy], [mx + 93, g + hy + 8], 10, c2, 8.5); F(c, mx + 92, g + hy + 5, 5, 6); F(s('#1d1620'), mx + 79, g + hy - 3, 2, 2); F(c, mx + 82, g + hy + 12, 4, 9); poly(rg, [[mx + 69, g + hy - 4], [mx + 63, g + hy - 9], [mx + 72, g + hy - 8]], c2)
      for (const e of [-1, 1]) { const ax = mx + 74, ay = g + hy - 6; poly(rg, [[ax, ay], [ax + e * 11, ay - 7], [ax + e * 27, ay - 20], [ax + e * 21, ay - 19], [ax + e * 19, ay - 26], [ax + e * 14, ay - 20], [ax + e * 10, ay - 25], [ax + e * 8, ay - 15], [ax + e * 3, ay - 19]], s(e < 0 ? '#c4a87c' : '#e2c79a')) }
      if (d.moon) { rg.globalAlpha = .28; disc(rg, [mx + 82, g + hy], 21, '#bfe0ff'); rg.globalAlpha = .9; F('#ffffff', mx + 70, g + hy - 12, 2, 8); F('#ffffff', mx + 72, g + hy - 15, 4, 2); rg.globalAlpha = 1 } rg.restore(); break }
  }
}

/* ---------- Hela bilden ---------- */
const stars = Array.from({ length: 150 }, () => [random(), random() ** 1.4, random() * 6]), drops = Array.from({ length: 150 }, () => [random(), random(), .7 + random() * .6])
let lights = []
const glow = (x, y, r, c, a) => { const g = rg.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c.map(v => v | 0)},${a})`); g.addColorStop(1, `rgba(${c.map(v => v | 0)},0)`); rg.globalCompositeOperation = 'lighter'; rg.fillStyle = g; rg.fillRect(x - r, y - r, r * 2, r * 2); rg.globalCompositeOperation = 'source-over' }
const tile = (s, px, y) => { let x = -floor(((px % SW) + SW) % SW); for (; x < RW; x += SW) rg.drawImage(s.c, x, round(y)) }
function sky(L) { skyGen = L; skyC = mk(4, RH); const hz = RH * .63, im = skyC[1].createImageData(4, RH); for (let y = 0; y < RH; y++) { const t = clamp(y / hz, 0, 1); for (let x = 0; x < 4; x++) { const q = clamp(floor(t * 30 + BAY[(y & 3) * 4 + x]) / 30, 0, 1), c = q < .6 ? mixc(L.top, L.mid, q / .6) : mixc(L.mid, L.hor, (q - .6) / .4), o = (y * 4 + x) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255 } } skyC[1].putImageData(im, 0, 0); skyC = rg.createPattern(skyC[0], 'repeat-x') }
function shadow(b, ox, oy) { const gy = ht(b.x), hh = clamp(1 - (gy - b.y - 18) / 120, .15, 1), n = (b.s.half + 6) * 2 * hh; rg.globalAlpha = .34 * hh; for (let i = -n; i <= n; i += 2) F('#150c20', b.x * 2 - ox + i, ht(b.x + i / 2) * 2 - oy, 2, 3); rg.globalAlpha = 1 }
function headlight(b, ox, oy) { const n = light.night; if (n <= .05 || b.dead) return; const ca = cos(b.a), sa = sin(b.a), [lx, ly] = b.s.P(b.s.bike.lamp), hx = (b.x + lx * ca - ly * sa) * 2 - ox, hy = (b.y + lx * sa + ly * ca) * 2 - oy, g = rg.createLinearGradient(hx, hy, hx + 250 * ca, hy + 250 * sa); g.addColorStop(0, `rgba(255,236,170,${.46 * n})`); g.addColorStop(1, 'rgba(255,220,140,0)'); lights.push({ g, p: [[hx, hy - 2], [hx + 255 * ca + 60 * sa, hy + 255 * sa - 60 * ca], [hx + 245 * ca - 110 * sa, hy + 245 * sa + 110 * ca], [hx, hy + 4]], hx, hy }) }

export function draw(T, deco, P, V, ghost, scr, cv) {
  const { L } = light, night = light.night, ck = fx.clock, th = T.theme, lay = layersOf(th), prog = light.t
  const sx = calm ? 0 : (random() - .5) * fx.shake, sy = calm ? 0 : (random() - .5) * fx.shake, cx = cam.x * 2, cy = cam.y * 2, ox = floor(cx - RW / 2 + sx * 2), oy = floor(cy - RH / 2 + sy * 2)
  lights = []; if (skyGen !== L) sky(L); rg.fillStyle = skyC; rg.fillRect(0, 0, RW, RH)
  const par = T.mode ? .022 : .1, hz = round(RH * .63 - cy * par), moon = th === 'mane', sunx = round(RW * .66 - prog * RW * .12), suny = round(hz - 124 + (th === 'grus' ? prog * 70 - 50 : prog * 300)), hi = mixc(L.sun, [255, 255, 255], .45)
  const st = moon ? 1 : night; if (st > 0) for (const [a, b, c] of stars) { rg.globalAlpha = st * (.4 + .6 * (moon ? 1 : sin(ck * 2 + c) ** 2)); F('#eaf1ff', a * RW, b * hz * .95, c > 5 ? 2 : 1, c > 5 ? 2 : 1) } rg.globalAlpha = 1
  if (moon) { const ex = RW * .68, ey = hz - 190; glow(ex, ey, 120, [90, 150, 255], .28); disc(rg, [ex, ey], 46, '#2a62b8'); for (let j = -45; j <= 45; j++) { const w = sqrt(46 * 46 - j * j); for (let i = -w | 0; i < w; i++) { const q = sin(i * .09 + ck * .05 + sin(j * .11) * 2) + sin(j * .13 + i * .04 + 2), l = i + j; if (q > .75) F('#4f9a58', ex + i, ey + j, 1, 1); else if (sin(j * .35 + sin(i * .06 + ck * .08) * 2) > .86) F('#dceaf8', ex + i, ey + j, 1, 1); if (l > 34 && BAY[(j & 3) * 4 + (i & 3)] < (l - 34) / 22) F('#060a18', ex + i, ey + j, 1, 1) } } }
  else {
    if (suny < hz + 40) { glow(sunx, suny, 220, L.sun, .4); disc(rg, [sunx, suny], 27, rgb(hi)); disc(rg, [sunx, suny], 23, rgb(mixc(L.sun, [255, 255, 255], .75))) }
    if (night > 0) { const my = hz - 100 - night * 100, mx = RW * .3; rg.globalAlpha = night; glow(mx, my, 100, [150, 180, 255], .28 * night); for (let j = -18; j <= 18; j++) for (let i = -18; i <= 18; i++) if (i * i + j * j < 330 && (i - 9) ** 2 + (j + 5) ** 2 > 262) F((i + 11) ** 2 + (j - 6) ** 2 < 9 || (i + 12) ** 2 + (j + 3) ** 2 < 5 ? '#cdd8f2' : '#eef3ff', mx + i, my + j, 1, 1); rg.globalAlpha = 1 }
    if (th === 'fjall' && night > .15) { rg.globalCompositeOperation = 'lighter'; for (let x = 0; x < RW; x += 3) for (let k = 0; k < 2; k++) { const a = sin(x * .006 + ck * .18 + k * 2) * 46 + sin(x * .017 - ck * .24) * 18, h = 74 + 42 * sin(x * .021 + ck * .5 + k), y = hz - 250 + k * 44 + a, f = .5 + .5 * sin(x * .05 + ck * .9 + k * 3); for (let j = 0; j < 4; j++) { rg.globalAlpha = (night - .15) * .13 * (j + 1) * (.4 + .6 * f); F(j < 1 ? '#8a4fd0' : j < 2 ? '#3fb0a0' : '#3ff09a', x, y + j * h / 4, 3, h / 4) } } rg.globalCompositeOperation = 'source-over'; rg.globalAlpha = 1 }
    rg.globalAlpha = .85; tile(lay.cloud, cx * .03 + ck * 4, hz - 236); rg.globalAlpha = 1
  }
  tile(lay.far, cx * .06, hz - 176); tile(lay.ridge, cx * .13, hz - 100); F(rgb(L.ridge), 0, hz + 16, RW, RH)
  if (T.water) {
    const lk = hz + 16, lh = 68; for (let y = 0; y < lh; y++) { const t = y / lh; F(rgb(mixc(mixc(L.hor, L.mid, t), L.ridge, .3 + .25 * t)), 0, lk + y, RW, 1); if (y % 5 === 1) for (let q = 0; q < 8; q++) { const a = sin(ck * .9 + y * 2.3 + q * 4.1); F(rgb(mixc(L.hor, [255, 255, 255], .25)), ((q * 142 + y * 37 - cx * .17 + a * 12) % RW + RW) % RW, lk + y, 14 + a * 9, 1) } }
    const day = suny < hz + 52, gx = day ? sunx : RW * .3; rg.globalAlpha = day ? 1 : night * .7; for (let y = 0; y < lh; y++) { const w = 6 + y * .5; for (let q = 0; q < 3; q++) F(rgb(mixc(L.sun, [255, 255, 255], .5)), gx + sin(ck * 3 + y * .95 + q * 2.4) * w, lk + y, 2 + (y * q + floor(ck * 6)) % 7, 1) } rg.globalAlpha = 1
  }
  const mid = hz - 72 - (cy + 40) * par; tile(lay.mid, cx * .26, mid - 40); F(rgb(L.mids), 0, mid + 151, RW, RH)
  if (!moon) { rg.globalAlpha = .15; F(rgb(L.hor), 0, hz - 20, RW, 120); rg.globalAlpha = 1 }
  const nr = round(RH * .5 + (ht(P.x) * 2 - cy) * .5 - 224); tile(lay.near, cx * .5, nr - 40); F(rgb(L.near), 0, nr + 299, RW, RH)
  if (night < .6 && !calm && (th === 'skog' || th === 'grus')) { rg.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const bx = ((i * 194 - cx * .35) % (RW + 320) + RW + 320) % (RW + 320) - 120; rg.globalAlpha = (.05 + .03 * sin(ck * .8 + i)) * (1 - night); poly(rg, [[bx + 210, 0], [bx + 236, 0], [bx - 40, RH], [bx - 120, RH]], rgb(L.sun)) } rg.globalCompositeOperation = 'source-over'; rg.globalAlpha = 1 }
  const front = []; for (const d of deco) drawDeco(d, ox, oy, P, th)
  front.push(...ground(ox, oy, th))
  if (T.mode) for (const d of deco) if (d.t === 'mark') { const x = d.x * 2 - ox; if (x > -60 && x < RW + 60) { const y = ht(d.x) * 2 - oy, l = label(d.m + ' m', 16, '#21152f'); for (let j = 0; j < 46; j++) F(sh(d.m === 120 ? '#ff4a2a' : '#2f7fe0'), x + j * .2, y + 2 + j, 3, 1); F(sh('#fff3dc'), x - 3, y + 50, l.width + 6, 17); rg.drawImage(l, round(x), round(y + 49)) } }
  for (let i = 0; i < RW; i += 1) { const w = i + ox; if ((w + floor(ck * 9)) % 46 < 8 && w > 0) { const s = world.S[w >> 1]; if (s === 1 || s === 5) F(rgb(mixc(L.hor, [255, 255, 255], .3)), i, ht(w / 2) * 2 - oy, 1, 1) } }
  if (ghost) drawBike(rg, ghost, ghost.x * 2 - ox, ghost.y * 2 - oy, GEAR.you, .38, '#dff3ff')
  for (const [b, gear] of T.mode ? [[P, GEAR.you]] : [[V, GEAR.riv], [P, GEAR.you]]) { if (b.x * 2 < ox - 160 || b.x * 2 > ox + RW + 160) continue; shadow(b, ox, oy); headlight(b, ox, oy); drawBike(rg, b, b.x * 2 - ox, b.y * 2 - oy, gear); if (b.rag) drawRag(rg, b, ox, oy, gear) }
  for (const p of parts) { const x = p.x * 2 - ox, y = p.y * 2 - oy; if (x < -20 || x > RW + 20) continue; if (p.k === 1) { const r = clamp(round(p.r), 4, 18); rg.drawImage(puffImg(p.t, r, clamp(ceil(p.l * 4), 1, 4)), round(x) - r, round(y) - r) } else F(p.k === 2 ? p.c : sh(p.c), x, y, p.z, p.z) }
  for (const [c, x, y] of front) rg.drawImage(c, x, y)
  rg.globalCompositeOperation = 'lighter'
  for (const l of lights) { if (l.cone) { const g = rg.createLinearGradient(0, l.y0, 0, l.y1); g.addColorStop(0, `rgba(${l.c},${l.a * 1.6})`); g.addColorStop(1, `rgba(${l.c},${l.a * .3})`); poly(rg, l.cone, g) } else { poly(rg, l.p, l.g); glow(l.hx, l.hy, 26, [255, 240, 190], .6 * night) } rg.globalCompositeOperation = 'lighter' }
  rg.globalCompositeOperation = 'source-over'
  if (night > .2 && world.rain < .2 && th === 'skog') for (let i = 0; i < 14; i++) { const x = ((i * 166 + sin(ck * .6 + i) * 32 - cx * .9) % RW + RW) % RW, y = RH * .5 + sin(ck * .9 + i * 2) * 36 - (i * 18 % 100); rg.globalAlpha = night * max(0, sin(ck * 2.4 + i * 1.3)); F('#e8ff9a', x, y, 2, 2) } rg.globalAlpha = 1
  if (world.rain > 0) { const snow = T.weather === 'snow'; rg.globalAlpha = (snow ? .9 : .5) * world.rain; rg.fillStyle = snow ? sh('#ffffff') : rgb(mixc(L.hor, [215, 230, 255], .7)); for (const d of drops) { if (snow) { const x = ((d[0] * RW - ck * 60 * d[2] + sin(ck + d[1] * 9) * 20 - cx * 1.1) % RW + RW) % RW, y = (d[1] * RH + ck * 110 * d[2]) % RH, z = d[2] > 1 ? 3 : 2; rg.fillRect(round(x), round(y), z, z) } else { const x = ((d[0] * RW - ck * 240 * d[2] - cx * 1.1) % RW + RW) % RW, y = (d[1] * RH + ck * 1040 * d[2]) % RH; for (let j = 0; j < 14; j++) rg.fillRect(round(x - j * .35), round(y + j), 1, 1) } } rg.globalAlpha = 1 }
  foreground(th, L, cx)
  const w = view.VW * 2 * cam.z, h = view.VH * 2 * cam.z; scr.drawImage(view.R, (RW - w) / 2, (RH - h) / 2, w, h, 0, 0, cv.width, cv.height)
}
/* Förgrunden sveper förbi snabbare än banan */
let fgs = {}
function foreground(th, L, cx) {
  if (th === 'stad' || th === 'arena') return; const k = th, c = fgs[k]?.L === L ? fgs[k] : fgs[k] = { L, im: [0, 1, 2].map(n => { const [cc, g] = mk(150, 90), col = rgb(mixc(th === 'fjall' ? L.ridge : L.near, [6, 4, 14], th === 'fjall' ? .1 : .72)), f = (x, y, w, h) => { g.fillStyle = col; g.fillRect(round(x), round(y), w, h) }
    if (th === 'skog' || th === 'grus') for (let e = -4; e <= 4; e++) { const an = e * .3, l = 50 + (n * 11 + abs(e) * 5) % 26; for (let j = 0; j < l; j++) { const t = j / l, x = 75 + sin(an) * j * 1.15, y = 90 - cos(an) * j * .95 + t * t * 26 * abs(an); f(x, y, 2, 2); if (th === 'skog' && j % 4 === 0) { const q = (1 - t) * 12; for (let i = -q; i < q; i++) f(x + i, y + abs(i) * .45, 1, 2) } } }
    else for (let x = 0; x < 150; x++) { const q = sqrt(max(0, 1 - ((x - 75) / 75) ** 2)) * (34 + n * 9) + sin(x * .3 + n) * 2; f(x, 90 - q, 1, q) } return cc }) }
  const y = round(RH / 2 + view.VH * cam.z * fx.foot * 2); for (let i = 0; i < 9; i++) { const sp = RW + 440, x = ((i * 314 - cx * 1.5) % sp + sp) % sp - 220; rg.drawImage(c.im[i % 3], round(x - 75), y - 62 + (i * 7 % 20)) }
}

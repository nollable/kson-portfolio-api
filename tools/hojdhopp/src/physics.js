// Fysiken. Vet inget om bild eller ljud, så den går att köra i test utan webbläsare.
import { sin, cos, abs, hypot, atan, min, max, clamp, mix, wrap, random, sqrt } from './util.js'
import { GRIP, DRAG, PACE, TRIM, TRIM_STD, TYRES } from './bikes.js'
import { SPRITES } from './sprites.js'

export const STEP = 1 / 240
const UP = 20 // tyngdpunkten ligger 20 pixlar ovanför naven
export const world = { H: null, S: null, H0: null, G: 430, LEN: 0, rain: 0, touched: null, lip: 0, spin: 1 }
export const ht = x => { const H = world.H; x = clamp(x, 0, H.length - 2); const i = x | 0; return mix(H[i], H[i + 1], x - i) }
export const slope = x => (ht(x + 5) - ht(x - 5)) / 10
/** Spelet kopplar in partiklar och ljud här. */
export const on = { crash() {}, spark() {} }

/** Räknar ihop hojen, trimningen och banans tyngdkraft till det fysiken behöver. */
export function specOf(bike, tune, G) {
  const [r, f] = SPRITES[bike.id].wheels, cx = (r.x + f.x + 1) / 2, cy = (r.y + f.y + 1) / 2 - UP
  const k = bike.k * [1, 1.45, .8][tune.sus || 0], sag = G / 2 / k, half = (f.x - r.x) / 4
  const [tg, tp2] = TYRES[tune.tyr] || [], knob = bike.tyre === 'knopp', grip = GRIP[bike.tyre].map((g, i) => g + (tg?.[i] || 0))
  const [tp, tv] = TRIM[bike.id] || TRIM_STD, m = tune.motor || 0, vikt = bike.vikt * (tune.vikt ? .84 : 1) * (tune.kyl ? 1.06 : 1)
  return { warm: (1 + m * .35) * (tune.kyl ? .62 : 1), glid: 1.06 / vikt ** .28, bike, cx, cy, half, rr: r.r / 2, rf: f.r / 2, er: (r.y + .5 - cy) / 2 + sag, ef: (f.y + .5 - cy) / 2 + sag, sag,
    k, cd: bike.cd * [1, 1.4, .82][tune.sus || 0] * (tune.vikt ? .84 : 1), trav: bike.trav + (tune.sus === 2 ? 2 : 0), bal: [0, -1, 1][tune.bal || 0], vm: bike.vm * [1, 1.075, .94][tune.gear || 0] * (1 + tv * m), pw: bike.pw * [1, .76, 1.24][tune.gear || 0] * (1 + tp * m),
    pace: PACE[bike.tyre].map((g, i) => g * (knob && tune.tyr === 1 ? (i === 1 ? 1.06 : i === 3 ? .9 : .985) : tp2?.[i] || 1)), grip, drag: DRAG.map((d, i) => d * (i === 1 ? [1, .55, 1.15, .95][tune.tyr || 0] : 1) * (bike.tyre === 'knopp' ? .75 : 1)),
    I: 215 * vikt * (half / 17) ** 1.3, lean: bike.lean, P: q => [(q[0] - cx) / 2, (q[1] - cy) / 2] }
}
export function newBike(x, s) {
  const b = { x, y: ht(x) - s.er - s.rr + s.sag, a: atan(slope(x)), vx: 0, vy: 0, w: 0, comp: [s.sag, s.sag], wa: 0, ws: 0, lean: 0, heat: 0, cook: 0, air: 0, rot: 0, on: 2, dead: 0, rag: null, s, cr: 0, slip: 0, hit: 0, best: x, top: 1, wl: 0, tb: false, surf: 0 }
  return b
}
const ik = (a, b, l1, l2, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(hypot(dx, dy), 1, l1 + l2 - .05), e = hypot(dx, dy) || 1, k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - k * k)) * s; return [a[0] + dx / e * k - dy / e * h, a[1] + dy / e * k + dx / e * h] }
/** Förarens leder i hojens eget koordinatsystem: huvud, axel, höft, knä, fot, armbåge, hand. */
export function pose(b) {
  const s = b.s, m = s.bike, l = b.lean, c = b.cr, up = m.stand ? clamp(abs(l) * 3 + (b.on ? 0 : 2.5), 0, 4.5) : abs(l)
  const hip = s.P(m.hip), hand = s.P(m.grip), foot = s.P(m.peg); hip[0] += l * (l < 0 ? 5 : 3.5); hip[1] += c * .7 - up
  const t = m.torso + l * .5 + .05, sh = [hip[0] + sin(t) * 12.4, hip[1] - cos(t) * 12.4 + c * .3], dx = hand[0] - sh[0], dy = hand[1] - sh[1], d = hypot(dx, dy)
  if (d > 13.2) { sh[0] += dx / d * (d - 13.2); sh[1] += dy / d * (d - 13.2) }
  const hd = [sh[0] + sin(t * .55) * 5.6 + .8, sh[1] - cos(t * .55) * 5.6]
  return [hd, sh, hip, ik(hip, foot, 10.4, 10.6, -1), foot, ik(sh, hand, 7, 6.6, 1), hand]
}
export const joints = b => { const ca = cos(b.a), sa = sin(b.a); return pose(b).map(([x, y]) => [b.x + x * ca - y * sa, b.y + x * sa + y * ca]) }
const BONES = [[0, 1, 5.8], [1, 2, 12.4], [2, 3, 10.4], [3, 4, 10.6], [1, 5, 7], [5, 6, 6.6], [0, 2, 17.6]]

export function phys(b, dt, u) {
  const s = b.s, { S, H, H0, G } = world, wet = world.rain * .13
  let fx = 0, fy = G, tq = 0; const ca = cos(b.a), sa = sin(b.a)
  b.cook = max(0, b.cook - dt)
  const tb = b.tb = !!(u.turbo && !b.cook && u.gas)
  b.heat = clamp(b.heat + (tb ? .3 * s.warm : -.11) * dt, 0, 1); if (b.heat >= 1 && !b.cook) { b.cook = 2; b.hot = 1 }
  const vm = s.vm * (tb ? 1.25 : 1) * (b.cook ? .4 : 1) * b.top, pw = s.pw * (tb ? 1.26 : 1)
  b.lean += clamp((u.lean || 0) - b.lean, -9 * dt, 9 * dt)
  b.on = 0; b.slip = 0; b.hit *= 1 - 6 * dt; b.touch = 0
  for (let i = 0; i < 2; i++) {
    const lx = i ? s.half : -s.half, E = i ? s.ef : s.er, R = i ? s.rf : s.rr, px = b.x + lx * ca - E * sa, py = b.y + lx * sa + E * ca, q = slope(px), l = hypot(q, 1), nx = q / l, ny = -1 / l, pen = R - (ht(px) - py) / l
    if (pen > 0) {
      b.on++; b.touch |= 1 << i
      const cn = max(.4, sa * nx - ca * ny), cp = pen / cn, rx = px - nx * (R - min(pen, R - 1)) - b.x, ry = py - ny * (R - min(pen, R - 1)) - b.y
      const vx = b.vx - b.w * ry, vy = b.vy + b.w * rx, vn = vx * nx + vy * ny, vt = -vx * ny + vy * nx
      let N = s.k * cp - s.cd * vn; if (cp > s.trav) N += 700 * (cp - s.trav) - (vn < 0 ? 10 * vn : 0); N = clamp(N, 0, 9000)
      b.comp[i] = min(cp, s.trav + 1); b.hit = max(b.hit, N / 2600)
      const sf = S[clamp(px | 0, 0, S.length - 1)], mu = s.grip[sf] - wet + clamp((90 - abs(b.vx)) / 90, 0, 1) * .9
      let F = 0; if (i === 0 && u.gas) F = pw * clamp(1 - vt / (vm * s.pace[sf]), world.lip ? (px > world.lip ? .5 : 0) : -.4, 1)
      if (u.brake) F -= clamp(vt * 30, -1, 1) * (i ? 190 : 210)
      if (!u.gas && !u.brake) F -= vt * .12
      F -= vt * s.drag[sf] * (world.lip ? .12 : 1)
      const lim = mu * N; if (abs(F) > lim) { if (i === 0 && u.gas) b.slip = min(1, (abs(F) - lim) / 160); F = clamp(F, -lim, lim) }
      const tx = -ny, ty = nx; fx += nx * N + tx * F; fy += ny * N + ty * F; tq += rx * ny * N - ry * nx * N + (rx * ty - ry * tx) * F * .62
      if (i === 0) { b.ws = vt / R + b.slip * 26; b.surf = sf }
      if (sf !== 3 && sf !== 5 && (N > 2400 || b.slip > .3)) { const p = px | 0, d = N > 2400 ? .02 : .006 * b.slip; for (let j = -4; j <= 4; j++) if (p + j > 0 && H[p + j] - H0[p + j] < 3) H[p + j] += d * (1 - abs(j) / 5); world.touched?.(p) }
    } else b.comp[i] += (0 - b.comp[i]) * min(1, 12 * dt)
  }
  if (!b.on) { b.ws += ((u.gas ? 48 : b.ws * .9) - b.ws) * 3 * dt; if (!b.dead) tq += (u.gas ? -170 : 0) + (u.brake ? 260 : 0) }
  if (b.on && !b.dead) tq += s.bal * G * 2.4
  if (!b.dead) tq += b.lean * s.lean * (b.on ? 1650 * clamp(.35 + abs(b.vx) / 120, 0, 1) : 2250 * world.spin)
  // Hoppbacken: med nosen lagom högt mot fartvinden bär luften. Fel vinkel bromsar i stället.
  b.sv = 0; if (world.lip && !b.on && !b.dead && b.x > world.lip) { const al = wrap(atan(b.vy / max(60, b.vx)) - b.a), q = b.sv = Math.exp(-(((al - .38) / .34) ** 2)); fy -= G * .46 * q * s.glid; fx -= b.vx * .16 * (1 - q) }
  const pts = b.dead ? [[-18, -6], [15, -10], [0, 9], [7, -13]] : [[-s.half - 2, -5], [0, 11]]
  for (const [lx, ly] of pts) {
    const rx = lx * ca - ly * sa, ry = lx * sa + ly * ca, d = b.y + ry - ht(b.x + rx)
    if (d > 0) { const vx = b.vx - b.w * ry, N = max(0, 420 * d), F = -clamp(vx * 4, -.5 * N, .5 * N); fy -= N; fx += F; tq += -rx * N - ry * F; if (abs(vx) > 60 && random() < .1) on.spark(b.x + rx, b.y + ry, vx) }
  }
  b.vx += (fx - b.vx * .06) * dt; b.vy += fy * dt; b.w += tq / s.I * dt; b.w *= 1 - (b.on ? 2.4 : 1.1) * dt; b.w = clamp(b.w, -9, 9)
  b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; b.wa += b.ws * dt
  if (b.x < 30) { b.x = 30; b.vx = max(0, b.vx) }
  if (b.y > ht(b.x) - 3) { b.y = ht(b.x) - 3; b.vy = min(b.vy, 0) }
  b.cr += (clamp((b.comp[0] + b.comp[1]) * .5 - s.sag, -2, 6) - b.cr) * min(1, 14 * dt)
  if (!b.on) { b.air += dt; b.rot += b.w * dt } else if (b.air) { b.land = b.air; b.lrot = b.rot; b.air = 0; b.rot = 0 }
  if (b.touch === 1 && b.vx > 30 && wrap(atan(slope(b.x)) - b.a) > .16) { b.wl += b.vx * dt } else if (b.touch & 2 || b.dead) { if (b.wl > (world.lip ? 48 : 200) && !b.dead) b.wheelie = b.wl; b.wl = 0 }
  if (!b.dead) { const [hx, hy] = pose(b)[0], wx = b.x + hx * ca - hy * sa, wy = b.y + hx * sa + hy * ca; if (wy > ht(wx) - 3.5 || (b.on === 0 && cos(b.a) < -.2 && b.y > ht(b.x) - 16)) crash(b) }
}
function crash(b) {
  b.dead = 1.7
  b.rag = joints(b).map(([x, y]) => { const rx = x - b.x, ry = y - b.y, q = sqrt(world.G / 430), vx = b.vx * 1.02 - b.w * ry + (random() - .5) * 50, vy = b.vy + b.w * rx - (70 + random() * 60) * q; return { x, y, px: x - vx * STEP, py: y - vy * STEP } })
  on.crash(b)
}
export function rag(b, dt) {
  for (const p of b.rag) { const vx = (p.x - p.px) * .999, vy = (p.y - p.py) * .999; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + world.G * dt * dt; const g = ht(p.x) - 2; if (p.y > g) { p.y = g; p.px = p.x - (p.x - p.px) * .93; p.py = p.y + (vy > .3 ? vy * .3 : 0) } }
  for (let q = 0; q < 3; q++) for (const [i, j, l] of BONES) { const a = b.rag[i], c = b.rag[j], dx = c.x - a.x, dy = c.y - a.y, d = hypot(dx, dy) || 1, f = (d - l) / d / 2; a.x += dx * f; a.y += dy * f; c.x -= dx * f; c.y -= dy * f }
}
/** Tillbaka en bit före kraschen. Fastnar man flera gånger på samma ställe får man börja efter det. */
export function respawn(b) {
  if (b.best - (b.fb ?? -999) < 140) b.fails = (b.fails || 0) + 1; else { b.fails = 1; b.fb = b.best }
  const f = b.fails; let x = f >= 3 ? b.best + 70 * (f - 2) : max(60, b.best - 50); if (f >= 3) b.best = x
  for (let i = 0; i < 80 && abs(slope(x)) > .2; i++) x = max(60, x - 4)
  const n = newBike(x, b.s); for (const k of ['best', 'fails', 'fb', 'top', 'fin']) n[k] = b[k]; n.heat = b.heat * .5; n.crashes = (b.crashes || 0) + 1; Object.assign(b, n); b.y -= 2
}
/** Datorföraren i hoppbacken: håller nosen uppe och rättar in hojen före landning. */
export function aiHopp(b) {
  const u = { gas: 1, turbo: b.heat < .8, lean: 0 }; if (b.x < world.lip) { const e = wrap(b.a - atan(slope(b.x + 14))) + b.w * .2; u.lean = b.on < 2 ? clamp(-e * 3, -1, 1) : 0; return u }
  const near = ht(b.x + b.vx * .35) - (b.y + b.vy * .35) < 46, want = near ? atan(slope(b.x + b.vx * .2)) : atan(b.vy / max(60, b.vx)) - .34, e = wrap(b.a - want) + b.w * .22
  u.gas = b.on ? 0 : e > .1; u.turbo = 0; u.brake = !b.on && e < -.35; u.lean = clamp(-e * 3, -1, 1); return u
}
/** Datorföraren. exact: utan misstag, för att mäta referenstider. */
export function ai(b, exact) {
  const u = { gas: 1, lean: 0 }; b.err = (b.err || 0) - STEP
  if (!exact && b.err < -1 && random() < .0009) { b.err = .25 + random() * .3; b.ed = random() < .5 ? -1 : 1 }
  const tx = b.on ? b.x + 18 : b.x + b.vx * .3, e = wrap(b.a - atan(slope(tx))) + b.w * .24
  if (b.err > 0) u.lean = b.ed; else if (b.on < 2 || e < -.5) u.lean = clamp(-e * 3.2, -1, 1)
  if (e < -.75 && b.on) u.gas = 0
  u.turbo = b.on === 2 && b.heat < .55 && abs(slope(b.x + 60)) < .15; return u
}

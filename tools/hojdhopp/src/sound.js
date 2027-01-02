// Motorljud: några varv av motorns tändningar som en slinga, uppspelad snabbare eller långsammare.
import { abs, clamp, random, sin, PI, max } from './util.js'
let A = null
// När cylindrarna tänder (0 till 1 av två varv), hur länge smällen ringer, tonen i den och var tomgången ligger.
const ENG = { single: { f: [0], d: .05, p: 92, idle: 13, top: 62, lp: 1500 }, vtwin: { f: [0, .4375], d: .06, p: 66, idle: 8.5, top: 42, lp: 1100 }, four: { f: [0, .25, .5, .75], d: .016, p: 190, idle: 11, top: 88, lp: 2300 }, tvatakt: { f: [0, .5], d: .012, p: 320, idle: 17, top: 92, lp: 2900 } }
const BASE = 20
function loop(c, e) { const n = 12, L = Math.round(c.sampleRate / BASE), b = c.createBuffer(1, L * n, c.sampleRate), d = b.getChannelData(0), T = d.length; for (let k = 0; k < n; k++) for (const f of e.f) { const s = Math.round((k + f) * L), a = .8 + random() * .4, m = c.sampleRate * e.d * 5 | 0; for (let i = 0; i < m; i++) { const t = i / c.sampleRate, q = Math.exp(-t / e.d); d[(s + i) % T] += a * q * (sin(2 * PI * e.p * t) * .7 + sin(2 * PI * e.p * 2.3 * t) * .25 + (random() - .5) * .8 * q) } } let m = 0; for (const v of d) m = max(m, abs(v)); for (let i = 0; i < T; i++) d[i] /= m; return b }
export const sound = { get on() { return !!A }, toggle, engine, beep, thump, crash }
function toggle(kind) { if (A) { A.c.close(); A = null } else try { const c = new (self.AudioContext || self.webkitAudioContext)(), f = c.createBiquadFilter(), g = c.createGain(), m = c.createDynamicsCompressor(); f.type = 'lowpass'; g.gain.value = 0; f.connect(g); g.connect(m); m.connect(c.destination); const nb = c.createBuffer(1, c.sampleRate * .6, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; A = { c, f, g, out: m, nb, bufs: {}, kind: null } } catch { A = null } }
function engine(kind, ws, gas, tb, quiet) {
  if (!A) return; const t = A.c.currentTime, e = ENG[kind]
  if (A.kind !== kind) { A.src?.stop(); const s = A.c.createBufferSource(); s.buffer = A.bufs[kind] ||= loop(A.c, e); s.loop = true; s.connect(A.f); s.start(); A.src = s; A.kind = kind }
  // Tre växlar, så att varvet stiger, faller och stiger igen.
  const v = clamp(abs(ws) / 62, 0, 1.1), g = v < .3 ? v / .3 : v < .6 ? .45 + (v - .3) / .3 * .55 : .55 + (v - .6) / .5 * .5, r = e.idle + (e.top - e.idle) * clamp(g * .85 + (gas ? .12 : 0) + (tb ? .1 : 0), 0, 1.15)
  A.src.playbackRate.setTargetAtTime(r / BASE, t, .06); A.f.frequency.setTargetAtTime(gas ? e.lp * (1 + g) : e.lp * .4, t, .05); A.g.gain.setTargetAtTime(quiet ? 0 : gas ? .34 : .17, t, .05)
}
function beep(f, d) { if (!A) return; const o = A.c.createOscillator(), g = A.c.createGain(), t = A.c.currentTime; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(A.out); o.start(); o.stop(t + d) }
function noise(d, f, v) { if (!A) return; const s = A.c.createBufferSource(), q = A.c.createBiquadFilter(), g = A.c.createGain(), t = A.c.currentTime; s.buffer = A.nb; q.type = 'lowpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); g.connect(A.out); s.start(); s.stop(t + d) }
function thump(v) { noise(.16, 260, clamp(v * .5, .05, .6)) }
function crash() { noise(.55, 1500, .5); noise(.25, 300, .8) }

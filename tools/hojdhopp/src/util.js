export const { min, max, abs, sin, cos, PI, floor, ceil, round, random, sqrt, atan, atan2, hypot } = Math
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export const mix = (a, b, t) => a + (b - a) * t
export const wrap = a => atan2(sin(a), cos(a))
export const ease = t => t * t * (3 - 2 * t)
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
export const mixc = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
export const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16)
export const sv = (t, n = 1) => t.toFixed(n).replace('.', ',')

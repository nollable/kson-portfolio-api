// Banorna: ljus, underlag och vad de består av. mix är hur vanlig varje del är.
import { sin, cos, PI, floor, min, max, mix, ease, rng, hex } from './util.js'

const K = (t, top, mid, hor, far, ridge, mids, near, amb, sun, cl) => ({ t, top, mid, hor, far, ridge, mids, near, amb, sun, cl })
const SKOG = [
  K(0, '#3e7fb5', '#e9b184', '#ffe3a0', '#a79bb5', '#7c86a0', '#4f6f74', '#2d4b43', '#fff2dc', '#fff0b8', '#ffd9b0'),
  K(.42, '#33337a', '#d4607a', '#ffb066', '#85639a', '#614c86', '#43366b', '#271f45', '#f2bfa8', '#ffcf7a', '#ff8f7a'),
  K(.72, '#14163f', '#54346f', '#d3626a', '#44366f', '#30295a', '#211d46', '#131230', '#a98fb8', '#ff8a5a', '#7c4a80'),
  K(1, '#060a1e', '#101d45', '#2e4c7a', '#1d2e58', '#152347', '#0e1834', '#080e20', '#7f93cc', '#dfe8ff', '#22345f')]
const GRUS = [
  K(0, '#2f86c9', '#8cc8e6', '#fbeecb', '#c3a98e', '#b08a66', '#a07350', '#6b4a38', '#fffaf0', '#fff6cf', '#ffffff'),
  K(.6, '#3f78b8', '#e8b98a', '#ffdf9a', '#b98a72', '#9f6e55', '#85533f', '#56352d', '#ffe6c4', '#ffe9a0', '#ffe0bd'),
  K(1, '#43396f', '#d9684f', '#ffb454', '#8d5a63', '#704353', '#573242', '#33202f', '#eeae92', '#ffc46a', '#ff9a72')]
const FJALL = [
  K(0, '#6fa6d6', '#c5dcec', '#ffe6d2', '#b5c8e0', '#9fb6d4', '#7e98bd', '#54698f', '#f6faff', '#fff6dd', '#ffffff'),
  K(.45, '#3a4f92', '#a686b8', '#ffb9a0', '#8f90c0', '#7277ac', '#545b92', '#363c6c', '#d9cdea', '#ffd0a8', '#f0b4c0'),
  K(.75, '#0d1540', '#2c3a78', '#6f72ab', '#3d4b86', '#2f3c74', '#222d5e', '#161e45', '#9fb0e4', '#dfe8ff', '#40508c'),
  K(1, '#040a22', '#0c2148', '#245f6e', '#213a6a', '#192e58', '#122347', '#0b1732', '#8fa8dc', '#dfe8ff', '#1f3c60')]
const STAD = [
  K(0, '#2a2f6e', '#b0578a', '#ffa46a', '#70508e', '#553d7a', '#3f2f64', '#271f45', '#eabfb8', '#ffcf7a', '#ff9a8a'),
  K(.3, '#14163f', '#54346f', '#d3626a', '#44366f', '#33295c', '#262049', '#161332', '#b9a0cc', '#ff8a5a', '#7c4a80'),
  K(1, '#070818', '#171a42', '#4a3566', '#29264f', '#1f1d42', '#171633', '#0c0c1e', '#9a96cc', '#dfe8ff', '#2c2a55')]
const MANE = [
  K(0, '#02030a', '#05070f', '#0b0f1c', '#4a4d58', '#5d606c', '#70737f', '#3a3c47', '#f4f6ff', '#ffffff', '#000000'),
  K(1, '#02030a', '#05070f', '#0e1222', '#3c4052', '#4b5064', '#5b6076', '#2b2e3e', '#c9d2ff', '#ffffff', '#000000')]
const ARENA = [
  K(0, '#232a6a', '#8a4f96', '#ff9a70', '#5f4a86', '#48396f', '#3a2f5e', '#2a2347', '#efd2c4', '#ffcf7a', '#e07f92'),
  K(.5, '#10133a', '#3a2c66', '#a8506f', '#352c5c', '#2a2450', '#221d44', '#191633', '#d9c6dc', '#ff8a5a', '#54396e'),
  K(1, '#070a20', '#141a40', '#3a3468', '#22234a', '#1b1c40', '#161735', '#0f1026', '#cfcaf0', '#dfe8ff', '#262a50')]
for (const keys of [SKOG, GRUS, FJALL, STAD, MANE, ARENA]) for (const k of keys) for (const n in k) if (n !== 't') k[n] = hex(k[n])

// Delar: 0 dubbelhopp, 1 bordshopp, 2 tvättbräda, 3 mjukt parti, 4 ojämnt parti, 5 backe, 6 farthinder, 7 trappa upp
export const TRACKS = [
  { id: 'skogen', name: 'Skogsrundan', text: 'Lera, grus och älg. Kvällen blir natt.', seed: 7, len: 9600, theme: 'skog', keys: SKOG, G: 430, base: 0, soft: 1, hard: 2, mix: [3, 2, 2, 3, 2, 2, 0, 0], h: 1, weather: 'rain', water: 1 },
  { id: 'taget', name: 'Grustaget', text: 'Stora hopp i gassande sol.', seed: 21, len: 9000, theme: 'grus', keys: GRUS, G: 430, base: 7, soft: 1, hard: 2, mix: [4, 3, 2, 1, 2, 2, 0, 2], h: 1.16, weather: null },
  { id: 'fjallet', name: 'Kalfjället', text: 'Snö, blankis och norrsken.', seed: 33, len: 9000, theme: 'fjall', keys: FJALL, G: 430, base: 4, soft: 5, hard: 2, mix: [2, 3, 1, 3, 1, 4, 0, 0], h: .95, weather: 'snow', water: 1 },
  { id: 'raggar', name: 'Raggarrundan', text: 'Asfalt, farthinder och neon. Här trivs gathojarna.', seed: 12, len: 10800, theme: 'stad', keys: STAD, G: 430, base: 3, soft: 3, hard: 3, mix: [1, 3, 0, 0, 0, 3, 4, 1], h: .78, flat: .45, weather: 'rain' },
  { id: 'manen', name: 'Månen', text: 'Låg tyngdkraft. Ta med matsäck.', seed: 5, len: 9000, theme: 'mane', keys: MANE, G: 185, spin: 1.3, base: 6, soft: 6, hard: 2, mix: [3, 2, 1, 1, 1, 2, 0, 0, 1], h: .8, weather: null },
  { id: 'volt', name: 'Voltparken', text: 'Stora hopp, full läktare och lite lättare tyngdkraft. Varje volt drar av en sekund.', seed: 9, len: 8600, theme: 'arena', keys: ARENA, G: 290, spin: 1.8, base: 0, soft: 1, hard: 2, mix: [1, 1, 0, 0, 0, 0, 0, 0, 5], h: 1, flat: .5, weather: null, bonus: 1, medals: [.84, .93, 1.05] },
  { id: 'hopp', name: 'Hoppbacken', text: 'Vem hoppar längst? Håll nosen lagom högt så bär luften. Bakåtvolt ger 10 meter, framåtvolt 15, och varje meter på bakhjulet räknas. En vurpa halverar allt.', seed: 3, len: 4100, theme: 'fjall', keys: FJALL, G: 430, base: 4, soft: 4, hard: 4, mix: [], weather: null, mode: 'hopp' },
  { id: 'slump', name: 'Slumpbanan', text: 'Ny sträcka varje gång du trycker här.', seed: 0, len: 9600, theme: 'skog', keys: SKOG, G: 430, base: 0, soft: 1, hard: 2, mix: [2, 2, 2, 2, 2, 2, 1, 1], h: 1, weather: 'rain', water: 1 },
]

/** Hoppbackens mått: kanten, och hur många längdenheter som är en meter. */
export const LIP_X = 900, METER = 11
function hopp(t) {
  const n = t.len + 900, H = new Float32Array(n), S = new Uint8Array(n).fill(4), deco = []; let y = 0
  const lut = x => x < 190 ? 0 : x < 330 ? .74 * ease((x - 190) / 140) : x < 640 ? .74 : x < 820 ? mix(.74, -.13, ease((x - 640) / 180)) : x < LIP_X ? -.13 : x < LIP_X + 330 ? mix(.16, .7, ease((x - LIP_X) / 330)) : x < LIP_X + 1640 ? .7 : x < LIP_X + 2080 ? .7 * (1 - ease((x - LIP_X - 1640) / 440)) : 0
  for (let x = 0; x < n; x++) { y += lut(x); if (x === LIP_X) y += 16; H[x] = y }
  for (let m = 40; m <= 160; m += 20) deco.push({ t: 'mark', x: LIP_X + m * METER, m })
  for (let m = 50; m <= 170; m += 30) deco.push({ t: 'folk', x: LIP_X + m * METER, n: 4 })
  deco.push({ t: 'arch', x: 150, m: 0 }, { t: 'flag', x: LIP_X - 6, c: 0 }, { t: 'snowman', x: LIP_X + 2200 }, { t: 'folk', x: LIP_X + 2120, n: 7 }, { t: 'fence', x: 30, w: 4 })
  return { t, LEN: t.len, H, H0: H.slice(), S, deco, G: t.G, lip: LIP_X, spin: 1 }
}
/** Bygger höjder, underlag och pynt för en bana. */
export function build(t) {
  if (t.mode === 'hopp') return hopp(t)
  const r = rng(t.seed), LEN = t.len, n = LEN + 900, H = new Float32Array(n), S = new Uint8Array(n).fill(t.base), deco = []
  const p = [r() * 9, r() * 9, r() * 9], f0 = t.flat ?? 1, city = t.theme === 'stad', moon = t.theme === 'mane'
  for (let x = 0; x < n; x++) H[x] = (sin(x / 170 + p[0]) * 16 + sin(x / 61 + p[1]) * 5 * f0 + sin(x / 390 + p[2]) * 22) * f0
  const add = (x0, w, f) => { for (let i = 0; i < w && x0 + i < n; i++) H[x0 + i] -= f(i / w, i) * t.h }
  const folk = (x, c) => deco.push({ t: 'folk', x, n: c })
  const bag = t.mix.flatMap((c, k) => Array(c).fill(k))
  let x = 420, last = -1
  while (x < LEN - 560) {
    let k = bag[floor(r() * bag.length)]; if (k === last) k = bag[floor(r() * bag.length)]; last = k
    if (k === 0) { const h = 22 + r() * 11, gap = 90 + r() * 46 | 0
      add(x, 74, q => h * q * q); add(x + 74, 5, q => h * (1 - q)); add(x + 79 + gap, 46, q => h * .7 * ease(q)); add(x + 125 + gap, 92, q => h * .7 * (1 - ease(q)))
      deco.push({ t: 'flag', x: x + 70, c: 0 }, { t: 'flag', x: x + 130 + gap, c: 1 }); folk(x + 146 + gap, 3 + floor(r() * 4)); x += 246 + gap }
    else if (k === 1) { const h = 18 + r() * 12, w = 60 + r() * 70 | 0; add(x, 70, q => h * q * q * (1.6 - .6 * q)); add(x + 70, w, () => h); add(x + 70 + w, 84, q => h * (1 - ease(q))); deco.push({ t: 'flag', x: x + 66, c: 0 }); x += 196 + w }
    else if (k === 2) { const c = 5 + floor(r() * 4); add(x, c * 44, (q, i) => 5.5 * (1 - cos(i / 44 * 2 * PI)) / 2 * min(1, q * 6, (1 - q) * 6) * 1.15); x += c * 44 + 40 }
    else if (k === 3) { const w = 170 + r() * 150 | 0; add(x, w, q => -9 * sin(PI * q) ** .6); for (let i = 12; i < w - 12; i++) S[x + i] = t.soft; deco.push({ t: 'sign', x: x - 26 }); x += w + 50 }
    else if (k === 4) { const w = 240 + r() * 160 | 0; for (let i = 0; i < w; i++) S[x + i] = t.hard; const q0 = r() * 9; add(x, w, (q, i) => (sin(i / 7 + q0) + sin(i / 4.1) * .6) * .9 * min(1, q * 8, (1 - q) * 8)); x += w + 30 }
    else if (k === 5) { const h = 34 + r() * 22; add(x, 160, q => h * ease(q)); add(x + 160, 40, () => h); add(x + 200, 130, q => h * (1 - ease(q))); x += 360 }
    else if (k === 8) { const h = 46 + r() * 10, w = 330 + r() * 70 | 0
      add(x, 110, q => h * q * q * (1.25 - .25 * q)); add(x + 110, 6, q => h * (1 - q)); add(x + 116 + w, 90, q => h * .4 * ease(q)); add(x + 206 + w, 40, () => h * .4); add(x + 246 + w, 130, q => h * .4 * (1 - ease(q)))
      deco.push({ t: 'flag', x: x + 105, c: 0 }, { t: 'flag', x: x + 210 + w, c: 1 }); folk(x + 150 + w / 2 | 0, 5); x += 440 + w }
    else if (k === 6) { const c = 2 + floor(r() * 2); for (let i = 0; i < c; i++) { add(x + i * 130, 34, q => 7 * sin(PI * q) ** 1.5); deco.push({ t: 'cone', x: x + i * 130 - 10 }, { t: 'cone', x: x + i * 130 + 44 }) } x += c * 130 + 30 }
    else { const h = 13 + r() * 5; for (let i = 0; i < 3; i++) add(x + i * 120, 760 - i * 120, q => h * (q * (760 - i * 120) < 46 ? ease(q * (760 - i * 120) / 46) : 1 - ease(max(0, q * (760 - i * 120) - 440 + i * 30) / (320 - i * 90)))); deco.push({ t: 'flag', x: x + 40, c: 1 }); x += 780 }
    x += 40 + r() * 120 | 0
  }
  const h0 = H[330], hf = H[LEN]
  for (let i = 0; i < 330; i++) H[i] = mix(h0, H[i], ease(max(0, (i - 200) / 130)))
  for (let i = LEN - 80; i < n; i++) H[i] = mix(H[i], hf, min(1, (i - LEN + 80) / 80))
  for (let q = 0; q < 2; q++) for (let i = 1; i < n - 1; i++) H[i] = (H[i - 1] + 2 * H[i] + H[i + 1]) / 4

  const small = { skog: ['bush', 'bush', 'rock', 'stump'], grus: ['rock', 'rock', 'tyres', 'bush'], fjall: ['rock', 'snowbush', 'snowbush', 'stump'], stad: ['tyres', 'cone', 'bin', 'bush'], mane: ['rock', 'rock', 'crater', 'crater'], arena: ['tyres', 'tyres', 'cone', 'bush'] }[t.theme]
  for (let i = 60; i < n; i += (city ? 90 : 30) + r() * 70) deco.push({ t: small[floor(r() * small.length)], x: i | 0, s: r() })
  if (!city) for (let i = 900 + r() * 500; i < LEN; i += 2300 + r() * 900) deco.push({ t: 'moose', x: i | 0, run: 0, dx: 0, moon })
  if (city) { for (let i = 260; i < LEN; i += 230) deco.push({ t: 'lamp', x: i }); for (let i = 520; i < LEN; i += 800 + r() * 700) deco.push({ t: 'car', x: i | 0, c: floor(r() * 4) }) }
  else if (!moon) for (let i = 300; i < LEN; i += 900 + r() * 900) deco.push({ t: 'fence', x: i | 0, w: 5 + floor(r() * 6) })
  if (t.theme === 'fjall') for (let i = 700; i < LEN; i += 1500 + r() * 900) deco.push({ t: 'snowman', x: i | 0 })
  if (moon) deco.push({ t: 'moonflag', x: 600 }, { t: 'moonflag', x: LEN - 400 })
  deco.push({ t: 'arch', x: LEN, m: 1 }, { t: 'arch', x: 150, m: 0 }); folk(LEN + 52, 9); folk(LEN - 80, 5)
  const o = { lamp: -2, car: -1, moose: 0, fence: 1, crater: 1, bush: 2, folk: 3 }; deco.sort((a, b) => (o[a.t] ?? 4) - (o[b.t] ?? 4))
  return { t, LEN, H, H0: H.slice(), S, deco, G: t.G, lip: 0, spin: t.spin || 1 }
}

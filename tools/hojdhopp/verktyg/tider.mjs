// Kör datorföraren på alla banor med alla hojar och skriver referenstider för medaljerna.
import { writeFileSync } from 'fs'
import { BIKES } from '../src/bikes.js'; import { TRACKS, METER, build } from '../src/tracks.js'
import { world, specOf, newBike, phys, ai, rag, respawn, aiHopp, STEP } from '../src/physics.js'
const TR = process.env.TRIM ? { motor: +process.env.TRIM } : {}, out = {}
for (const t of TRACKS) { if (t.id === 'slump' || t.mode) continue
  const B = build(t); out[t.id] = {}; let line = t.id.padEnd(9)
  for (const k of BIKES) { const runs = []
    for (let q = 0; q < 5; q++) { B.H.set(B.H0); Object.assign(world, B, { rain: 0 }); const b = newBike(110 + q * 3, specOf(k, TR, t.G)); let T = 0
      while (b.x < B.LEN && T < 200) { phys(b, STEP, b.dead ? {} : ai(b, 1)); if (b.rag) rag(b, STEP); if (b.dead === 1.7 && !q && k.id === 'moped') line += ` [${b.x | 0} v${b.vx | 0} a${b.a.toFixed(1)}]`; if (!b.dead) b.best = Math.max(b.best, b.x); if (b.dead && (b.dead -= STEP) <= 0) respawn(b); T += STEP }
      runs.push([T, b.crashes || 0]) }
    runs.sort((a, b) => a[0] - b[0]); out[t.id][k.id] = +runs[1][0].toFixed(1); line += ` ${k.id}:${runs[2][0].toFixed(0)}s/${runs.map(r => r[1]).join('')}` }
  console.log(line) }
const hopp = {}, B = build(TRACKS.find(t => t.mode)); Object.assign(world, B, { rain: 0 }); let line = 'hopp'
for (const k of BIKES) { const r = []; for (let q = 0; q < 5; q++) { const b = newBike(118 + q * 2, specOf(k, {}, B.G)); let T = 0, m = 0, after = 0; while (T < 30 && after < 1.4) { phys(b, STEP, b.dead ? {} : aiHopp(b)); if (b.rag) rag(b, STEP); if (!m && (b.dead || b.on && b.x > B.lip + 90)) m = (b.x - B.lip) / METER; if (m) after += STEP; T += STEP } r.push(b.rag ? m / 2 : m); if (b.rag) line += '!' } r.sort((a, b) => a - b); hopp[k.id] = +r[2].toFixed(1); line += ` ${k.id}:${r[2].toFixed(0)}` }
console.log(line)
if (process.argv[2]) writeFileSync(new URL('../src/times.js', import.meta.url), '// Skapad av verktyg/tider.mjs\nexport const TIMES = ' + JSON.stringify(out) + '\nexport const HOPP = ' + JSON.stringify(hopp) + '\n')

import { BIKES } from '../src/bikes.js'; import { TRACKS, build } from '../src/tracks.js'
import { world, specOf, newBike, phys, ai, aiHopp, rag, respawn, STEP, ht, slope } from '../src/physics.js'
import { atan, wrap } from '../src/util.js'
for (const id of ['volt','hopp','manen']) { const B = build(TRACKS.find(t => t.id === id)); let s = id
 for (const k of BIKES) { B.H.set(B.H0); Object.assign(world, B, { rain: 0 }); const b = newBike(122, specOf(k, {}, B.G)); let T=0, fl=0, cr=0, air=0, max=0, plan=null
  while (b.x < B.LEN && T < 90) { let u = id==='hopp'?aiHopp(b):ai(b,1); if (b.on) plan = null; else { if (plan === null && b.air > .03) { let t = 0, x = b.x, y = b.y, v = b.vy; while (y < ht(x) - 16 && t < 4) { t += .01; x += b.vx * .01; v += B.G * (id === 'hopp' ? .8 : 1) * .01; y += v * .01 } plan = t > .95 ? 1 : 0 }
      if (plan === 1) { if (b.rot + b.w * .28 > -5.9) u = { gas: 1, lean: -1 }; else { const e = wrap(b.a - atan(slope(b.x + b.vx * .2))) + b.w * .22; u = { gas: 0, brake: e < -.2, lean: Math.max(-1, Math.min(1, -e * 3)) } } } max = Math.max(max, b.air) }
    phys(b, STEP, b.dead ? {} : u); if (b.rag) rag(b, STEP); if (b.land) { if (!b.dead && Math.abs(b.lrot) > 4.6) fl++; b.land = 0 } if (!b.dead) b.best=Math.max(b.best,b.x); if (b.dead && (b.dead -= STEP) <= 0) { cr++; if(id==='hopp')break; respawn(b) } T += STEP }
  s += ` ${k.id}:${fl}v/${cr}x/${max.toFixed(1)}s` } console.log(s) }

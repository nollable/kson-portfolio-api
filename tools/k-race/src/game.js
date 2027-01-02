// Spelets gång: menyer, kontroller, tid, rekord och kamera.
import { min, max, abs, sin, floor, ceil, round, random, clamp, mix, rgb, mixc, sv } from './util.js'
import { BIKES, RIVAL, TUNE } from './bikes.js'
import { TRACKS, METER, build } from './tracks.js'
import { TIMES, HOPP } from './times.js'
import { world, specOf, newBike, phys, rag, respawn, ai, aiHopp, ht, STEP, on } from './physics.js'
import { PARTS, PRESETS, COLORS, SKIN, HAIR, itemOf, copy, same, valid, randomLook } from './looks.js'
import { portrait } from './rider.js'
import { loadBikes, IMG, GEAR, relight, forceLight, mk, disc, poly } from './art.js'
import { calm, view, cam, fx, resize, draw, dirt, puff, spark, dust, emit, stepParts, clearParts, clearChunks } from './scene.js'
import { sound } from './sound.js'

const $ = i => document.getElementById(i), cv = $('c'), scr = cv.getContext('2d')
// Spelet hette Hojdhopp först. Det som sparades då flyttas med till det nya namnet.
try { for (const k of Object.keys(localStorage)) if (k.startsWith('hojdhopp:')) { const n = k.replace('hojdhopp:', 'k-race:'); if (localStorage.getItem(n) === null) localStorage.setItem(n, localStorage.getItem(k)); localStorage.removeItem(k) } } catch { /* lagringen är avstängd */ }
const store = { get(k) { try { return JSON.parse(localStorage.getItem('k-race:' + k)) } catch { return null } }, set(k, v) { try { localStorage.setItem('k-race:' + k, JSON.stringify(v)) } catch { /* fullt eller avstängt */ } } }
const saved = store.get('val') || {}, cfg = { bike: BIKES.some(b => b.id === saved.bike) ? saved.bike : 'exc', track: TRACKS.some(t => t.id === saved.track) ? saved.track : 'skogen', tunes: { ...saved.tunes }, riv: saved.riv || 'auto', lvl: saved.lvl ?? 1, looks: { you: valid(saved.looks?.you, PRESETS[0].look), riv: valid(saved.looks?.riv, PRESETS[1].look) } }
Object.assign(GEAR, cfg.looks)
const STD = Object.fromEntries(TUNE.map(t => [t.key, 0])), tune = () => cfg.tunes[cfg.bike] ||= { ...STD }
if (saved.tune) cfg.tunes[cfg.bike] = { ...STD, ...saved.tune }
let T, deco, P, V, state = 'menu', back = 'run', raceT = 0, acc = 0, prev = 0, cd = 0, msgT = 0, slow = 0, rainAt = 9, rec = [], ghost = null, best = null, u = {}, stats = {}, lake = {}, jump = {}
const bike = () => BIKES.find(b => b.id === cfg.bike), key = {}, pad = {}
/** Berättar för sidan runt spelet hur loppet går, till statistiken. Tas emot i useKRaceRounds.ts. */
const report = (event, more) => { if (parent !== self && !self.__auto) parent.postMessage({ game: 'k-race', event, ...more }, location.origin) }
const say = (t, d = 1) => { $('msg').textContent = t; msgT = d }

/* ---------- Bana och start ---------- */
const recKey = () => `${cfg.track}:${cfg.bike}`
function loadRecord() { const r = cfg.track === 'slump' ? lake[recKey()] : store.get('rekord:' + recKey()); best = r?.t ?? null; ghost = r?.g ?? null }
function setTrack(id) { cfg.track = id; T = TRACKS.find(t => t.id === id); if (id === 'slump') { T.seed = random() * 1e9 | 0; lake = {}; const k = TRACKS[floor(random() * 3)]; for (const q of ['theme', 'keys', 'base', 'soft', 'hard', 'weather', 'water']) T[q] = k[q] } const b = build(T); deco = b.deco; Object.assign(world, { H: b.H, H0: b.H0, S: b.S, G: b.G, LEN: b.LEN, lip: b.lip, spin: b.spin }); clearChunks(); forceLight(); reset(); light(1) }
const light = now => relight(T.theme, T.keys, clamp(P.x / world.LEN * 1.06, 0, 1), [...new Set([T.base, T.soft, T.hard])], now)
function reset() {
  world.H.set(world.H0); clearChunks(); P = newBike(122, specOf(bike(), tune(), T.G))
  const r = cfg.riv === 'auto' ? RIVAL[cfg.bike] : cfg.riv, tt = TIMES[cfg.track] || TIMES.skogen; V = newBike(62, specOf(BIKES.find(b => b.id === r), STD, T.G)); V.norm = cfg.lvl === 3 ? 1 : clamp((tt[r] / tt[cfg.bike]) ** 1.15, .5, 1.9) * (1 + .018 * tune().motor) * [.85, 1, 1.08][cfg.lvl]; jump = { m: 0, done: 0, w: 0 }
  clearParts(); rec = []; raceT = 0; world.rain = 0; rainAt = T.weather && random() < (T.weather === 'snow' ? .8 : .5) ? .12 + random() * .5 : 9; slow = 0; fx.shake = 0; stats = { flips: 0, front: 0, wheelie: 0, top: 0 }
  for (const d of deco) if (d.t === 'moose') { d.run = 0; d.dx = 0 }
  loadRecord(); cam.x = P.x + 40; cam.y = P.y
}
function show(s) { state = s; $('menu').hidden = s !== 'menu'; $('result').hidden = s !== 'result'; $('pause').hidden = s !== 'pause'; $('hud').hidden = $('dash').hidden = $('pad').hidden = !['run', 'count', 'end'].includes(s) }
function go() { store.set('val', cfg); reset(); light(1); show('count'); cd = 2.1; report('start', { track: cfg.track, bike: cfg.bike }); document.activeElement?.blur() }
function pause() { if (state === 'run' || state === 'count') { back = state; for (const k in key) key[k] = false; $('ptext').textContent = `${bike().name} på ${T.name}. ${sv(raceT)} s in i loppet.`; show('pause'); $('go').focus({ preventScroll: true }) } }
function resume() { show(back); document.activeElement?.blur() }

const MEDALS = [['Guld', '#ffd23e', '#c9922a', .95], ['Silver', '#dfe5f0', '#98a2b8', 1.02], ['Brons', '#d98e54', '#96562c', 1.12]]
const medals = t => MEDALS.map((q, i) => t.medals ? [...q.slice(0, 3), t.medals[i]] : q), JUMPS = MEDALS.map((q, i) => [...q.slice(0, 3), [1.25, 1.05, .85][i]])
function drawMedal(m) { const g = $('medal').querySelector('canvas').getContext('2d'); g.clearRect(0, 0, 20, 24); if (m >= 0) { poly(g, [[3, 0], [9, 0], [12, 11], [7, 11]], '#2f7fe0'); poly(g, [[11, 0], [17, 0], [13, 11], [8, 11]], '#ff4a2a'); disc(g, [10, 16], 7.3, MEDALS[m][2]); disc(g, [9.5, 15.5], 6, MEDALS[m][1]); disc(g, [10, 16], 3, MEDALS[m][2]) } else { disc(g, [10, 16], 7.3, '#cdb68f'); disc(g, [10, 16], 5.5, '#ecd7b2') } }
/** Hoppbacken: längd plus volter, halva vid vurpa, och en plats bland alla hojarna. */
function finishJump() {
  state = 'end'; const fall = !!P.rag; if (P.wl > 48) { jump.w += P.wl / M; stats.wheelie = max(stats.wheelie, P.wl / M) } const vm = stats.flips * 10 + stats.front * 5, m = (jump.m + vm + jump.w) * (fall ? .5 : 1), old = best, isRec = m > (old ?? 0), ref = HOPP[cfg.bike]
  if (isRec) store.set('rekord:' + recKey(), { t: +m.toFixed(1), g: rec.map(a => a.map((v, i) => +v.toFixed(i < 2 ? 1 : 2))) })
  const list = [...BIKES.filter(b => b.id !== cfg.bike).map(b => [b.name, HOPP[b.id]]), [`Du, ${bike().name}`, m, 1]].sort((a, b) => b[1] - a[1]), at = list.findIndex(q => q[2]), k = JUMPS.findIndex(q => m >= ref * q[3]), next = JUMPS[k < 0 ? 2 : k - 1]
  $('rttl').textContent = fall ? 'Vurpa!' : `${sv(m)} m`; $('medal').hidden = false; drawMedal(k); $('medal').querySelector('span').textContent = (k >= 0 ? `${JUMPS[k][0]}medalj!` : 'Ingen medalj än.') + (next ? ` ${next[0]} kräver ${sv(ceil(ref * next[3] * 10) / 10)} m.` : '')
  $('score').innerHTML = [[isRec ? 'Nytt rekord' : 'Rekord', sv(isRec ? m : old ?? 0) + ' m'], ['Själva hoppet', sv(jump.m) + ' m'], ['På bakhjulet', `+${sv(jump.w)} m`], ['Volter', stats.flips + (stats.flips ? ` (+${vm} m)` : '')]].map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('') + '<h2 style="grid-column:1/-1;margin-top:10px">Resultattavla</h2>' + list.map(([a, b, me], i) => `<span style="text-align:left${me ? ';background:var(--hot)' : ''}">${i + 1}. ${a}</span><span style="text-align:right${me ? ';background:var(--hot)' : ''}">${sv(b)} m</span>`).join('')
  if (!fall && at < 3) { sound.beep(660, .12); setTimeout(() => sound.beep(880, .3), 130) }
  setTimeout(() => { if (state === 'end') { show('result'); $('again').focus({ preventScroll: true }) } }, 900)
}
function finish() {
  report('finish', { seconds: raceT })
  if (T.mode) return finishJump()
  state = 'end'; if (T.bonus) raceT = max(1, raceT - stats.flips); const t = raceT, won = !V.fin || t < V.fin, old = best, isRec = old === null || t < old, ref = TIMES[cfg.track]?.[cfg.bike]
  if (isRec) { const r = { t, g: rec.map(a => a.map((v, i) => +v.toFixed(i < 2 ? 1 : 2))) }; cfg.track === 'slump' ? lake[recKey()] = r : store.set('rekord:' + recKey(), r) }
  const lim = medals(T), m = ref ? lim.findIndex(q => t <= ref * q[3]) : -1, next = ref ? lim[m < 0 ? 2 : m - 1] : null
  $('rttl').textContent = won ? 'Du vann!' : 'Rivalen vann'; $('medal').hidden = !ref; drawMedal(m)
  $('medal').querySelector('span').textContent = (m >= 0 ? `${MEDALS[m][0]}medalj!` : 'Ingen medalj än.') + (next ? ` ${next[0]} kräver ${sv(floor(ref * next[3] * 10) / 10)} s.` : '')
  const rows = [['Din tid', sv(t, 2) + ' s'], [isRec ? 'Nytt rekord' : 'Rekord', old === null ? 'första loppet' : isRec ? `${sv(old - t, 2)} s snabbare` : sv(old, 2) + ' s'], ['Högsta fart', round(stats.top) + ' km/h'], ['Volter', stats.flips + (T.bonus && stats.flips ? ` (${stats.flips} s avdrag)` : '')], ['Längst på bakhjulet', round(stats.wheelie) + ' m'], ['Vurpor', P.crashes || 0]]
  $('score').innerHTML = rows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join(''); if (won) { sound.beep(660, .12); setTimeout(() => sound.beep(880, .3), 130) }
  setTimeout(() => { if (state === 'end') { show('result'); $('again').focus({ preventScroll: true }) } }, 1500)
}
function toMenu() { report('quit', { seconds: raceT }); reset(); light(1); show('menu'); $('msg').textContent = ''; render() }

/* ---------- Ett steg i taget ---------- */
on.spark = spark
on.crash = b => { for (let i = 0; i < 30; i++) dirt(b.x, ht(b.x) - 2, b.vx * .5 + (random() - .5) * 160, -random() * 190, b.surf); for (let i = 0; i < 8; i++) puff(b.x + random() * 20 - 10, ht(b.x) - 4, b.vx * .2, -20, max(0, dust(b.surf))); if (b === P) { fx.shake = 7; slow = .7; say('Krasch!', 1.2); sound.crash() } }
const input = () => { const q = k => key[k] || pad[k], g = { gas: q('gas'), brake: q('brake'), turbo: q('turbo'), lean: pad.lean || (q('fwd') ? 1 : 0) - (q('back') ? 1 : 0) }; if (g.turbo) g.gas = 1; return g }
const KMH = .38, M = 24
function tick(dt) {
  const run = state === 'run' || state === 'end'; u = state === 'run' ? (self.__auto ? T.mode ? aiHopp(P) : ai(P) : input()) : { brake: 1 }
  const vu = run ? (V.x > world.LEN + 170 ? { brake: 1 } : ai(V)) : { brake: 1 }; V.top = V.norm * (cfg.lvl === 3 ? 1 : clamp(1 + (P.x - V.x) / 3500, .9, 1.07))
  for (const [b, q] of T.mode ? [[P, u]] : [[P, u], [V, vu]]) {
    phys(b, dt, b.dead ? {} : q); if (b.rag) rag(b, dt); if (!b.dead) b.best = max(b.best, b.x); if (b.dead) { b.dead -= dt; if (b.dead <= 0) T.mode ? b.dead = .01 : respawn(b) }
    if (b.land) {
      if (b.land > .35 && b.hit > .5) { const s = b.surf || 0; for (let i = 0; i < 16; i++) dirt(b.x + random() * 30 - 15, ht(b.x) - 2, b.vx * .4 + random() * 140 - 70, -random() * 120, s); if (dust(s) >= 0) for (let i = 0; i < 5; i++) puff(b.x + random() * 30 - 15, ht(b.x) - 3, b.vx * .3 + random() * 40 - 20, -10, dust(s)); if (b === P) { fx.shake = max(fx.shake, min(6, b.hit * 3.5)); sound.thump(b.hit) } }
      if (b === P && !b.dead && state === 'run') { const n = round(abs(b.lrot) / 6.28); if (abs(b.lrot) > 4.6) { stats.flips += max(1, n); if (b.lrot > 0) stats.front += max(1, n); say((n > 1 ? ['', '', 'Dubbel ', 'Trippel ', 'Fyrdubbel '][min(4, n)] : '') + (b.lrot < 0 ? (n > 1 ? 'bakåtvolt!' : 'Bakåtvolt!') : n > 1 ? 'framåtvolt!' : 'Framåtvolt!') + ' Motorn kyls', 1.6); b.heat = 0; b.cook = 0 } else if (b.land > 1.3 * (430 / T.G) ** .5) say(`${sv(b.land)} s i luften`, 1.2) } b.land = 0
    }
    if (b.wheelie) { if (b === P && state === 'run') { const m = b.wheelie / M; jump.w += m; stats.wheelie = max(stats.wheelie, m); say(`${round(m)} m på bakhjulet`, 1.2) } b.wheelie = 0 }
    if (b.hot) { b.hot = 0; if (b === P) say('Motorn kokade!', 1.4) }
    if (!T.mode && !b.fin && b.x > world.LEN) b.fin = raceT || 1
  }
  if (state === 'run') { raceT += dt; if (floor(raceT) > floor(raceT - dt)) report('time', { seconds: raceT }); stats.top = max(stats.top, P.vx * KMH); if (rec.length < raceT * 30) rec.push([P.x, P.y, P.a, P.lean]); if (T.mode) { if (P.rag && P.dead <= .02) finish(); else if (!jump.done && P.x > world.lip) { jump.m = (P.x - world.lip) / METER; if (P.on && P.x > world.lip + 90 || P.dead) { jump.done = STEP; if (!P.dead) { sound.beep(660, .15); say(`${sv(jump.m)} m!`, 1.5) } } } else if (jump.done && ((jump.done += STEP) > 2.4 && (!P.wl || P.vx < 30) || P.x > world.LEN)) finish() } else if (P.fin) finish() }
}
let last = ''
function ghostNow() { if (!ghost || state !== 'run') return null; const f = raceT * 30, i = floor(f), a = ghost[i], b = ghost[i + 1]; if (!b) return null; const q = a.map((v, k) => abs(b[k] - v) > 40 ? b[k] : mix(v, b[k], f - i)), s = P.s; return { s, x: q[0], y: q[1], a: q[2], lean: q[3], comp: [s.sag, s.sag], cr: 0, wa: q[0] / s.rr, ws: 9, on: 1, dead: 0 } }
function adv(dt) {
  if (state === 'pause') return
  fx.clock += dt; if (slow > 0) { slow -= dt; dt *= .4 } fx.shake = max(0, fx.shake - dt * 16)
  if (state === 'count') { const a = ceil(cd / .7); cd -= dt; const b = ceil(cd / .7); if (cd <= 0) { state = 'run'; say('Kör!', .7); sound.beep(880, .25) } else if (a !== b || !$('msg').textContent) { say('' + b, 1); sound.beep(440, .1) } }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').textContent = '' }
  acc += dt; while (acc > STEP) { acc -= STEP; tick(STEP) }
  emit(P, u, dt); if (!T.mode) emit(V, { gas: state === 'run' }, dt); stepParts(dt)
  if (state === 'run' && P.x / world.LEN > rainAt) world.rain = min(1, world.rain + dt * .25)
  for (const d of deco) if (d.t === 'moose') { if (!d.run && P.x > d.x - 150 && P.x < d.x + 40) d.run = 1; if (d.run && d.dx < 900) d.dx += dt * 135 }
  const { VW, VH } = view, air = max(0, ht(P.x) - P.y - 22), port = VH > VW, tz = calm || state === 'menu' ? 1 : clamp(1 + air * .0035 + max(0, abs(P.vx) - 150) * .0006, 1, 1.34); cam.z += (tz - cam.z) * min(1, dt * 2.2)
  const el = ['menu', 'result'].includes(state) ? $(state) : null, wide = el && el.offsetWidth < innerWidth * .9, mw = wide ? el.offsetWidth / innerWidth : 0, mh = el && !wide ? el.offsetHeight / innerHeight : 0
  const X = state === 'menu' && tab === 'forare' && who === 'riv' ? V : P, tx = X.x + (el ? -VW * mw * .5 - (wide ? 12 : 10) : VW * (port ? .14 : .16) + P.vx * .12), ty = mix(X.y, ht(X.x) - 18, .45) - 10 + (mh ? VH * mh * .5 : port ? VH * .05 : VH * -.13)
  const q = el ? 9 : 5; cam.x += (tx - cam.x) * min(1, dt * q); cam.y += (ty - cam.y) * min(1, dt * (q + 1))
  sound.engine(P.s.bike.snd, P.ws, u.gas, P.tb, P.dead > 0 || state === 'menu' || document.hidden)
}
const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v }
function hud() {
  if ($('hud').hidden) return; put('time', sv(raceT)); const d = (P.x - V.x) / M, fly = T.mode && !P.on && P.x > world.lip; $('wr').hidden = !!T.mode; put('hlbl', fly ? 'Svävning' : 'Turbo'); $('heat').classList.toggle('air', !!fly); put('gap', T.mode ? (P.x > world.lip ? sv(jump.m) + ' m' + (jump.w + P.wl / M > 1 ? ` + ${sv(jump.w + P.wl / M)} m på bakhjulet` : '') : best ? `Ditt rekord är ${sv(best)} m` : 'Full gas ned till kanten') : abs(d) < 1.5 ? 'Sida vid sida' : d > 0 ? `Du leder med ${round(d)} m` : `${round(-d)} m efter rivalen`)
  $('wp').style.left = clamp(P.x / world.LEN * 100, 0, 100) + '%'; $('wr').style.left = clamp(V.x / world.LEN * 100, 0, 100) + '%'; put('spd', '' + max(0, round(P.vx * KMH))); $('heat').firstElementChild.style.width = (fly ? P.sv * 100 : P.cook ? 100 : P.heat * 100) + '%'; $('heat').classList.toggle('hot', !!P.cook || P.heat > .75)
}
// En förhandsvisning kan börja med storlek noll. Då väntar spelet, annars blir kamerans läge oändligt.
let seen = ''
function frame(t) { requestAnimationFrame(frame); if (innerWidth < 50 || innerHeight < 50) return; if (seen !== innerWidth + 'x' + innerHeight) { seen = innerWidth + 'x' + innerHeight; size() } if (!Number.isFinite(cam.x + cam.y)) { cam.x = P.x; cam.y = P.y } const dt = min(.05, (t - prev) / 1000 || 0); prev = t; gamepad(); if (state === 'pause') { sound.engine(P.s.bike.snd, 0, 0, 0, true); return } adv(dt); light(); draw(T, deco, P, V, ghostNow(), scr, cv); hud() }
function size() { const d = min(2, devicePixelRatio || 1), w = max(320, innerWidth), h = max(200, innerHeight); cv.width = w * d; cv.height = h * d; resize(w, h); scr.imageSmoothingEnabled = false }

/* ---------- Kontroller ---------- */
for (const [i, k] of [['gas', 'gas'], ['brk', 'brake'], ['back', 'back'], ['fwd', 'fwd'], ['tur', 'turbo']]) { const b = $(i), s = v => e => { e.preventDefault(); key[k] = v; b.classList.toggle('on', v) }; b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId) } catch { /* gammal webbläsare */ } s(true)(e) }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, s(false)); b.addEventListener('contextmenu', e => e.preventDefault()) }
const KM = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'back', KeyA: 'back', ArrowRight: 'fwd', KeyD: 'fwd', Space: 'turbo', ShiftLeft: 'turbo' }
const nudge = (list, id, n) => list[(list.findIndex(q => q.id === id) + n + list.length) % list.length].id
function menuKey(c) { const t = tab; if (c === 'left' || c === 'right') { const n = c === 'left' ? -1 : 1; t === 'forare' ? stepLook(n) : t === 'rival' ? pickRival(nudge([{ id: 'auto' }, ...BIKES], cfg.riv, n)) : t === 'bana' ? pickTrack(nudge(TRACKS, cfg.track, n)) : pickBike(nudge(BIKES, cfg.bike, n)) } else if (c === 'up' || c === 'down') { const k = ['hoj', 'trimma', 'forare', 'bana', 'rival']; setTab(k[(k.indexOf(t) + (c === 'up' ? 4 : 1)) % 5]) } }
addEventListener('keydown', e => {
  if (['run', 'count', 'end'].includes(state)) { if (KM[e.code]) { key[KM[e.code]] = true; e.preventDefault() } else if (e.repeat) return; else if (e.code === 'KeyR') go(); else if (e.code === 'KeyP' || e.code === 'Escape') pause() }
  else if (state === 'pause') { if (e.code === 'KeyP' || e.code === 'Escape') resume(); else if (e.code === 'KeyR') go() }
  else if (state === 'result') { if (e.code === 'KeyR') go(); else if (e.code === 'Escape') toMenu() }
  else if (e.code.startsWith('Arrow')) { menuKey(e.code.slice(5).toLowerCase()); e.preventDefault() } else if (e.code === 'Enter' && !e.target.closest?.('button')) go()
})
addEventListener('keyup', e => { if (KM[e.code]) key[KM[e.code]] = false })
addEventListener('blur', () => { for (const k in key) key[k] = false; if (!self.__auto) pause() }); document.addEventListener('visibilitychange', () => document.hidden && pause())
addEventListener('resize', size); document.addEventListener('touchmove', e => { if (!e.target.closest('.body')) e.preventDefault() }, { passive: false })
let held = {}
function gamepad() {
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) { for (const k in pad) pad[k] = 0; return }
  const b = i => g.buttons[i]?.pressed, ax = g.axes[0] || 0, hit = (n, v) => { const r = v && !held[n]; held[n] = v; return r }
  pad.gas = b(7) || b(0); pad.brake = b(6) || b(1); pad.turbo = b(2) || b(5); pad.lean = b(14) ? -1 : b(15) ? 1 : abs(ax) > .18 ? ax : 0
  const A = hit('a', b(0)), S = hit('s', b(9)), l = hit('l', b(14) || ax < -.6), r = hit('r', b(15) || ax > .6), up = hit('u', b(12)), dn = hit('d', b(13))
  if (state === 'menu') { if (A || S) go(); else if (l || r || up || dn) menuKey(l ? 'left' : r ? 'right' : up ? 'up' : 'down') } else if (state === 'result') { if (A || S) go(); else if (hit('b', b(1))) toMenu() } else if (S) state === 'pause' ? resume() : pause()
}

/* ---------- Menyn ---------- */
let tab = 'hoj'
const setTab = t => { tab = t; render() }
const range = (f, v) => { const a = BIKES.map(f), lo = min(...a), hi = max(...a); return clamp(round(1 + (v - lo) / (hi - lo) * 9), 1, 10) }
const BARS = [['Toppfart', b => b.vm], ['Kraft', b => b.pw / b.vikt ** .35], ['Fjädring', b => b.trav * 10 - b.k * .1], ['Terräng', b => ({ knopp: 10, motard: 6, moped: 5, vag: 2 })[b.tyre] + b.trav * .2], ['Smidighet', b => b.lean / b.vikt]]
function pickBike(id) { cfg.bike = id; reset(); light(1); store.set('val', cfg); render() }
function pickRival(id) { cfg.riv = id; reset(); light(1); store.set('val', cfg); render() }
function pickTrack(id) { setTrack(id); store.set('val', cfg); render() }
function thumb(t) {
  const [c, g] = mk(96, 40), k = t.keys[min(1, t.keys.length - 1)], G = ['#a8703f', '#5f4431', '#a39a90', '#565869', '#eef4fc', '#bfe3f2', '#b9bac2', '#c6a57c'][t.base]; for (let y = 0; y < 40; y++) { g.fillStyle = rgb(y < 20 ? mixc(k.top, k.mid, floor(y / 3) * 3 / 20) : mixc(k.mid, k.hor, min(1, floor((y - 20) / 2) / 7))); g.fillRect(0, y, 96, 1) }
  if (t.id === 'manen') { g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) g.fillRect(i * 37 % 96, i * 23 % 30, 1, 1); disc(g, [72, 11], 7, '#2a62b8'); disc(g, [70, 10], 3, '#4f9a58') } else disc(g, [68, 16], 5, rgb(k.sun))
  const b = t.H || (t.id === 'slump' ? null : build(t).H); g.fillStyle = rgb(k.ridge); for (let x = 0; x < 96; x++) { const y = 25 - 5 * sin(x / 9) - 3 * sin(x / 4 + 1); g.fillRect(x, y, 1, 40) } for (let x = 0; x < 96; x++) { const y = t.mode ? 12 + b[x * 27] * .021 : b ? 30 + (b[1500 + x * 9] - b[1900]) * .13 : 31 - 4 * sin(x / 7); g.fillStyle = G; g.fillRect(x, y, 1, 40); g.fillStyle = t.theme === 'skog' || t.theme === 'arena' ? '#6f9a48' : '#ffffff55'; g.fillRect(x, y, 1, 1) }
  if (t.id === 'slump') { g.font = '32px "Jersey 15"'; g.fillStyle = '#fff'; g.fillText('?', 42, 30) } return c
}
const short = b => b.id === 'cafe' ? 'Café racer' : b.id === 'moped' ? 'Crescent' : b.name.replace(/^(KTM|Honda|Suzuki|Harley) /, '').replace(/^c/, 'C')
const LEVELS = [['Snäll', 'Rivalen håller igen lite.'], ['Jämn', 'Rivalen anpassas efter din hoj, så att det blir jämnt oavsett val.'], ['Tuff', 'Rivalen är lite snabbare än du borde vara.'], ['Äkta', 'Ingen hjälp åt något håll. Hojarna går så fort de går.']]

/* ---------- Föraren ---------- */
let who = 'you', part = 'hel'
const setLook = l => { GEAR[who] = cfg.looks[who] = l; store.set('val', cfg); render() }
const wear = (k, i, v) => { const l = copy(cfg.looks[who]); if (k === 'hud' || k === 'har') l[k] = v; else l[k][i] = v; setLook(l) }
/** Pilarna bläddrar bland det som visas: färdiga förare eller plagg. */
function stepLook(n) {
  const l = cfg.looks[who], go = (list, i) => list[i < 0 ? (n > 0 ? 0 : list.length - 1) : (i + n + list.length) % list.length]
  if (part === 'hel') setLook(copy(go(PRESETS, PRESETS.findIndex(p => same(p.look, l))).look)); else { const a = PARTS[part].items; wear(part, 0, go(a, a.findIndex(q => q.id === l[part][0])).id) }
}
const pick = (on, label, f, ...inner) => { const e = document.createElement('button'); e.setAttribute('aria-pressed', on); if (label) e.setAttribute('aria-label', label); e.onclick = f; e.append(...inner); return e }
function swatches(name, list, now, f) { const d = document.createElement('div'), s = document.createElement('span'); s.textContent = name; d.className = 'farg'; d.append(s); const w = document.createElement('div'); list.forEach((q, i) => { const e = pick(i === now, `${name}: ${q.name}`, () => f(i)); e.style.setProperty('--c', q.c); e.title = q.name; w.append(e) }); d.append(w); return d }
function renderLook() {
  // Knapparna byggs om vid varje val, så fokus flyttas till samma plats efteråt.
  const box = $('forare'), all = () => [...box.querySelectorAll('button')], at = all().indexOf(document.activeElement), l = cfg.looks[who]
  for (const e of $('who').children) e.setAttribute('aria-pressed', e.dataset.w === who)
  for (const e of $('parts').children) e.setAttribute('aria-pressed', e.dataset.p === part)
  $('wear').replaceChildren(...(part === 'hel'
    ? PRESETS.map(p => pick(same(p.look, l), '', () => setLook(copy(p.look)), portrait(p.look), p.name))
    : PARTS[part].items.map(q => { const t = copy(l); t[part][0] = q.id; return pick(q.id === l[part][0], '', () => wear(part, 0, q.id), portrait(t, part), q.name) })))
  const rows = []; if (part !== 'hel') { const q = itemOf(part, l[part][0]); q.col.forEach((n, i) => n && rows.push(swatches(n, COLORS, l[part][i + 1], v => wear(part, i + 1, v)))); if (q.har) rows.push(swatches('Hår', HAIR.map((c, i) => ({ c, name: ['brunt', 'blont', 'svart', 'rött', 'grått'][i] })), l.har, v => wear('har', 0, v))); if (q.hud) rows.push(swatches('Hud', SKIN.map((c, i) => ({ c, name: `ton ${i + 1}` })), l.hud, v => wear('hud', 0, v))) }
  $('colors').replaceChildren(...rows); if (at >= 0) all()[at]?.focus({ preventScroll: true })
}
function buildMenu() {
  $('who').onclick = e => { const b = e.target.closest('button'); if (b?.dataset.w) { who = b.dataset.w; render() } else if (b) setLook(randomLook()) }
  $('parts').innerHTML = [['hel', 'Färdiga'], ...Object.entries(PARTS).map(([k, v]) => [k, v.name])].map(([k, n]) => `<button data-p="${k}">${n}</button>`).join(''); $('parts').onclick = e => { const b = e.target.closest('button'); if (b) { part = b.dataset.p; render() } }
  for (const b of BIKES) { const e = document.createElement('button'); e.dataset.id = b.id; const [c, g] = mk(120, 64); g.drawImage(IMG[b.id].full, 0, 0); e.append(c, short(b)); e.setAttribute('aria-label', b.name); e.onclick = () => pickBike(b.id); $('bikes').append(e) }
  for (const b of [{ id: 'auto', name: 'Passande' }, ...BIKES]) { const e = document.createElement('button'), [c, g] = mk(120, 64); e.dataset.id = b.id; if (IMG[b.id]) g.drawImage(IMG[b.id].full, 0, 0); else { g.font = '44px "Jersey 15"'; g.fillStyle = '#21152f'; g.fillText('?', 51, 48) } e.append(c, short(b)); e.setAttribute('aria-label', b.name); e.onclick = () => pickRival(b.id); $('rivals').append(e) }
  $('lvls').innerHTML = LEVELS.map((l, i) => `<button data-l="${i}">${l[0]}</button>`).join(''); $('lvls').onclick = e => { const b = e.target.closest('button'); if (b) { cfg.lvl = +b.dataset.l; pickRival(cfg.riv) } }
  $('nolla').onclick = () => { cfg.tunes[cfg.bike] = { ...STD }; pickBike(cfg.bike) }
  for (const t of TRACKS) { const e = document.createElement('button'); e.dataset.id = t.id; e.append(thumb(t), t.name, document.createElement('small')); e.onclick = () => pickTrack(t.id); $('tracks').append(e) }
  $('sets').innerHTML = TUNE.map(s => `<div class="set"><span>${s.name}</span><div class="opts">${s.options.map(o => `<button data-k="${s.key}" data-i="${o[2]}">${o[0]}</button>`).join('')}</div><small></small></div>`).join('')
  $('sets').onclick = e => { const b = e.target.closest('button'); if (b) { tune()[b.dataset.k] = +b.dataset.i; reset(); store.set('val', cfg); render() } }
  for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => setTab(b.dataset.tab)
}
function render() {
  for (const b of document.querySelectorAll('[data-tab]')) { b.setAttribute('aria-selected', b.dataset.tab === tab); $(b.dataset.tab).hidden = b.dataset.tab !== tab }
  for (const e of $('bikes').children) e.setAttribute('aria-pressed', e.dataset.id === cfg.bike)
  for (const e of $('tracks').children) { e.setAttribute('aria-pressed', e.dataset.id === cfg.track); const r = e.dataset.id === 'slump' ? null : store.get(`rekord:${e.dataset.id}:${cfg.bike}`), ref = TIMES[e.dataset.id]?.[cfg.bike], hp = e.dataset.id === 'hopp', m = r && ref ? medals(TRACKS.find(q => q.id === e.dataset.id)).find(q => r.t <= ref * q[3]) : hp && r ? JUMPS.find(q => r.t >= HOPP[cfg.bike] * q[3]) : null; e.lastChild.textContent = r && hp ? `${sv(r.t)} m${m ? ', ' + m[0].toLowerCase() : ''}` : r ? `${sv(r.t, 2)} s${m ? ', ' + m[0].toLowerCase() : ''}` : 'inget rekord' }
  for (const e of $('sets').querySelectorAll('button')) e.setAttribute('aria-pressed', tune()[e.dataset.k] === +e.dataset.i)
  TUNE.forEach((s, i) => { $('sets').children[i].querySelector('small').textContent = s.options.find(o => o[2] === tune()[s.key])[1] }); $('tname').textContent = `${bike().name} minns sin egen trim.`
  for (const e of $('rivals').children) e.setAttribute('aria-pressed', e.dataset.id === cfg.riv)
  for (const e of $('lvls').querySelectorAll('button')) e.setAttribute('aria-pressed', cfg.lvl === +e.dataset.l); $('ltext').textContent = LEVELS[cfg.lvl][1]
  const b = bike(); if (tab === 'forare') renderLook(); $('info').hidden = tab === 'trimma' || tab === 'forare' || tab === 'rival'; $('bars').hidden = tab !== 'hoj'; $('bname').textContent = tab === 'bana' ? T.name : b.name; $('btext').textContent = tab === 'bana' ? T.text : b.text
  $('bars').innerHTML = BARS.map(([n, f]) => { const k = range(f, f(b)); return `<span>${n}</span><i role="img" aria-label="${k} av 10">${Array.from({ length: 10 }, (_, i) => `<b${i < k ? ' class="f"' : ''}></b>`).join('')}</i>` }).join('')
}
function mute() { sound.toggle(); for (const i of ['snd', 'msnd']) $(i).textContent = sound.on ? 'Ljud på' : 'Ljud av'; $('snd').setAttribute('aria-pressed', sound.on); if (state !== 'menu') document.activeElement?.blur() }
$('snd').onclick = $('msnd').onclick = mute; $('stop').onclick = pause; $('go').onclick = resume; $('start').onclick = $('again').onclick = $('re').onclick = go; $('tomenu').onclick = $('quit').onclick = toMenu

// Typsnittet läggs in som data. Går det inte kör spelet vidare med webbläsarens eget.
async function loadFont() { try { const f = new FontFace('Jersey 15', Uint8Array.from(atob(FONT), c => c.charCodeAt(0))); document.fonts.add(await f.load()) } catch { /* reservtypsnittet duger */ } }
await Promise.race([loadFont(), new Promise(r => setTimeout(r, 1500))]); loadBikes()
size(); buildMenu(); $('fel').hidden = true; document.querySelector('.tabs').hidden = false; setTrack(cfg.track); show('menu'); render(); requestAnimationFrame(frame)
if (location.protocol === 'file:') self.__t = { get P() { return P }, get V() { return V }, get s() { return state }, get T() { return raceT }, get deco() { return deco }, get ghost() { return ghostNow() }, adv, go, light, pickBike, pickTrack, setTab, cfg, GEAR, draw: () => { light(1); draw(T, deco, P, V, ghostNow(), scr, cv); hud() }, at(x) { P = newBike(x, P.s); V.x = x - 70; V.y = ht(V.x) - 20; cam.x = x; cam.y = P.y; light(1) }, rain(v) { world.rain = v } }

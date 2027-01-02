// Ritar föraren plagg för plagg, utifrån lederna i physics.js och kläderna i looks.js.
import { max, hypot, hex, mixc, mix } from './util.js'
import { mk, poly, disc, limb } from './art.js'
import { COLORS, SKIN, HAIR } from './looks.js'

const INK = '#2a2630', memo = {}
const tone = (c, to, t) => memo[c + to + t] ||= '#' + mixc(hex(c), hex(to), t).map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
const dark = (c, t = .32) => tone(c, '#1a1030', t), lite = (c, t = .3) => tone(c, '#ffffff', t)
const off = (q, x, y) => [q[0] + x, q[1] + y], at = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
// Mönster som upprepas. De följer förarens egen bild, så de ligger still på tyget.
const pat = (g, key, w, h, f) => memo[key] ||= (() => { const [c, q] = mk(w, h); f((col, x, y, a = 1, b = 1) => { q.fillStyle = col; q.fillRect(x, y, a, b) }); return g.createPattern(c, 'repeat') })()
const check = (g, a, b) => pat(g, 'rut' + a + b, 6, 6, f => { f(a, 0, 0, 6, 6); f(tone(a, b, .5), 0, 0, 2, 6); f(tone(a, b, .5), 0, 0, 6, 2); f(b, 0, 0, 2, 2); f(lite(a, .25), 4, 0, 1, 6) })
const flower = (g, a, b) => pat(g, 'blom' + a + b, 9, 8, f => { f(a, 0, 0, 9, 8); for (const [x, y] of [[1, 1], [6, 5]]) { f(b, x, y - 1, 1, 3); f(b, x - 1, y, 3, 1); f(lite(b, .7), x, y) } f(dark(a, .25), 5, 1, 2, 1); f(dark(a, .25), 1, 6, 2, 1) })
/** Ett band tvärs över en arm eller ett ben. */
const band = (g, a, b, t, w, c, l = 2) => { const d = hypot(b[0] - a[0], b[1] - a[1]) || 1; const p = at(a, b, t), q = at(a, b, t + l / d), nx = -(b[1] - a[1]) / d * w / 2, ny = (b[0] - a[0]) / d * w / 2; poly(g, [[p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [p[0] - nx, p[1] - ny]], c) }

/* ---------- Ben ---------- */
function legs(g, [id, a, b], skin, hip, kn, ft, back) {
  const fx = ft[0] - kn[0], fy = ft[1] - kn[1], fd = hypot(fx, fy) || 1, nx = fy / fd, ny = -fx / fd, toe = [ft[0] + max(.5, nx) * 7, ft[1] + ny * 7 + 1]
  const shoe = (c, w = 4.6) => { limb(g, ft, toe, w, c); if (!back) limb(g, off(ft, 0, 2.2), off(toe, 0, 1.8), 1, INK) }, hl = c => limb(g, off(hip, -1, -2), off(kn, 0, -2), 2, c, 1.4)
  if (back) {
    const A = dark(a, .55), S = dark(skin, .4), bare = id === 'shorts' || id === 'kilt'
    limb(g, hip, kn, id === 'rymd' ? 8.5 : 7, A, bare ? 7 : 6); if (bare) limb(g, kn, ft, 4.6, S, 3.8); else limb(g, kn, ft, id === 'rymd' ? 7.5 : 5.5, id === 'kross' ? '#1a1822' : A); shoe('#1a1822', 4); return
  }
  if (id === 'kross') {
    limb(g, hip, kn, 9, a, 7); hl(lite(a, .18)); limb(g, kn, ft, 7, '#ece8e2', 6); limb(g, off(kn, 1.5, 2), off(ft, 1.5, -2), 1.6, b); shoe(INK); disc(g, kn, 3.4, b)
  } else if (id === 'rymd') {
    limb(g, hip, kn, 11, a, 9.5); hl(lite(a, .5)); limb(g, kn, ft, 9.5, a, 8); band(g, hip, kn, .45, 10.5, dark(a, .2), 1.4); band(g, hip, kn, .8, 10.5, b); band(g, kn, ft, .4, 9, dark(a, .2), 1.4); band(g, kn, ft, .7, 8.6, b); shoe('#8b93a5', 6.4)
  } else if (id === 'shorts') {
    limb(g, kn, ft, 5.6, skin, 4.4); disc(g, kn, 3.1, skin); limb(g, at(kn, ft, .25), at(kn, ft, .7), 1.2, dark(skin, .18)); limb(g, at(hip, kn, .6), kn, 6.4, skin); limb(g, hip, at(hip, kn, .68), 9.6, a, 9); band(g, hip, kn, .66, 10, dark(a, .25), 2); hl(lite(a, .22)); limb(g, at(kn, ft, .78), ft, 5, '#f4f1ea'); shoe(b, 5)
  } else if (id === 'kilt') {
    limb(g, kn, ft, 5.6, skin, 4.6); disc(g, kn, 3.1, skin); limb(g, at(kn, ft, .42), ft, 6, '#ece4d2', 5); band(g, kn, ft, .42, 7, a, 2)
    const e = at(hip, kn, .86), t = check(g, a, b); poly(g, [off(hip, -6, -5), off(hip, 5, -6), off(e, 3, -5.5), off(e, 2, 6.5), off(hip, -5, 7)], t); limb(g, off(e, 2.5, -5), off(e, 1.5, 6), 1.2, dark(a)); limb(g, off(at(hip, kn, .45), 0, -5), off(at(hip, kn, .45), 0, 6), 1, dark(a, .2)); shoe('#5a3a26', 5)
  } else {
    const w = id === 'mjukis' ? 9.6 : 9, s = id === 'mjukis' ? 7.8 : id === 'skinn' ? 6.4 : 7.2
    limb(g, hip, kn, w, a, s + .4); limb(g, kn, ft, s, a, s - .4); hl(lite(a, id === 'skinn' ? .45 : .2)); limb(g, off(at(kn, ft, .15), -2, 0), off(at(kn, ft, .8), -1.6, 0), 1.3, dark(a, .25))
    if (id === 'jeans') { disc(g, kn, 2.2, lite(a, .25)); band(g, kn, ft, .8, 7.8, lite(a, .5), 2); shoe(b, 5.4) }
    if (id === 'skinn') { limb(g, off(hip, 0, 1.5), off(kn, 0, 1.2), 1.8, b); limb(g, off(kn, 1, 1.5), off(ft, 1, -3), 1.8, b); band(g, kn, ft, .62, 7.2, dark(a, .45), 2); shoe(INK, 5.4) }
    if (id === 'arbete') { const m = at(hip, kn, .5); poly(g, [off(m, -3, -1), off(m, 3, -1), off(m, 3, 4.5), off(m, -3, 4.5)], dark(a, .25)); poly(g, [off(m, -3, -1), off(m, 3, -1), off(m, 3, .4), off(m, -3, .4)], lite(a, .2)); disc(g, kn, 3.6, b); band(g, kn, ft, .55, 7.4, '#f2f0d0', 2.4); shoe('#8a5a36', 5.6) }
    if (id === 'mjukis') { for (const q of [0, 2.6]) { limb(g, off(hip, 0, q), off(kn, 0, q - .4), 1, b); limb(g, off(kn, q - .8, 1), off(at(kn, ft, .8), q - .8, 0), 1, b) } band(g, kn, ft, .82, 6.4, dark(a, .2), 2); shoe('#f4f1ea', 5) }
  }
}

/* ---------- Överkropp och armar ---------- */
const BARE = { vast: 0, tshirt: .62, hawaii: .78 }
function arm(g, [id, a, b], skin, sl, el, ha, back) {
  const d = back ? c => dark(c, .36) : c => c, bare = BARE[id], w = back ? 5 : 6.4
  if (id === 'rymd') { limb(g, sl, el, w + 2, d(a), w + 1); limb(g, el, ha, w + .6, d(a), w - .6); if (!back) { band(g, sl, el, .55, 8.4, b); band(g, el, ha, .35, 7, dark(a, .2), 1.4) } disc(g, ha, 3.2, d('#8b93a5')); return }
  if (bare !== undefined) {
    limb(g, sl, el, w - .8, d(skin), w - 1.8); limb(g, el, ha, w - 1.8, d(skin), 3.4)
    if (!back) limb(g, off(sl, 1, 1.5), off(el, -.5, 1.4), 1, dark(skin, .18)); if (!back && id === 'vast') { const m = at(el, ha, .45); disc(g, m, 1.3, '#4a5f8a'); band(g, sl, el, .5, 5.2, '#4a5f8a', 1.4) }
    if (bare) { limb(g, sl, at(sl, el, bare), w + .4, id === 'hawaii' && !back ? flower(g, a, b) : d(a), w + 1); if (!back) band(g, sl, el, bare + .02, w + 1.4, dark(a, .25), 1.2) }
    disc(g, ha, back ? 2 : 2.2, d(skin)); return
  }
  if (id === 'kross') { limb(g, sl, el, w, d(back ? b : a), w - 1); limb(g, el, ha, w - 1.4, d(b), 4.2) }
  else {
    const t = id === 'flanell' && !back ? check(g, a, b) : d(a); limb(g, sl, el, w + (id === 'huv' ? .8 : 0), t, w - .6); limb(g, el, ha, w - .6, t, 4.4)
    if (!back) { limb(g, off(sl, 0, 2.6), off(el, -1, 2.2), 1, dark(a, .3)); if (id === 'skinn') { limb(g, off(sl, 0, -1), off(el, 0, -1), 1.5, b); band(g, el, ha, .05, 5.6, lite(a, .2), 1.4) } if (id === 'huv') band(g, el, ha, .8, 5.4, dark(a, .25), 2); if (id === 'flanell') band(g, el, ha, .78, 5.2, dark(a, .35), 2) }
  }
  disc(g, ha, 2.4, d(INK))
}
function torso(g, [id, a, b], skin, hip, sl, hd) {
  // Uppåt längs ryggen och framåt mot styret, så att detaljerna följer med när föraren lutar.
  const d = hypot(sl[0] - hip[0], sl[1] - hip[1]) || 1, ux = (sl[0] - hip[0]) / d, uy = (sl[1] - hip[1]) / d, R = (t, x) => [hip[0] + ux * d * t - uy * x, hip[1] + uy * d * t + ux * x]
  const neck = (c, w = 6) => limb(g, R(.96, 0), at(sl, hd, .6), w, c, w - .6), body = (c, w = 0) => limb(g, hip, sl, 10.5 + w, c, 14 + w), fold = () => { limb(g, R(.1, -3.4), R(.75, -5), 1.6, dark(id === 'kross' ? b : a, .25)) }
  if (id === 'kross') { body(a); limb(g, R(.5, 0), hip, 9, b, 9); limb(g, R(.5, -2.4), R(0, -2.2), 1.6, dark(b)); return }
  if (id === 'rymd') { limb(g, R(.15, -7), R(.9, -9), 8, '#aeb4c4'); limb(g, R(.2, -9.6), R(.85, -11.6), 1.6, '#e6e8f0'); body(a, 2); limb(g, R(.1, -4), R(.8, -5.4), 1.6, dark(a, .2)); poly(g, [R(.72, 0), R(.72, 6), R(.42, 5.4), R(.42, -.4)], '#757d91'); poly(g, [R(.68, 1), R(.68, 3), R(.6, 3), R(.6, 1)], b); poly(g, [R(.54, 1), R(.54, 4.6), R(.47, 4.4), R(.47, 1)], '#5fd0c0'); limb(g, R(.02, -5), R(.02, 5), 2, b); return }
  neck(skin)
  if (id === 'vast') { limb(g, R(0, 1), R(.95, 2), 9, '#efe9dd', 10.5); limb(g, R(0, -1.5), R(.96, -2), 8.4, a, 10); limb(g, R(.02, 3.2), R(.92, 3.6), 1.4, lite(a, .25)); limb(g, R(.05, -4.6), R(.8, -6), 1, lite(a, .18)); disc(g, R(.6, -3), 3.3, b); disc(g, R(.6, -3), 1.3, lite(b, .55)); return }
  if (id === 'huv') { body(a, 1); fold(); const h = at(sl, hd, .22); limb(g, off(h, -9, 5), off(h, -3, -1), 7, dark(a, .2), 8); limb(g, off(h, -8, -.6), off(h, 2, -2), 2.6, b); limb(g, R(.9, 4), R(.66, 5), 1, b); poly(g, [R(.36, 1), R(.36, 5.4), R(.1, 5), R(.1, .4)], dark(a, .2)); limb(g, R(.02, -4.4), R(.02, 4.4), 2, dark(a, .25)); return }
  if (id === 'skinn') { body(a); fold(); limb(g, R(.1, 2.6), R(.84, 4), 1.2, '#c3c9d6'); limb(g, R(.56, -5.6), R(.6, 6), 2.2, b); poly(g, [R(1, -4), R(1.14, 0), R(.98, 6), R(.82, 4.4)], lite(a, .2)); limb(g, R(.03, -4.4), R(.03, 4.4), 2, dark(a, .5)); return }
  if (id === 'flanell') { body(check(g, a, b)); fold(); limb(g, R(.05, 4), R(.85, 5), 1, dark(a, .4)); poly(g, [R(1.02, -3.6), R(1.13, 1), R(.98, 6), R(.88, 3)], lite(a, .25)); return }
  if (id === 'hawaii') { body(flower(g, a, b), .6); fold(); poly(g, [R(1.02, -3.4), R(1.14, 1), R(.96, 6.4), R(.86, 2.6)], lite(a, .45)); return }
  body(a); fold(); poly(g, [R(.74, .4), R(.76, 5.8), R(.5, 5), R(.48, -.2)], b); limb(g, R(.04, -4.4), R(.04, 4.4), 1.4, dark(a, .2)) // t-shirt
}

/* ---------- Huvud ---------- */
function head(g, [id, a, b], skin, hair, sl, hd) {
  // T(fram, ned) räknat från huvudets mitt.
  const ux = hd[0] - sl[0], uy = hd[1] - sl[1], u = hypot(ux, uy) || 1, X = -uy / u, Y = ux / u, T = (p, q) => [hd[0] + p * X - q * Y, hd[1] + p * Y + q * X], P = (c, ...v) => { const o = []; for (let i = 0; i < v.length; i += 2) o.push(T(v[i], v[i + 1])); poly(g, o, c) }
  const face = (beard = 0) => {
    disc(g, T(.5, .5), 7, skin); P(skin, 5, -1, 9.6, 2, 9, 3.4, 5, 4); P(INK, 4.6, -1.6, 6.4, -1.6, 6.4, .8, 4.6, .8); P(dark(hair, .1), 3.8, -3.6, 7.4, -3.2, 7.4, -2.2, 3.8, -2.4)
    if (beard) { P(hair, -1, 1.4, 2, 2.6, 7.6, 3.6, 8, 6, 5, beard > 1 ? 14 : 9.6, 1, beard > 1 ? 11 : 8.6, -1.6, 6); P(dark(hair, .35), 5, 5, 8, 4.8, 8, 5.9, 5, 6) } else P(dark(skin, .35), 5, 5, 8.2, 4.6, 8, 5.8, 5.4, 6)
    P(dark(skin, .2), -1.6, -.4, .6, -.4, .6, 2.4, -1.6, 2.4)
  }
  const nape = () => { disc(g, T(-3, 0), 5.6, hair); P(hair, -7.6, -1, -2, -1, -2, 6, -6.4, 6) }
  const shade = c => { P(c, .6, -3, 9, -2.6, 9, 1, 6.4, 1.6, 2, 1); P(lite(c, .4), 5.6, -2, 7.8, -1.9, 7.6, -.8, 5.6, -.8) }, top = (c, r = 8.2) => { disc(g, T(0, -.6), r, c) }
  if (id === 'kross') { disc(g, hd, 8.3, a); P(a, 0, 1, 10, 1.6, 10, 6.6, 2, 8); P('#25203a', 2.6, -3.4, 8.8, -3.2, 9, 2, 2.6, 2); P('#8fd8ff', 5, -2.8, 8, -2.8, 7.4, -.6, 5, -.6); P(b, -2, -8.6, 12.5, -7.6, 12.5, -5.8, 0, -5); P(b, -7.4, -1.6, 0, -1.6, 0, .9, -7.4, .9); P(INK, 6, 4, 10, 3.8, 10, 5, 6, 5.2); return }
  if (id === 'integral') { disc(g, hd, 8.8, a); P(a, -4, 2, 9, 1, 9.4, 6, 6.6, 8.6, -3, 8.6); P('#1f2238', 1.4, -4.4, 8.2, -4, 9.4, .6, 8.8, 2, 1.4, 1.4); P('#7fc8f0', 4.6, -3.4, 7.8, -3.2, 8.4, -1.4, 5.2, -1.4); P(b, -8.4, -1.8, 0, -4.4, 0, -2, -8.4, .8); P(b, -7, 4.6, 8.8, 4, 8.4, 5.6, -6, 6.4); P(lite(a, .6), -3, -7.4, 2, -7.8, 2, -6.8, -3, -6.2); return }
  if (id === 'rymd') { disc(g, T(.4, 0), 10.2, a); disc(g, T(-.6, -1), 9.2, lite(a, .4)); P(INK, 0, -5.8, 7.6, -5.8, 10.4, 0, 8, 5.8, 0, 5.8); P(b, 1, -4.8, 7, -4.8, 9.4, 0, 7.2, 4.8, 1, 4.8); P(lite(b, .6), 2.4, -3.8, 6.2, -3.8, 4.4, .2, 2.4, 1.4); P('#8b93a5', -7.6, 8, 8, 8, 8, 10.4, -7.6, 10.4); disc(g, T(-5, 1), 2.2, dark(a, .25)); return }
  if (id === 'jet') { face(); disc(g, T(-1, -1.4), 8.4, a); P(skin, 2, -2, 9, -2, 8, 6, 3, 8); P(a, -8, 0, 2, -1, 2.6, 6, -4, 7); P(dark(skin, .35), 5, 5, 8, 4.8, 8, 5.9, 5.4, 6); P(INK, 2, -3.4, 8.6, -3, 9, 1.6, 2.4, 1.6); P('#ffb04a', 3.6, -2.4, 7.8, -2.2, 7.9, .7, 3.8, .7); P('#ffe2a8', 5.8, -2, 7.4, -2, 6.6, -.4, 5.4, -.4); P(b, -7.6, -3.8, 5.8, -6.4, 6.2, -4.6, -8, -1.6); P(INK, -7.8, .2, 2.4, -1.6, 2.4, -.2, -7.6, 1.6); return }
  if (id === 'potta') { nape(); face(2); disc(g, T(-.4, -2.6), 7.8, a); P(skin, 1.6, -2.2, 8, -2.2, 8, 1.4, 1.6, 1.4); P(dark(a, .4), -8, -2.8, 7.8, -2.8, 7.8, -1.4, -8, -1.2); P(lite(a, .45), -2, -9, 3, -8.6, 3.8, -7.2, -2, -7.4); shade(b); P(b, -5, -1.4, 2, -1.8, 2, -.6, -5, 0); P(INK, -2.4, -1, -1.2, -1, 1.4, 7, .2, 7); return }
  if (id === 'svall') { P(hair, -9, -4, -1, -6, 1, 4, -4, 17, -8, 20, -7.6, 14, -12, 15, -9.6, 8); P(dark(hair, .25), -7, 4, -5.6, 4, -6.4, 14, -7.4, 15); face(); disc(g, T(-1.6, -3.6), 7, hair); P(hair, -8, -4, 0, -5, 0, 3.6, -5, 6, -8, 3); P(lite(hair, .3), -4, -9, 1, -9, 3, -7, -3, -7.6); P(skin, 1.8, -2.6, 7, -2.6, 7, .8, 1.8, .8); P(INK, 4.6, -1.6, 6.4, -1.6, 6.4, .8, 4.6, .8); P(b, -8.6, -4.4, 7, -5.2, 7.2, -2.9, -8.6, -2); P(b, -8, -4, -13, -1, -12, .6, -8, -2); return }
  // Resten bär något ovanpå håret.
  nape(); face({ viking: 2, tomte: 2, kon: 0, krona: 0, keps: 1, cowboy: 0 }[id])
  if (id === 'keps') { P(a, -7.8, -2, -7.2, -6, -4, -8.6, 2, -9, 6, -6.6, 7.2, -2.6); P(lite(a, .3), -3, -8.2, 2, -8.4, 3.4, -7, -2.4, -7); P(b, -7, -3.8, -13.4, -1.4, -13, .2, -6.6, -1.4); P(dark(a, .3), -7.6, -3, 7, -3.6, 7.2, -2.4, -7.6, -1.6) }
  if (id === 'cowboy') { P(a, -6.4, -4, -5.4, -11, -1, -12.4, 1, -11, 4, -12, 6.4, -4); P(dark(a, .25), -6.4, -4, -5.4, -11, -3.4, -11.6, -4, -4); P(b, -6.4, -6.2, 6.2, -6.2, 6.4, -4, -6.4, -4); P(a, -13, -6.4, -11, -6, -7, -4.4, 8, -4.4, 12, -6, 14, -6.6, 11, -3, 7, -2, -7, -2, -11, -3.4); P(lite(a, .25), -7, -4.4, 8, -4.4, 8, -3.6, -7, -3.6) }
  if (id === 'tomte') { P(a, -7.6, -3, -6, -9, -1, -11, 4, -8.6, 7, -3.4); P(a, -6, -9, -1, -11, -9, -11.6, -14, -6, -13, -2, -10, -5); P(dark(a, .25), -6, -8, -9.4, -9, -12, -5, -10.4, -5.4, -8, -7); disc(g, T(-12.6, -1), 2.9, b); P(b, -8.6, -4.6, 7.6, -5.2, 8, -2, -8.6, -1.4); P(dark(b, .15), -8.6, -2.4, 7.8, -3, 8, -2, -8.6, -1.4) }
  if (id === 'viking') { const horn = (o, c) => P(c, o - 3, -5, o - 6, -8, o - 7.4, -12, o - 6.4, -16, o - 4.6, -12.6, o - 1.6, -9.4, o + 1.8, -7.6); P(dark(b, .25), 2.4, -7, 6, -8.6, 8.4, -11.6, 8.6, -15.6, 6, -12.4, 3, -10.6, 0, -9); top(a); P(skin, 1.8, -2.4, 8, -2.4, 8, 1.4, 1.8, 1.4); P(INK, 4.6, -1.4, 6.4, -1.4, 6.4, .8, 4.6, .8); P(hair, -7.6, 1, -1, 1, -1, 7, -6, 8); P(dark(a, .35), -8.2, -3.6, 8, -3.6, 8.2, -1.8, -8.2, -1.6); P(dark(a, .2), 7, -3, 9.4, -3, 9.4, 1.6, 8, 1.6); horn(0, b); P(lite(b, .5), -6.2, -9, -6.6, -12, -5.6, -12, -4.8, -9.4) }
  if (id === 'kon') { P(a, -6.6, -4, -1.4, -20, 1.6, -20, 6.8, -4); P(dark(a, .2), -6.6, -4, -1.4, -20, -.4, -20, -3.6, -4); P(b, -4.6, -10, 4.8, -10, 6, -6.6, -5.8, -6.6); P(b, -2.6, -16, 2.8, -16, 3.6, -13.6, -3.4, -13.6); P(dark(a, .1), -9.6, -4.2, 9.8, -4.2, 9.8, -2.2, -9.6, -2.2); P(INK, -1.6, -1, -.6, -1, 2, 7.4, 1, 7.4) }
  if (id === 'krona') { disc(g, T(-1, -3), 6.6, hair); P(skin, 2, -2.6, 7.6, -2.6, 7.6, .8, 2, .8); P(INK, 4.6, -1.6, 6.4, -1.6, 6.4, .8, 4.6, .8); P(a, -7.4, -4, -8.6, -12, -4.4, -8.6, -.4, -14, 3.6, -8.6, 7.8, -12, 7, -4); P(a, -7.4, -7, 7.2, -7, 7, -3.4, -7.4, -3.4); P(dark(a, .28), -7.4, -4.6, 7, -4.6, 7, -3.2, -7.4, -3.2); for (const q of [-4.4, 0, 4.4]) disc(g, T(q, -6.4), 1, b); disc(g, T(-.4, -13.6), 1.4, lite(a, .5)) }
}

/** J är lederna [huvud, axel, höft, knä, fot, armbåge, hand] i pixlar. Bakre arm och ben ritas före hojen. */
export function rider(g, J, look, back) {
  const [hd, sl, hip, kn, ft, el, ha] = J, skin = SKIN[look.hud], piece = k => [look[k][0], COLORS[look[k][1]].c, COLORS[look[k][2]].c], o = q => off(q, 3, -1)
  if (back) { legs(g, piece('under'), skin, o(hip), o(kn), o(ft), true); arm(g, piece('over'), skin, o(sl), o(el), o(ha), true); return }
  legs(g, piece('under'), skin, hip, kn, ft); torso(g, piece('over'), skin, hip, sl, hd); head(g, piece('huvud'), skin, HAIR[look.har], sl, hd); arm(g, piece('over'), skin, sl, el, ha)
}

/** En liten bild till menyn: hela föraren eller bara det plagg det gäller. */
const CROP = { hel: [14, 10, 72, 90], huvud: [28, 10, 42, 42], over: [22, 24, 54, 54], under: [20, 48, 54, 54] }
export function portrait(look, crop = 'hel') {
  const [x, y, w, h] = CROP[crop], J = [[50, 34], [46, 44], [37, 68], [58, 71], [50, 92], [57, 58], [71, 53]].map(q => off(q, -x, -y)), [c, g] = mk(w, h), [o, k] = mk(w, h)
  rider(g, J, look, true); rider(g, J, look, false)
  k.drawImage(c, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#21152f'; k.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-over'; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(o, i, j); return c
}

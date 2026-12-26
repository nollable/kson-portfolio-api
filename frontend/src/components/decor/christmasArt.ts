import { pixelArt } from './pixels'

const RED = '#d63a45'
const GOLD = '#ffd166'
const GREEN = '#3fae62'
const BLUE = '#5aa9e6'

/** Släden med säcken. Åker åt höger, med tömmarna i framkanten. */
export const SLEIGH = pixelArt([
  '......GG...................',
  '....RRYYRR..BB.............',
  '....RRYYRR.BYYB............',
  '...ssRYYRssBYYBs...........',
  '..sssssssssssssss..........',
  '..sSsssssssssssss..........',
  '.ssSssssssssssSsss.........',
  '.ssSssssssssssSsss.......y.',
  '.ssSsssssssssSSsss......yry',
  'yyyyyyyyyyyyyyyyyyy.....yry',
  'rrrrrrrrrrrrrrrrrrrr...yrry',
  'rRRrrrrrrrrrrrrrrrrrrrrrrry',
  'rrRRrrrrrrrrrrrrrrrrrrrrry.',
  '.rrrrrrrrrrrrrrrrrrrrrrry..',
  '..ddddddddddddddddddddd....',
  '...k......k......k.........',
  '...k......k......k......kk.',
  'k..k......k......k.......kk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkk.',
], {
  s: '#b98a56', S: '#94683a', r: '#c22f3b', R: RED, d: '#8a1f2a', y: GOLD, Y: GOLD, G: GREEN, B: BLUE, k: '#c0c7d1',
})

const DEER = { b: '#a8713f', B: '#8a5930', a: '#dcc096', w: '#f3e6d2', e: '#1b1f27', n: '#ff4d4d', c: RED, y: GOLD, h: '#5d3b1f' }

/** Renens kropp. Benen ligger för sig, så att den kan springa. */
export const REINDEER = pixelArt([
  '.............a..a..a.a..',
  '.............aa.a.aa.a..',
  '..............aaa..aaa..',
  '................aa.a....',
  '...............bbaab....',
  '..............BBbbbbb...',
  '................bbebbbb.',
  '................bbbbbbnn',
  '...............bbbbbbwnn',
  '.w.............bbbbb....',
  '.ww..........cccccc.....',
  '.wbbbbbbbbbbbbccycc.....',
  '..bbbbbbbbbbbbbbybb.....',
  '..bbbbbbbbbbbbbbbbb.....',
  '..bbbbbbbbbbbbbbbb......',
  '..BbbbwwwwwwbbbbB.......',
], DEER)

export const LEGS_OUT = pixelArt([
  '.BBbb........bbbBB......',
  'BB.bb..........bbBBB....',
  'B..b.............b.BB...',
  'h.h...............h.h...',
], DEER)

export const LEGS_IN = pixelArt([
  '..BBbb......bbBB........',
  '...BBbb....bbBB.........',
  '.....Bb...bbB...........',
  '.....hh...hh............',
], DEER)

const GIFT = { r: '#c22f3b', R: '#e2525c', d: '#8a1f2a', y: GOLD, Y: '#ffe6a3', x: '#3d0f16' }

/** Locket ligger för sig, så att paketet kan öppnas. */
export const GIFT_LID = pixelArt([
  '..yy...yy...',
  '.y..y.y..y..',
  '..yyyyyyy...',
  'RRRRRYyRRRRR',
  'rrrrrYyrrrrr',
], GIFT)

export const GIFT_BOX = pixelArt([
  '.ddddYydddd.',
  '.rRrrYyrrrr.',
  '.rRrrYyrrrr.',
  '.rrrrYyrrrr.',
  '.rrrrYyrrrr.',
  '.rrrrYyrrrr.',
  '.ddddYydddd.',
], GIFT)

/** Drivan som paketet ligger i. */
export const SNOWDRIFT = pixelArt([
  '.......wwwwwwww.......',
  '....wwwwwwwwwwwwww....',
  '..wwwwwwwwwwwwwwwwww..',
  'swwwwwwwwwwwwwwwwwwwws',
], { w: '#e6edf6', s: '#9fb3cc' })

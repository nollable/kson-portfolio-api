import { spread } from './groundArt'
import { pixelArt, pixelTile } from './pixels'

const TWIG = pixelArt([
  'bbb..........................bbbbbbbbbbb........',
  'BBbbbbbb..............bbbbbbbbBBBBBBBBBbbbbbb...',
  '..BBBBBbbbbbb....bbbbbbBBBBBBB........BBBBBBbbbb',
  '.......BBBBBbbbbbbBBBBB....b..............b.BBBB',
  '..........b.BBBBBB.........bb.............bb....',
  '.........bb.................b..............b....',
  '.........b......................................',
], { b: '#8d6248', B: '#664332' })

const BLOSSOM = pixelArt([
  '.p.p.',
  'ppppp',
  '.pyp.',
  'ppdpp',
  '.p.p.',
], { p: '#ffc4dc', d: '#f29bbd', y: '#ffd166' })

const BUD = pixelArt(['.p.', 'ppd', '.g.'], { p: '#ffe3ee', d: '#f29bbd', g: '#8fbf5a' })
const LEAF = pixelArt(['.gg', 'ggG', 'gG.'], { g: '#a5d65f', G: '#6f9f3c' })

/** Grenen som hänger under menyn. */
export const BRANCH = pixelTile(48, 13, [
  { art: TWIG, x: 0, y: 0 },
  ...spread(LEAF, [[4, 3], [20, 5], [33, 3], [45, 4]]),
  ...spread(BLOSSOM, [[7, 6], [13, 1], [26, 5], [37, 0], [41, 6]]),
  ...spread(BUD, [[2, 1], [22, 0], [31, 2]]),
])

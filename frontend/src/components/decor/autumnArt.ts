import { grass, spread } from './groundArt'
import { pixelArt } from './pixels'

const LEAF = ['..l..', 'l.l.l', 'lldll', '.ldl.']
const PILE = pixelArt([
  '.........oo.........',
  '......yyoooory......',
  '....rryyyooorryy....',
  '..oorrrryyrrooyyyr..',
  '.yyooorryyyrrooorryy',
  'oyyyrroooyyrroorrryo',
], { o: '#e0702f', y: '#f0b13f', r: '#c8442f' })

/** Marken med en lövhög och några löv. */
export const FALLEN_LEAVES = grass('#7a6a34', '#4a3f22', 10, [
  { art: PILE, x: 12, y: 3 },
  ...spread(pixelArt(LEAF, { l: '#e0702f', d: '#9c4218' }), [[42, 5], [88, 5]]),
  ...spread(pixelArt(LEAF, { l: '#f0b13f', d: '#a8701c' }), [[52, 4], [76, 5]]),
  ...spread(pixelArt(LEAF, { l: '#c8442f', d: '#7f2418' }), [[63, 5], [3, 5]]),
])

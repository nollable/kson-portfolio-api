import { flower, grass, spread } from './groundArt'
import { pixelArt } from './pixels'

const POLE = { g: '#5fae4f', G: '#3d7d38', w: '#fffbea', y: '#ffd54a', b: '#5a7bf0' }

/** Stången med tvärslå och två kransar, klädd i löv. */
export const MAYPOLE = pixelArt([
  '...........w...........',
  '..........wyw..........',
  '...........w...........',
  '..........gGg..........',
  '..ggwgGggbgGgwggGgbgg..',
  '..gGgggGggggGggGgggGg..',
  '...g......gGg......g...',
  '..ggg.....ggg.....ggg..',
  '.gGwgg....Ggg....ggwGg.',
  'gg...gg...gGg...gg...gg',
  'wg...gy...ggb...yg...gw',
  'gg...gg...Ggg...gg...gg',
  '.ggbGg....gGg....gGbgg.',
  '..ggg.....gwg.....ggg..',
  '..........Ggg..........',
  '..........gGg..........',
  '..........ggG..........',
  '..........bgg..........',
  '..........gGg..........',
  '..........Ggg..........',
  '..........ggw..........',
  '..........gGg..........',
  '..........Ggg..........',
  '..........ggG..........',
  '..........ygg..........',
  '..........gGg..........',
  '..........Ggg..........',
  '..........ggG..........',
], POLE)

export const RIBBONS_LEFT = pixelArt([
  '........b.....y........',
  '........b.....y........',
  '.......b.....y.........',
  '.......b.....y.........',
  '........b.....y........',
  '........b.....y........',
], POLE)

export const RIBBONS_RIGHT = pixelArt([
  '........b.....y........',
  '........b.....y........',
  '.........b.....y.......',
  '.........b.....y.......',
  '........b.....y........',
  '........b.....y........',
], POLE)

export const MEADOW = grass('#58a04c', '#336b35', 11, [
  ...spread(flower('#fffbea', '#ffd54a'), [[5, 3], [38, 2], [71, 3]]),
  ...spread(flower('#7d95ff', '#c9d3ff'), [[14, 2], [48, 3], [84, 2]]),
  ...spread(flower('#ff8fb0', '#ffd54a'), [[24, 3], [61, 2]]),
])

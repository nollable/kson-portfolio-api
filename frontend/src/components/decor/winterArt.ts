import { spread } from './groundArt'
import { pixelArt, pixelTile } from './pixels'

const DRIFTS = pixelArt([
  '.........wwwwwwww...............................................',
  '.....wwwwwwwwwwwwwww.......................wwwwwwwwww...........',
  '..wwwwwwwwwwwwwwwwwwwww...............wwwwwwwwwwwwwwwwwww.......',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'sswwwwwsswwwwwwwsssswwwwwwwwsswwwwwwwwwssswwwwwwwwwsswwwwwwwwsss',
], { w: '#e6edf6', s: '#9fb3cc' })

const SPRUCE = pixelArt([
  '......w......',
  '.....wgw.....',
  '.....ggg.....',
  '....wgggG....',
  '...ggggggG...',
  '.....ggG.....',
  '....wwggG....',
  '...gggggGG...',
  '..ggggggggG..',
  '....gggGG....',
  '...wwwgggG...',
  '..gggggggGG..',
  '.gggggggggGG.',
  '......b......',
  '......b......',
], { w: '#e6edf6', g: '#2f6b5c', G: '#214d46', b: '#6b4a34' })

/** Drivor med några granar. */
export const SNOWY_GROUND = pixelTile(64, 18, [
  ...spread(SPRUCE, [[26, 1], [35, 2]]),
  { art: DRIFTS, x: 0, y: 13 },
])

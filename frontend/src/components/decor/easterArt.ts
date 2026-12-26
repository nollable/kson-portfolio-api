import { flower, grass, spread } from './groundArt'
import { pixelArt } from './pixels'

const HARE = { b: '#b08a68', B: '#87654a', w: '#f3e6d2', p: '#e9a3a3', e: '#1b1f27' }

/** Haren tittar åt höger. Hopkrupen mellan skutten. */
export const HARE_SHORT = pixelArt([
  '............bb.bb.....',
  '............bpbbpb....',
  '............bpbbpb....',
  '.............bpbbp....',
  '.............bbbbb....',
  '.............bbbbbb...',
  '............bbbbebbb..',
  '.....bbbbb..bbbbbbbp..',
  '...bbbbbbbbbbbbbbww...',
  '..bbbbbbbbbbbbbbww....',
  '.wbbbbbbbbbbbbbb......',
  'wwbBBbbbbbbbbbbb......',
  'wwBbbBbbbbbbbbb.......',
  '..BbbbBbbbbbbbb.......',
  '...bbbbB..bb.bb.......',
  '...BBBBBB.BBBBBB......',
], HARE)

/** Utsträckt mitt i ett skutt. */
export const HARE_LONG = pixelArt([
  '......................',
  '..........bbb.........',
  '.........bpppbb.......',
  '..........bbbppbb.....',
  '..........bbbbbbbb....',
  '...........bppbbebbb..',
  '.............bbbbbbbp.',
  '....bbbbbbbbbbbbbww...',
  '..bbbbbbbbbbbbbbww....',
  '.wbbbbbbbbbbbbbbb.....',
  'wwbbbbbbbbbbbbbbbb....',
  '.bbbbb.......bb.bbb...',
  'bbbb..........bb..bb..',
  'BB.............BB..BB.',
  '......................',
  '......................',
], HARE)

const EGG = { p: '#ff9ec4', P: '#e27aa6', y: '#fde047', w: '#fffbea', b: '#8fd3ff', x: '#3a1530' }

/** Övre halvan lyfts när ägget öppnas. */
export const EGG_TOP = pixelArt([
  '....pppp....',
  '...pwppppp..',
  '..pwwppppPp.',
  '..ypyypyypy.',
  '.yyyyyyyyyyy',
  '.yppyppyppyP',
  '.pp.ppp.pp.P',
], EGG)

export const EGG_BOTTOM = pixelArt([
  '.xxpxxxpxxpx',
  '.bbbbbbbbbbb',
  '.wbbwbbwbbwb',
  '.bbbbbbbbbbb',
  '.ppppppppppP',
  '..pppppppPP.',
  '...ppppPPP..',
], EGG)

/** Gräset framför det stora ägget. */
export const NEST = pixelArt([
  '..g..g...........g..g.',
  '.gg.gg.g..g..g.g.gg.gg',
  'gGggGgggggGgggggGggGgg',
  'GGGGGGGGGGGGGGGGGGGGGG',
], { g: '#7dbb52', G: '#4c8038' })

const smallEgg = (shell: string, stripe: string) => pixelArt([
  '.ee.',
  'eeee',
  'ssss',
  'eeee',
  'eeee',
  '.ee.',
], { e: shell, s: stripe })

export const EASTER_GRASS = grass('#6ca548', '#3f6e30', 10, [
  { art: smallEgg('#8fd3ff', '#fffbea'), x: 10, y: 3 },
  { art: smallEgg('#fde047', '#ff9ec4'), x: 16, y: 4 },
  { art: smallEgg('#ff9ec4', '#fde047'), x: 47, y: 3 },
  { art: smallEgg('#b8e986', '#fffbea'), x: 78, y: 4 },
  ...spread(flower('#c9a6ff', '#fde047'), [[31, 2], [66, 2]]),
  ...spread(flower('#fde047', '#ff9a3d'), [[60, 2], [89, 2]]),
])

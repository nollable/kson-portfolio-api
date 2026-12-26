import { grass } from './groundArt'
import { pixelArt } from './pixels'

const BAT = { b: '#8a63bd', B: '#5f4189', e: '#ffd166' }

export const BAT_UP = pixelArt([
  'b.............b',
  'bb...b...b...bb',
  'bbb..bb.bb..bbb',
  'Bbbbbbebebbbbbb',
  '.BbbbbbbbbbbbB.',
  '..B.BbbbbbB.B..',
  '......bbb......',
  '...............',
], BAT)

export const BAT_DOWN = pixelArt([
  '...............',
  '.....b...b.....',
  '.....bb.bb.....',
  '...bbbebebbb...',
  '.bbbbbbbbbbbbb.',
  'bbbBbbbbbbbBbbb',
  'bB..B.bbb.B..Bb',
  'B.............B',
], BAT)

interface Bat {
  /** Var den hänger, från vänster, när inget får röra sig. */
  rest: string
  /** Hur högt över botten, i pixlar i bilden. */
  up: number
  /** Hur lång tid en tur tar, och hur långt in i turen den börjar. */
  seconds: number
  start: number
}

export const BATS: Bat[] = [
  { rest: '14%', up: 17, seconds: 19, start: 4 },
  { rest: '38%', up: 12, seconds: 26, start: 16 },
  { rest: '61%', up: 18, seconds: 22, start: 8 },
]

const PUMPKIN_COLORS = { o: '#f58a2c', O: '#d06a17', d: '#96470c', y: '#ffe08a', s: '#5f8a3a', x: '#3b1a05' }

/** Locket ligger för sig, så att pumpan kan öppnas. */
export const PUMPKIN_LID = pixelArt([
  '.........ss.......',
  '........ss........',
  '.....OooooooO.....',
  '...OoooOooOoooO...',
  '..OooooOooOooooO..',
], PUMPKIN_COLORS)

export const PUMPKIN = pixelArt([
  '.OoxxxxxxxxxxxxoO.',
  'OoooOooooooooOoooO',
  'OoooOooooooooOoooO',
  'OoooOooooooooOoooO',
  'OoooOooooooooOoooO',
  'OoooOooooooooOoooO',
  'OoooOooooooooOoooO',
  'dOooOooooooooOooOd',
  '.dOooOooooooOooOd.',
  '..ddOOOOOOOOOOdd..',
  '...dddddddddddd...',
], PUMPKIN_COLORS)

/** Ljuset inuti, som fladdrar. */
export const PUMPKIN_FACE = pixelArt([
  '..................',
  '....yy......yy....',
  '...yyyy....yyyy...',
  '..................',
  '........yy........',
  '..yy..........yy..',
  '...yyy.yyyy.yyy...',
  '....yyyy..yyyy....',
  '......yy..yy......',
  '..................',
  '..................',
], PUMPKIN_COLORS)

const STONE = pixelArt([
  '..ssss..',
  '.ssssss.',
  '.sSSSss.',
  '.ssSsss.',
  '.ssSsss.',
  '.ssssss.',
  '.ssssss.',
], { s: '#6c6480', S: '#3f394f' })

const CROSS = pixelArt([
  '..ss..',
  'ssssss',
  '..ss..',
  '..ss..',
  '..ss..',
], { s: '#6c6480' })

export const GRAVEYARD = grass('#4f4270', '#2f2548', 10, [
  { art: STONE, x: 20, y: 1 },
  { art: CROSS, x: 57, y: 3 },
])

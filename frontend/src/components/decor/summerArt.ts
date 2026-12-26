import { flower, grass, spread } from './groundArt'
import { pixelArt } from './pixels'

const BODY = '#e6edf6'

/** Fjärilens två lägen: utfällda och hopfällda vingar. */
export const butterfly = (wing: string, edge: string) => ({
  open: pixelArt([
    '...b.b...',
    'eww.b.wwe',
    'ewwwbwwwe',
    '.ewwbwwe.',
    '..ewbwe..',
    '.ewwbwwe.',
    '..ee.ee..',
  ], { w: wing, e: edge, b: BODY }),
  folded: pixelArt([
    '...b.b...',
    '..ewbwe..',
    '..ewbwe..',
    '...wbw...',
    '...ebe...',
    '...wbw...',
    '....e....',
  ], { w: wing, e: edge, b: BODY }),
})

interface Butterfly {
  /** Från vänster. */
  at: string
  /** Hur högt över botten, i pixlar i bilden. */
  up: number
  wing: string
  edge: string
  /** Sekunder in i slingan, så att de inte flyger i takt. */
  start: number
}

export const BUTTERFLIES: Butterfly[] = [
  { at: '12%', up: 11, wing: '#ff9a5a', edge: '#c65a22', start: 0 },
  { at: '36%', up: 14, wing: '#ffe58a', edge: '#d9a92b', start: 5 },
  { at: '62%', up: 11, wing: '#8fd3ff', edge: '#3f8fc9', start: 9 },
  { at: '84%', up: 13, wing: '#ff9ec4', edge: '#cf5f90', start: 3 },
]

export const SUMMER_GRASS = grass('#4f9a5a', '#2c6648', 11, [
  ...spread(flower('#ffd54a', '#8a5a1c'), [[9, 3], [56, 2]]),
  ...spread(flower('#fffbea', '#ffd54a'), [[28, 2], [77, 3]]),
  ...spread(flower('#ff7f6b', '#5c1a1a'), [[42, 3], [88, 3]]),
])

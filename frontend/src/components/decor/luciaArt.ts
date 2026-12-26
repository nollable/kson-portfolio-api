import { type Piece, pixelArt, type PixelArt, pixelTile } from './pixels'

const WIDTH = 72
const HEIGHT = 24

/** Ljusen från vänster: mitten av ljuset och hur högt det är. */
const PLACES: [center: number, tall: number][] = [[8, 7], [20, 11], [32, 8], [44, 12], [56, 9], [66, 6]]

const candle = (tall: number) => pixelArt([
  '...k...',
  '..www..',
  ...Array.from({ length: tall - 2 }, (_, i) => (i === 1 ? '..wws..' : '..wss..').replace('wss', i % 3 ? 'wws' : 'www')),
  'ggggggg',
  '.GGGGG.',
], { k: '#3b2a12', w: '#fbf3df', s: '#dccba4', g: '#e0a83c', G: '#96691c' })

const FLAME = { o: '#ff9a3d', y: '#ffd166', w: '#fff6d8' }
const LEFT = pixelArt(['.o...', '.oy..', '.yyo.', 'oywyo', '.ywy.'], FLAME)
const RIGHT = pixelArt(['...o.', '..yo.', '.oyy.', 'oywyo', '.ywy.'], FLAME)
const HALO = pixelArt([
  '....hhhhh....',
  '..hhhhhhhhh..',
  '.hhhHHHHHhhh.',
  '.hhHHHHHHHhh.',
  'hhHHHHHHHHHhh',
  'hhHHHHHHHHHhh',
  'hhHHHHHHHHHhh',
  '.hhHHHHHHHhh.',
  '.hhhHHHHHhhh.',
  '..hhhhhhhhh..',
  '....hhhhh....',
], { h: '#ffb34718', H: '#ffb34730' })

/** Samma bild vid varje veke. up är hur långt över ljuset den börjar. */
const atWicks = (art: PixelArt, up: number): Piece[] =>
  PLACES.map(([center, tall]) => ({ art, x: center - Math.floor(art.width / 2), y: HEIGHT - tall - 2 - up }))

export const CANDLES = pixelTile(WIDTH, HEIGHT, PLACES.map(([center, tall]) => ({ art: candle(tall), x: center - 3, y: HEIGHT - tall - 2 })))
export const FLAMES_LEFT = pixelTile(WIDTH, HEIGHT, atWicks(LEFT, 5))
export const FLAMES_RIGHT = pixelTile(WIDTH, HEIGHT, atWicks(RIGHT, 5))
export const GLOW = pixelTile(WIDTH, HEIGHT, atWicks(HALO, 8))

import type { Pen } from '../pen'
import { drawArt } from './art'

interface Point { x: number; y: number }

/** En promenad i rummet. Var katten är räknas ut av klockan, så att canvasen och knappen alltid är på samma ställe. */
export interface Walk {
  from: Point
  to: Point
  /** performance.now() när promenaden började. */
  since: number
  /** Sekunder. 0 med prefers-reduced-motion. */
  seconds: number
}

/** Kattens plats i däcket. y är golvet under tassarna, x är vänsterkanten. */
export const BED: Point = { x: 505, y: 188 }
/** Dit den går när den väcks. Därefter blir det någonstans längst fram i garaget. */
const FIRST_STOP: Point = { x: 640, y: 400 }
const SPEED = 60

const progressOf = ({ since, seconds }: Walk, now: number): number =>
  (seconds === 0 ? 1 : Math.max(0, Math.min(1, (now - since) / 1000 / seconds)))

export function catAt(walk: Walk | null, now: number): Point {
  if (!walk) return BED
  const done = progressOf(walk, now)
  return { x: walk.from.x + (walk.to.x - walk.from.x) * done, y: walk.from.y + (walk.to.y - walk.from.y) * done }
}

export const isWalking = (walk: Walk | null, now: number): boolean => walk !== null && progressOf(walk, now) < 1

/** Nästa promenad, från där katten är nu. */
export function nextWalk(before: Walk | null, now: number, still: boolean, random: () => number = Math.random): Walk {
  const from = catAt(before, now)
  const to = before ? { x: 180 + random() * 380, y: 395 + random() * 12 } : FIRST_STOP
  return { from, to, since: now, seconds: still ? 0 : Math.hypot(to.x - from.x, to.y - from.y) / SPEED }
}

const COLORS = { o: '#f0a046', d: '#c8742a', w: '#fff4e4', k: '#1b2230', p: '#f59ab0', n: '#e2607e' }
/** Så stor är katten när den är vaken. Bilden tittar åt vänster, med tassarna längst ner. */
export const CAT = { width: 29, height: 21 }

const HEAD = [
  '.o.........o.', '.oo.......oo.', '.opo.....opo.', '.oooododoooo.', 'ooooododooooo', 'ooooooooooooo', 'ookwoooookwoo',
  'ookkoooookkoo', 'opkkownwokkpo', 'ppowwwwwwwopp', '.owwwkwkwwwo.', '..owwwwwwwo..',
]
const BLINK: Readonly<Record<number, string>> = { 6: 'ooooooooooooo', 7: 'ooooooooooooo', 8: 'opkkownwokkpo' }
const BODY = [
  '..oodoodood....', '.ooodoodoodoo..', 'ooooodoodoodoo.', 'oooooooooooooo.', 'ooooooooooooooo', 'wwoooooooooooo.', 'wwwwwwwwwooooo.',
]
const LEGS = [
  ['.oo.oo...oo.oo.', '.oo.oo...oo.oo.', '.ww.ww...ww.ww.'],
  ['..oooo....oooo.', '.oo..oo..oo..oo', '.ww..ww..ww..ww'],
]
const TAILS = [
  ['..oo.', '.dood', '.oo.o', '.dd..', '.oo..', '..oo.', '..dd.', '.ooo.', 'ooo..'],
  ['.oo..', 'dood.', 'oo...', '.dd..', '..oo.', '..oo.', '..dd.', '.ooo.', 'ooo..'],
]
const ASLEEP = [
  '............oodoodoo......', '..........ooodoodoodoo....', '.o.....o.oooodoodoodooo...', '.oo...ooooooodoodoodoooo..',
  '.opo.opooooooooooooooooooo', 'ooododoooooooooooooooooooo', 'oooooooooooooooooooooooooo', 'okkoookkooooooooooooooodoo',
  'ppownwoppooooooooooodoodoo', '.owwwwwo.wwoodoodoodoodoo.', '..ooooo..wwoooooooooooo...',
]

function santaHat(pen: Pen, x: number, y: number) {
  pen.rect(x, y, 9, 2, '#fff')
  pen.rect(x + 1, y - 2, 7, 2, '#e23a22')
  pen.rect(x + 2, y - 4, 5, 2, '#e23a22')
  pen.rect(x + 5, y - 5, 4, 2, '#e23a22')
  pen.rect(x + 8, y - 4, 3, 3, '#fff')
}

/** Ett litet z som stiger och försvinner medan den sover. */
function snore(pen: Pen, x: number, y: number, time: number) {
  const rise = (time % 3) / 3
  pen.faded(0.8 * (1 - rise), () => drawArt(pen, ['zzzz', '..z.', '.z..', 'zzzz'], { z: '#eef4fb' }, x - rise * 5, y - rise * 12))
}

/** time är rummets egna sekunder, för andningen och svansen. now är klockan som promenaden följer. */
export function drawCat(pen: Pen, walk: Walk | null, hat: boolean, time: number, now: number): void {
  const { x, y } = catAt(walk, now)
  if (!walk) {
    const breath = time % 3 > 1.5 ? 1 : 0
    // Ryggen höjs, men huvudet och tassarna ligger stilla.
    if (breath) drawArt(pen, ASLEEP.slice(0, 2), COLORS, x, y - ASLEEP.length - 1)
    drawArt(pen, ASLEEP, COLORS, x, y - ASLEEP.length)
    if (hat) santaHat(pen, x, y - 9)
    if (time > 0) snore(pen, x - 2, y - 14, time)
    return
  }
  const right = walk.to.x > walk.from.x
  const walking = isWalking(walk, now)
  const pace = walking ? Math.floor(((now - walk.since) / 1000) * 7) % 2 : 0
  const top = Math.round(y) - CAT.height
  const part = (rows: string[], dx: number, dy: number) =>
    drawArt(pen, rows, COLORS, Math.round(x) + (right ? CAT.width - dx - rows[0].length : dx), top + dy, right)
  part(TAILS[Math.floor(time * (walking ? 4 : 1.5)) % 2], 24, 3)
  part(BODY, 11, 11)
  part(LEGS[pace], 11, 18)
  part(time % 4 > 3.85 ? HEAD.map((row, i) => BLINK[i] ?? row) : HEAD, 0, 4 - pace)
  if (hat) santaHat(pen, Math.round(x) + (right ? 18 : 2), top + 6 - pace)
}

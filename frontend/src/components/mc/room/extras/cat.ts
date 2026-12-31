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

/** Kattens plats på trälådan. */
export const BED: Point = { x: 506, y: 182 }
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

const COLORS = { o: '#e8963c', d: '#b86a20', w: '#fff2df', k: '#1b2230' }
const ASLEEP = ['....oooooo....', '..oodoodoooo..', '.oooodoodooooo', 'ooooooooooookk', 'owooooooooowoo', '.oooooooooooo.']
const AWAKE = ['o.o........o', 'ooo.........o', 'okok.......oo', 'owoooodoodoo.', '.oooodoodooo.', '.oooooooooo..']
const LEGS = ['.o..o..o..o.', '..o.o..o.o..']

function santaHat(pen: Pen, x: number, y: number) {
  pen.rect(x, y, 5, 1, '#fff')
  pen.rect(x + 1, y - 2, 3, 2, '#e23a22')
  pen.rect(x + 3, y - 3, 2, 2, '#fff')
}

/** time är rummets egna sekunder, för andningen. now är klockan som promenaden följer. */
export function drawCat(pen: Pen, walk: Walk | null, hat: boolean, time: number, now: number): void {
  const { x, y } = catAt(walk, now)
  if (!walk) {
    drawArt(pen, ASLEEP, COLORS, x, y - 6 - (time % 2 > 1 ? 1 : 0))
    if (hat) santaHat(pen, x + 9, y - 6)
    return
  }
  const right = walk.to.x > walk.from.x
  const legs = LEGS[isWalking(walk, now) ? Math.floor(((now - walk.since) / 1000) * 8) % 2 : 0]
  // Bilden tittar åt vänster.
  drawArt(pen, [...AWAKE, legs], COLORS, x, y - 7, right)
  if (hat) santaHat(pen, right ? x + 8 : x - 1, y - 9)
}

import type { GarageSpot } from '../../../../api/types'
import type { Thing } from '../furniture/group'
import type { Pen } from '../pen'
import { catAt, drawCat, isWalking, type Walk } from './cat'
import { drawCone } from './cone'
import { SPOTS } from '../measures'
import { isRaining } from './confetti'
import { isUp, type Wheelie } from './wheelie'

/** Småsakerna i rummet, som canvasen behöver dem. Tiderna är performance.now(). */
export interface Extras {
  walk: Walk | null
  knocks: number
  wheelie: Wheelie | null
  /** När konfettin började. */
  confetti: number | null
  hat: boolean
}

/** Sakerna som står på golvet tillsammans med möblerna och hojarna. */
export function extraThings({ walk, knocks, hat }: Extras, free: GarageSpot | undefined, now: number): Thing[] {
  // Den sover mellan däckets bakre och främre kant, se furniture/catBed.ts.
  const cat: Thing = { y: walk ? catAt(walk, now).y + 1 : 195.5, draw: (pen: Pen, { time }) => drawCat(pen, walk, hat, time, now) }
  return free ? [cat, { y: SPOTS[free].y, draw: (pen) => drawCone(pen, free, knocks) }] : [cat]
}

/** Om något rör sig just nu. */
export const isBusy = ({ walk, wheelie, confetti }: Extras, now: number): boolean =>
  isWalking(walk, now) || isUp(wheelie, now) || isRaining(confetti, now)

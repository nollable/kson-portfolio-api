import { sunElevation } from '../../../../site/sun'
import { shade } from '../pen'
import type { FurnitureGroup } from './group'

export type Sky = 'day' | 'dusk' | 'night'

/** Himlen i fönstret. Den är röd så länge solen står lågt, både morgon och kväll. */
export function skyAt(now: number): Sky {
  const elevation = sunElevation(now)
  if (elevation > 6) return 'day'
  return elevation > -6 ? 'dusk' : 'night'
}

/** Överst och närmast horisonten. */
const SKIES: Record<Sky, [string, string]> = {
  day: ['#8ecbf0', '#bfe4f7'],
  dusk: ['#e98a5a', '#5a4a86'],
  night: ['#0c1230', '#141c44'],
}

/** Fönstret med hustaken utanför. */
export const windowGroup: FurnitureGroup = {
  background(pen, { colors, sky }) {
    const frame = shade(colors.wood, 0.8)
    const [top, bottom] = SKIES[sky]
    pen.rect(450, 18, 62, 58, frame)
    pen.rect(454, 22, 54, 50, top)
    pen.rect(454, 50, 54, 22, bottom)
    for (let i = 0; i < 7; i++) {
      const height = (i * 37) % 11
      pen.rect(454 + i * 8, 56 - height, Math.min(8, 54 - i * 8), 16 + height, '#1b2338')
    }
    pen.rect(480, 22, 2, 50, frame)
    pen.rect(454, 45, 54, 2, frame)
  },
}

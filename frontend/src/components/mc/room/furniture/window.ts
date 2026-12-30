import { sunElevation } from '../../../../site/sun'
import { type Pen, shade } from '../pen'
import { type FurnitureGroup, stillThing } from './group'
import { drawFog, drawWeather, GLASS, isOvercast } from './weather'

export type Sky = 'day' | 'dusk' | 'night'

/** Himlen i fönstret. Den är röd så länge solen står lågt, både morgon och kväll. */
export function skyAt(now: number): Sky {
  const elevation = sunElevation(now)
  if (elevation > 6) return 'day'
  return elevation > -6 ? 'dusk' : 'night'
}

/** Överst och närmast horisonten. */
type SkyColors = Record<Sky, [string, string]>
const OPEN: SkyColors = {
  day: ['#8ecbf0', '#bfe4f7'],
  dusk: ['#e98a5a', '#5a4a86'],
  night: ['#0c1230', '#141c44'],
}
const OVERCAST: SkyColors = {
  day: ['#8fa3b5', '#aebccb'],
  dusk: ['#8a7284', '#5a5570'],
  night: ['#151a2e', '#1c2238'],
}

function roofs(pen: Pen) {
  for (let i = 0; i < 7; i++) {
    const height = (i * 37) % 11
    pen.rect(GLASS.x + i * 8, 56 - height, Math.min(8, GLASS.width - i * 8), 16 + height, '#1b2338')
  }
}

function frame(pen: Pen, color: string) {
  pen.rect(450, 18, 62, 4, color)
  pen.rect(450, 72, 62, 4, color)
  pen.rect(450, 18, 4, 58, color)
  pen.rect(508, 18, 4, 58, color)
  pen.rect(480, 22, 2, 50, color)
  pen.rect(454, 45, 54, 2, color)
}

/** Fönstret med vädret och hustaken utanför. */
export const windowGroup: FurnitureGroup = {
  background(pen, { sky, weather }) {
    const [top, bottom] = (isOvercast(weather) ? OVERCAST : OPEN)[sky]
    pen.rect(GLASS.x, GLASS.y, GLASS.width, GLASS.height, top)
    pen.rect(GLASS.x, 50, GLASS.width, 22, bottom)
  },
  things({ colors, sky, weather }) {
    const front = stillThing(0, { x: 450, y: 18, width: 62, height: 58 }, (pen) => {
      roofs(pen)
      if (weather === 'FOG') drawFog(pen, sky)
      frame(pen, shade(colors.wood, 0.8))
    })
    return [{
      y: 0,
      draw(pen, moment) {
        drawWeather(pen, weather, sky, moment.time)
        front.draw(pen, moment)
      },
    }]
  },
}

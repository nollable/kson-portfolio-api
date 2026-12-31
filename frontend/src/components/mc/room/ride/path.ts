import { isInTheShade, type SpotPlace } from '../measures'
import { RIDE_SECONDS } from './ride'

/** Där hojen står på vridplattan. */
export const STAGE = { x: 300, y: 366 }

/** De sålda har längre att rulla. */
const LONG_RIDE_SECONDS = 1.7

/** Så lång tid tar vägen ut från platsen. */
export const rideSeconds = (home: SpotPlace): number => (isInTheShade(home) ? LONG_RIDE_SECONDS : RIDE_SECONDS)

/** Mjuk start och mjukt stopp. */
const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)

/** Från 0 till 1 medan x går från from till to, med mjuka ändar. */
const smooth = (x: number, from: number, to: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** Gångarna mellan raderna av hojar. De sålda svänger ut i den närmaste, annars skulle de köra rakt igenom de andra. */
const aisleFor = (y: number): number => (y < 250 ? 256 : 340)
const TURN_OUT = 95
const TURN_IN = 160

function fromTheShade(home: SpotPlace, out: number): Pick<SpotPlace, 'x' | 'y'> {
  const aisle = aisleFor(home.y)
  const x = home.x + (STAGE.x - home.x) * out
  return {
    x,
    y: home.y + (aisle - home.y) * smooth(x, home.x, home.x + TURN_OUT) + (STAGE.y - aisle) * smooth(x, TURN_IN, STAGE.x),
  }
}

/** Platsen längs vägen ut. Hojen rullar först rakt fram och svänger sedan neråt. Lyften sänks på vägen. */
export function placeOnPath(home: SpotPlace, progress: number): SpotPlace {
  const out = ease(progress)
  const left = 1 - out
  const turnX = home.x + (STAGE.x - home.x) * 0.8
  const { x, y } = isInTheShade(home) ? fromTheShade(home, out) : {
    x: left * left * home.x + 2 * left * out * turnX + out * out * STAGE.x,
    y: left * left * home.y + 2 * left * out * home.y + out * out * STAGE.y,
  }
  return { x, y, facing: home.facing, lift: home.lift * (1 - progress) }
}

/** Så mycket hjulen har snurrat, i radianer, för en hoj som tittar åt höger. Bakåt ger baklänges. */
export const wheelTurn = (home: SpotPlace, now: SpotPlace, radius: number): number =>
  ((now.x - home.x) * home.facing) / radius

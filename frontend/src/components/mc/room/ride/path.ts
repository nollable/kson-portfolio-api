import type { SpotPlace } from '../measures'

/** Där hojen står på vridplattan. */
export const STAGE = { x: 300, y: 366 }

/** Mjuk start och mjukt stopp. */
const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)

/** Platsen längs vägen ut. Hojen rullar först rakt fram och svänger sedan neråt. Lyften sänks på vägen. */
export function placeOnPath(home: SpotPlace, progress: number): SpotPlace {
  const out = ease(progress)
  const left = 1 - out
  const turnX = home.x + (STAGE.x - home.x) * 0.8
  return {
    x: left * left * home.x + 2 * left * out * turnX + out * out * STAGE.x,
    y: left * left * home.y + 2 * left * out * home.y + out * out * STAGE.y,
    facing: home.facing,
    lift: home.lift * (1 - progress),
  }
}

/** Så mycket hjulen har snurrat, i radianer, för en hoj som tittar åt höger. Bakåt ger baklänges. */
export const wheelTurn = (home: SpotPlace, now: SpotPlace, radius: number): number =>
  ((now.x - home.x) * home.facing) / radius

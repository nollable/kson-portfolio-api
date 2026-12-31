import { describe, expect, it } from 'vitest'
import { SOLD_SPOTS, SPOTS, type SpotPlace } from '../measures'
import { placeOnPath, rideSeconds, STAGE, wheelTurn } from './path'

describe('placeOnPath', () => {
  const every: [string, SpotPlace][] = [...Object.entries(SPOTS), ...SOLD_SPOTS.map((place, i): [string, SpotPlace] => [`sold ${i + 1}`, place])]
  it.each(every)('goes from %s to the turntable', (_, home) => {
    expect(placeOnPath(home, 0)).toEqual(home)
    expect(placeOnPath(home, 1)).toEqual({ ...STAGE, facing: home.facing, lift: 0 })
  })

  it('takes a sold one through the aisle, and not through the bikes in the garage', () => {
    for (const home of SOLD_SPOTS) {
      for (let progress = 0; progress <= 1; progress += 0.01) {
        const { x, y } = placeOnPath(home, progress)
        // De parkerade till vänster i garaget står mellan 30 och 150.
        if (x < -80 || x > 150) continue
        for (const parked of [SPOTS.LEFT_1, SPOTS.LEFT_2, SPOTS.LEFT_3]) expect(Math.abs(y - parked.y)).toBeGreaterThan(25)
      }
    }
  })

  it('gives the sold ones more time, since they have further to go', () => {
    expect(rideSeconds(SOLD_SPOTS[0])).toBeGreaterThan(rideSeconds(SPOTS.LEFT_1))
  })
})

describe('wheelTurn', () => {
  it.each([['left', SPOTS.LEFT_1], ['right', SPOTS.RIGHT_1]])('rolls forward on the way out from the %s side', (_, home) => {
    const early = wheelTurn(home, placeOnPath(home, 0.3), 9)
    expect(early).toBeGreaterThan(0)
    // Samma väg tillbaka, så hjulen går baklänges.
    expect(wheelTurn(home, placeOnPath(home, 0.6), 9)).toBeGreaterThan(early)
  })
})

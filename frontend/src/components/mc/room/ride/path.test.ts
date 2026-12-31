import { describe, expect, it } from 'vitest'
import { SPOTS } from '../measures'
import { placeOnPath, STAGE, wheelTurn } from './path'

describe('placeOnPath', () => {
  it.each(Object.entries(SPOTS))('goes from %s to the turntable', (_, home) => {
    expect(placeOnPath(home, 0)).toEqual(home)
    expect(placeOnPath(home, 1)).toEqual({ ...STAGE, facing: home.facing, lift: 0 })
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

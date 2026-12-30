import { describe, expect, it } from 'vitest'
import { WALL_PLACES } from './measures'
import { hangWall, shownAt } from './wall'

const sold = (count: number) => Array.from({ length: count }, (_, i) => i + 1)

describe('hangWall', () => {
  it.each([
    [0, [[], [], [], [], []], true],
    [3, [[1], [2], [3], [], []], true],
    [4, [[1], [2], [3], [4], []], true],
    [5, [[1], [2], [3], [4], [5]], false],
    [8, [[1], [2], [3], [4], [5, 6, 7, 8]], false],
  ])('with %i sold', (count, places, bicycleHangs) => {
    expect(hangWall(sold(count), true)).toEqual({ places, bicycle: bicycleHangs })
    expect(hangWall(sold(count), false)).toEqual({ places, bicycle: false })
  })

  it('fills the garage from the left, then the man cave from the right', () => {
    const [first, second, third, fourth, fifth] = WALL_PLACES
    expect([first, second, third, fifth, fourth]).toEqual([...WALL_PLACES].sort((a, b) => a - b))
  })
})

describe('shownAt', () => {
  it('goes through all the bikes and starts over', () => {
    expect([0, 1, 2, 3, 4].map((turn) => shownAt([5, 6, 7, 8], turn))).toEqual([5, 6, 7, 8, 5])
  })

  it('is always the same with only one', () => {
    expect([0, 1, 2].map((turn) => shownAt([1], turn))).toEqual([1, 1, 1])
  })

  it('is nothing on an empty place', () => {
    expect(shownAt([], 3)).toBeUndefined()
  })
})

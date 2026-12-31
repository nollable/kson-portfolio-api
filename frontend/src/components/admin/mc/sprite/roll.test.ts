import { expect, it } from 'vitest'
import { ROLL_S, rolledAt } from './roll'

it('rolls out and home again, without jumping', () => {
  for (const time of [0, ROLL_S, ROLL_S + 1]) expect(rolledAt(time)).toBeCloseTo(0)
  expect(rolledAt(ROLL_S / 2)).toBeGreaterThan(50)
  for (let time = 0; time < ROLL_S; time += 1 / 60) {
    expect(Math.abs(rolledAt(time + 1 / 60) - rolledAt(time))).toBeLessThan(3)
  }
})

import { describe, expect, it } from 'vitest'
import { isSunUp } from './sun'

const MINUTE = 60_000

/** Soluppgång och solnedgång i Stockholm enligt almanackan, i UTC. */
describe('the sun in Stockholm', () => {
  it.each([
    ['midsummer', '2026-06-21T01:31:00Z', '2026-06-21T20:08:00Z'],
    ['midwinter', '2026-12-21T07:44:00Z', '2026-12-21T13:48:00Z'],
  ])('rises and sets at the right time at %s', (_, sunrise, sunset) => {
    const [up, down] = [Date.parse(sunrise), Date.parse(sunset)]
    expect(isSunUp(up - 5 * MINUTE)).toBe(false)
    expect(isSunUp(up + 5 * MINUTE)).toBe(true)
    expect(isSunUp(down - 5 * MINUTE)).toBe(true)
    expect(isSunUp(down + 5 * MINUTE)).toBe(false)
  })
})

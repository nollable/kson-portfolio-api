import { expect, it } from 'vitest'
import { skyAt } from './window'

it.each([
  ['2026-06-21T10:00:00Z', 'day'],
  ['2026-01-01T07:50:00Z', 'dusk'],
  ['2026-01-01T14:10:00Z', 'dusk'],
  ['2026-01-01T22:00:00Z', 'night'],
])('at %s the sky shows %s', (time, sky) => {
  expect(skyAt(Date.parse(time))).toBe(sky)
})

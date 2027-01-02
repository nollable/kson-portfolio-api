import { expect, it } from 'vitest'
import { testBike } from '../../../../test/testBike'
import { BENCH, CONES, CONSOLE, K_RACE, isGame, onConsole, selectionFrom } from './selection'

const bikes = [testBike('gs'), testBike('sold', { status: 'SOLD' })]

it.each([
  ['#gs', 'gs'],
  ['#sold', 'sold'],
  [`#${BENCH}`, BENCH],
  [`#${CONSOLE}`, CONSOLE],
  [`#${K_RACE}`, K_RACE],
  ['', undefined],
  ['#unknown', undefined],
  ['#%E0%A4%A', undefined],
])('%s chooses %s', (hash, key) => {
  expect(selectionFrom(hash, bikes)?.key).toBe(key)
})

it('shows the console menu and K-race in their own window, and the other games in the panel', () => {
  const chosen = (key: string) => selectionFrom(`#${key}`, bikes)
  expect([CONSOLE, K_RACE, CONES, BENCH].map((key) => onConsole(chosen(key)))).toEqual(['console', 'k-race', null, null])
  expect([CONSOLE, K_RACE, CONES, BENCH].map((key) => isGame(chosen(key)))).toEqual([true, true, true, false])
})

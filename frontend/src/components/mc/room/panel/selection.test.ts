import { expect, it } from 'vitest'
import { testBike } from '../../../../test/testBike'
import { BENCH, CONES, CONSOLE, HOJDHOPP, isGame, onConsole, selectionFrom } from './selection'

const bikes = [testBike('gs'), testBike('sold', { status: 'SOLD' })]

it.each([
  ['#gs', 'gs'],
  ['#sold', 'sold'],
  [`#${BENCH}`, BENCH],
  [`#${CONSOLE}`, CONSOLE],
  [`#${HOJDHOPP}`, HOJDHOPP],
  ['', undefined],
  ['#unknown', undefined],
  ['#%E0%A4%A', undefined],
])('%s chooses %s', (hash, key) => {
  expect(selectionFrom(hash, bikes)?.key).toBe(key)
})

it('shows the console menu and Hojdhopp in their own window, and the other games in the panel', () => {
  const chosen = (key: string) => selectionFrom(`#${key}`, bikes)
  expect([CONSOLE, HOJDHOPP, CONES, BENCH].map((key) => onConsole(chosen(key)))).toEqual(['console', 'hojdhopp', null, null])
  expect([CONSOLE, HOJDHOPP, CONES, BENCH].map((key) => isGame(chosen(key)))).toEqual([true, true, true, false])
})

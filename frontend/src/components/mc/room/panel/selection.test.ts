import { expect, it } from 'vitest'
import { testBike } from '../../../../test/testBike'
import { BENCH, selectionFrom } from './selection'

const bikes = [testBike('gs'), testBike('sold', { status: 'SOLD' })]

it.each([
  ['#gs', 'gs'],
  ['#sold', 'sold'],
  [`#${BENCH}`, BENCH],
  ['', undefined],
  ['#unknown', undefined],
  ['#%E0%A4%A', undefined],
])('%s chooses %s', (hash, key) => {
  expect(selectionFrom(hash, bikes)?.key).toBe(key)
})

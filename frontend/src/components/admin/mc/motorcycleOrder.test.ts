import { expect, it } from 'vitest'
import type { AdminMotorcycle } from '../../../api/types'
import { moveRange, reorder } from './motorcycleOrder'
import { adminBike } from './testBikes'

const bikes = [
  adminBike('a'), adminBike('b'), adminBike('c'),
  adminBike('sold-2024', { status: 'SOLD', soldYear: 2024 }),
  adminBike('x', { status: 'SOLD' }), adminBike('y', { status: 'SOLD' }),
]
const slugs = (list: AdminMotorcycle[]) => list.map((bike) => bike.slug)

it('moves a motorcycle in the garage and keeps every other one in the list', () => {
  expect(slugs(reorder(bikes, 'garage', 0, 2))).toEqual(['b', 'c', 'a', 'sold-2024', 'x', 'y'])
})

it('moves sold ones only among those with the same year, since the year decides the rest', () => {
  expect(slugs(reorder(bikes, 'sold', 2, 1))).toEqual(['a', 'b', 'c', 'sold-2024', 'y', 'x'])
  expect(slugs(reorder(bikes, 'sold', 2, 0))).toEqual(['a', 'b', 'c', 'sold-2024', 'y', 'x'])
  expect(moveRange(bikes.slice(3), 0)).toEqual([0, 0])
})

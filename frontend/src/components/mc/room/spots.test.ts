import { describe, expect, it } from 'vitest'
import type { GarageSpot } from '../../../api/types'
import { SPOTS } from './measures'
import { placeBikes } from './spots'
import { testBike } from '../../../test/testBike'

const slugs = (bikes: { slug: string }[]) => bikes.map(({ slug }) => slug)

describe('placeBikes', () => {
  it('puts every bike on its own spot', () => {
    const { placed, outside } = placeBikes([testBike('a', { garageSpot: 'RIGHT_2' }), testBike('b', { garageSpot: 'LIFT' })])
    expect(placed.map(({ bike, spot }) => [bike.slug, spot])).toEqual([['a', 'RIGHT_2'], ['b', 'LIFT']])
    expect(outside).toEqual([])
  })

  it('leaves a bike without a spot outside, even when there is room', () => {
    const { placed, outside, free } = placeBikes([testBike('a')])
    expect(placed).toEqual([])
    expect(slugs(outside)).toEqual(['a'])
    expect(free).toHaveLength(6)
  })

  it('keeps the first bike when two want the same spot', () => {
    const { placed, outside } = placeBikes([testBike('a', { garageSpot: 'LEFT_1' }), testBike('b', { garageSpot: 'LEFT_1' })])
    expect(placed.map(({ bike }) => bike.slug)).toEqual(['a'])
    expect(slugs(outside)).toEqual(['b'])
  })

  it('never loses a bike when the garage is full', () => {
    const all = (Object.keys(SPOTS) as GarageSpot[]).map((garageSpot) => testBike(garageSpot, { garageSpot }))
    const { placed, outside, free } = placeBikes([...all, testBike('eighth'), testBike('ninth')])
    expect(placed).toHaveLength(7)
    expect(slugs(outside)).toEqual(['eighth', 'ninth'])
    expect(free).toEqual([])
  })

  it('does not count the lift as a free spot on the floor', () => {
    expect(placeBikes([]).free).toEqual(['LEFT_1', 'LEFT_2', 'LEFT_3', 'RIGHT_1', 'RIGHT_2', 'RIGHT_3'])
  })
})

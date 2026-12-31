import { describe, expect, it } from 'vitest'
import { adminBike } from '../testBikes'
import { nextSpot, put, spotsOf, withSpots } from './floor'

const spots = { LEFT_1: 'gs', LIFT: 'ktm' }

describe('putting a bike somewhere', () => {
  it('moves it to a free place and leaves the old one', () => {
    expect(put(spots, 'gs', 'RIGHT_2')).toEqual({ RIGHT_2: 'gs', LIFT: 'ktm' })
  })

  it('lets two bikes trade places', () => {
    expect(put(spots, 'gs', 'LIFT')).toEqual({ LEFT_1: 'ktm', LIFT: 'gs' })
  })

  it('takes the other one off the floor when the bike had no place to trade', () => {
    expect(put(spots, 'chopper', 'LIFT')).toEqual({ LEFT_1: 'gs', LIFT: 'chopper' })
  })

  it('takes a bike off the floor', () => {
    expect(put(spots, 'gs', null)).toEqual({ LIFT: 'ktm' })
  })

  it('changes nothing when it is put where it stands', () => {
    expect(put(spots, 'gs', 'LEFT_1')).toEqual(spots)
  })
})

it('reads the floor from the bikes and puts it back, without the sold ones', () => {
  const bikes = [adminBike('gs', { garageSpot: 'LEFT_1' }), adminBike('ktm'), adminBike('sold', { status: 'SOLD', garageSpot: 'LIFT' })]
  expect(spotsOf(bikes)).toEqual({ LEFT_1: 'gs' })
  expect(withSpots(bikes, { RIGHT_3: 'ktm' }).map(({ garageSpot }) => garageSpot)).toEqual([null, 'RIGHT_3', null])
})

it.each([
  ['LEFT_1', 'ArrowDown', 'LEFT_2'], ['LEFT_1', 'ArrowRight', 'LIFT'], ['LEFT_2', 'ArrowRight', 'RIGHT_2'], ['RIGHT_3', 'ArrowLeft', 'LEFT_3'],
  ['LIFT', 'ArrowDown', null], ['LEFT_1', 'ArrowUp', null], ['LEFT_1', 'a', null],
] as const)('from %s with %s the next place is %s', (spot, key, next) => {
  expect(nextSpot(spot, key)).toBe(next)
})

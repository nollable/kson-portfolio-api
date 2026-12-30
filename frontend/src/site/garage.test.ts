import { describe, expect, it } from 'vitest'
import type { GarageItem } from '../api/types'
import { GARAGE_ITEMS, readGarage } from './garage'

describe('readGarage', () => {
  it.each([undefined, {}])('gives the classic garage with everything on for %o', (saved) => {
    const { view, style, decor, items } = readGarage(saved)
    expect({ view, style, decor }).toEqual({ view: 'CLASSIC', style: 'AUTO', decor: true })
    expect(Object.values(items)).toEqual(GARAGE_ITEMS.map(() => true))
  })

  it('keeps what is saved and fills in the rest', () => {
    const { view, items } = readGarage({ view: 'ROOM', items: { air: false } })
    expect(view).toBe('ROOM')
    expect((Object.keys(items) as GarageItem[]).filter((item) => !items[item])).toEqual(['air'])
  })
})

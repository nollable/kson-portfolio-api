import { afterEach, describe, expect, it, vi } from 'vitest'
import { testBike } from '../../../../test/testBike'
import { EASIEST } from './feel'
import { savedRecords, savedRider, saveRecords, saveRider } from './memory'
import { riderAmong } from './useRider'

function storage(saved: Record<string, string> = {}) {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved[key] ?? null,
    setItem: (key: string, value: string) => { saved[key] = value },
  })
}

afterEach(() => vi.unstubAllGlobals())

describe('what the cone game remembers', () => {
  it('keeps the bike and a record per bike', () => {
    storage()
    saveRider('gs')
    saveRecords({ gs: 12, ktm: 3 })
    expect(savedRider()).toBe('gs')
    expect(savedRecords()).toEqual({ gs: 12, ktm: 3 })
  })

  it('works without storage', () => {
    const refuse = () => { throw new Error('blocked') }
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse })
    saveRider('gs')
    saveRecords({ gs: 1 })
    expect(savedRider()).toBeNull()
    expect(savedRecords()).toEqual({})
  })

  it.each(['not json', 'null', '7', '{"gs":"many"}'])('ignores records that are %s', (value) => {
    storage({ 'kson:cones-records': value })
    expect(savedRecords()).toEqual({})
  })

  it('falls back to the easiest bike, or the first one, when the chosen is gone', () => {
    const bikes = [testBike('first'), testBike(EASIEST), testBike('chosen')]
    expect(riderAmong(bikes, 'chosen')?.slug).toBe('chosen')
    expect(riderAmong(bikes, 'gone')?.slug).toBe(EASIEST)
    expect(riderAmong(bikes.slice(0, 1), null)?.slug).toBe('first')
    expect(riderAmong([], null)).toBeNull()
  })
})

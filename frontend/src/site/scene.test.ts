import { describe, expect, it } from 'vitest'
import type { Weather, WeatherType } from '../api/types'
import { lightAt, sceneAt, type Sky } from './scene'

const NOON = '2026-12-21T11:00:00Z'
const DUSK = '2026-12-21T14:10:00Z'
const MIDNIGHT = '2026-12-21T23:00:00Z'

const weather = (type: WeatherType): Weather => ({ type, temperature: 4, time: NOON })
const at = (time: string, type?: WeatherType) => sceneAt(Date.parse(time), type ? weather(type) : null)

/** Tider i UTC. Svensk tid är två timmar mer på sommaren och en på vintern. */
describe('the light in Stockholm', () => {
  it.each([
    ['midsummer, half past three in the morning', '2026-06-21T01:40:00Z', 'day'],
    ['midsummer, noon', '2026-06-21T11:00:00Z', 'day'],
    ['midsummer, ten in the evening', '2026-06-21T20:00:00Z', 'day'],
    ['midsummer, eleven in the evening', '2026-06-21T21:00:00Z', 'twilight'],
    ['midsummer, one in the morning', '2026-06-20T23:00:00Z', 'night'],
    ['midsummer, three in the morning', '2026-06-21T01:00:00Z', 'twilight'],
    ['midwinter, eight in the morning', '2026-12-21T07:00:00Z', 'twilight'],
    ['midwinter, noon', NOON, 'day'],
    ['midwinter, ten past three in the afternoon', DUSK, 'twilight'],
    ['midwinter, just before the sun is 6 degrees down', '2026-12-21T14:42:00Z', 'twilight'],
    ['midwinter, just after the sun is 6 degrees down', '2026-12-21T14:46:00Z', 'night'],
    ['midwinter, four in the afternoon', '2026-12-21T15:00:00Z', 'night'],
    ['midwinter, midnight', MIDNIGHT, 'night'],
  ])('at %s', (_, time, light) => {
    expect(lightAt(Date.parse(time))).toBe(light)
  })
})

describe('the scene', () => {
  it.each<[WeatherType, Sky[]]>([
    ['CLEAR', []],
    ['CLOUDY', ['clouds']],
    ['FOG', ['clouds']],
    ['RAIN', ['clouds', 'rain']],
    ['THUNDER', ['clouds', 'rain']],
    ['SLEET', ['clouds', 'rain', 'snow']],
    ['SNOW', ['clouds', 'snow']],
  ])('in %s', (type, sky) => {
    expect(at(NOON, type)).toEqual({ light: 'day', sky })
    if (type !== 'CLEAR') expect(at(MIDNIGHT, type)).toEqual({ light: 'night', sky })
  })

  it('has stars only on a clear night', () => {
    expect(at(MIDNIGHT, 'CLEAR').sky).toEqual(['stars'])
    expect(at(DUSK, 'CLEAR').sky).toEqual([])
    expect(at(MIDNIGHT, 'CLOUDY').sky).not.toContain('stars')
  })

  it.each([[NOON, 'day'], [DUSK, 'twilight'], [MIDNIGHT, 'night']])('shows only the time of day without weather, %s', (time, light) => {
    expect(at(time)).toEqual({ light, sky: [] })
  })
})

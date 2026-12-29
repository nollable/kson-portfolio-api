import { describe, expect, it } from 'vitest'
import type { WeatherType } from '../api/types'
import { chooseOutfit, clothesForWeather, type FigureClothes, type Outfit, STANDARD_CLOTHES } from './clothes'
import type { ThemeName } from './theme'

const winter: Outfit = { body: 'winter-jacket', head: 'beanie' }
const coldWinter: Outfit = { ...winter, neck: 'scarf' }

describe('clothes for the weather', () => {
  it.each<[string, number, WeatherType, boolean, Outfit]>([
    ['below 0', -1, 'CLOUDY', true, coldWinter],
    ['0', 0, 'CLOUDY', true, winter],
    ['7', 7, 'CLOUDY', true, winter],
    ['8', 8, 'CLOUDY', true, { body: 'hoodie' }],
    ['14', 14, 'FOG', true, { body: 'hoodie' }],
    ['15 and up', 15, 'CLOUDY', true, {}],
    ['cold rain', 4, 'RAIN', true, { body: 'raincoat', head: 'beanie' }],
    ['rain below 0', -2, 'RAIN', true, { body: 'raincoat', head: 'beanie', neck: 'scarf' }],
    ['mild rain', 10, 'RAIN', true, { body: 'raincoat' }],
    ['warm thunder', 22, 'THUNDER', true, { body: 'raincoat' }],
    ['sleet', 1, 'SLEET', true, { body: 'raincoat', head: 'beanie' }],
    ['snow', 1, 'SNOW', true, coldWinter],
    ['snow when it is mild', 9, 'SNOW', true, coldWinter],
    ['clear by day', 20, 'CLEAR', true, { eyes: 'sunglasses' }],
    ['clear and cold by day', -5, 'CLEAR', true, { ...coldWinter, eyes: 'sunglasses' }],
    ['clear by night', 20, 'CLEAR', false, {}],
  ])('%s', (_, temperature, type, sunUp, expected) => {
    expect(clothesForWeather({ temperature, type }, sunUp)).toEqual(expected)
  })

  it.each([[7.4, 'winter-jacket'], [7.5, 'hoodie'], [14.5, undefined], [-0.4, 'winter-jacket']])(
    'rounds %s degrees like the line in the bubble', (temperature, body) => {
      expect(clothesForWeather({ temperature, type: 'CLOUDY' }, true).body).toBe(body)
    })

  it('needs no scarf when the bubble says 0 degrees', () => {
    expect(clothesForWeather({ temperature: -0.4, type: 'CLOUDY' }, true).neck).toBeUndefined()
  })
})

describe('which clothes win', () => {
  const choose = (chosen: Partial<FigureClothes>, theme: ThemeName | null, weather: Outfit) =>
    chooseOutfit({ ...STANDARD_CLOTHES, ...chosen }, theme, weather)

  it('a choice goes before the theme', () => {
    expect(choose({ head: 'cap' }, 'christmas', coldWinter).head).toBe('cap')
  })

  it('the theme goes before the weather', () => {
    expect(choose({}, 'christmas', coldWinter)).toEqual({ head: 'santa', body: 'christmas-sweater', neck: 'scarf' })
  })

  it('the weather goes before the standard clothes', () => {
    expect(choose({}, null, winter)).toEqual(winter)
  })

  it('without weather or theme the figure looks as it always has', () => {
    expect(choose({}, null, {})).toEqual({})
  })

  it('nothing is a choice too', () => {
    expect(choose({ head: 'NONE' }, 'christmas', coldWinter)).toEqual({ body: 'christmas-sweater', neck: 'scarf' })
  })

  it('a theme without clothes leaves them to the weather', () => {
    expect(choose({}, 'spring', winter)).toEqual(winter)
  })

  it('dresses up for the new year, whatever the weather', () => {
    expect(choose({}, 'new-year', coldWinter)).toEqual({ head: 'party-hat', eyes: 'new-year-glasses', neck: 'gold-bow-tie', body: 'glitter-tuxedo' })
  })

  it('raises a glass at new year when the extra is automatic', () => {
    expect(choose({ extra: 'AUTO' }, 'new-year', {}).extra).toBe('champagne')
  })

  it.each<[ThemeName, Outfit]>([
    ['halloween', { head: 'witch-hat', body: 'skeleton-suit' }],
    ['lucia', { head: 'lucia-crown', body: 'lucia-gown' }],
    ['easter', { head: 'bunny-ears', body: 'easter-sweater' }],
  ])('dresses up for %s', (theme, outfit) => {
    expect(choose({}, theme, {})).toEqual(outfit)
  })

  it('has an extra only when it is chosen', () => {
    expect(choose({ extra: 'parrot' }, null, {})).toEqual({ extra: 'parrot' })
  })
})

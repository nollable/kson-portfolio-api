import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import type { Weather, WeatherResponse, WeatherType } from '../api/types'
import en from '../i18n/locales/en.json'
import sv from '../i18n/locales/sv.json'
import { usableWeather, weatherLine, weatherSource } from './weather'

const NOW = Date.parse('2026-01-01T10:00:00Z')
const HOUR = 60 * 60_000

const weather = (temperature: number, type: WeatherType, time = '2026-01-01T10:00:00Z'): Weather => ({ temperature, type, time })
const response = (time: number): WeatherResponse =>
  ({ available: true, ...weather(4, 'RAIN', new Date(time).toISOString()) })

const i18n = createInstance()
void i18n.init({ resources: { sv: { translation: sv }, en: { translation: en } }, initAsync: false, interpolation: { escapeValue: false } })

describe('the line about the weather', () => {
  it.each<[string, number, WeatherType, string]>([
    ['sv', 4.2, 'RAIN', 'Hej! 4° och regn i Stockholm.'],
    ['en', 4.2, 'RAIN', 'Hi! 4° and rain in Stockholm.'],
    ['sv', -0.4, 'SNOW', 'Hej! 0° och snö i Stockholm.'],
    ['sv', -7.6, 'CLEAR', 'Hej! -8° och klart väder i Stockholm.'],
    ['sv', 1, 'SLEET', 'Hej! 1° och snöblandat regn i Stockholm.'],
    ['en', 12, 'CLOUDY', 'Hi! 12° and cloudy in Stockholm.'],
  ])('in %s at %s degrees and %s', (language, temperature, type, expected) => {
    expect(weatherLine(weather(temperature, type), i18n.getFixedT(language))).toBe(expected)
  })
})

describe('the weather below the figure', () => {
  it.each<[string, number, WeatherType, string]>([
    ['sv', 8, 'CLOUDY', '8° molnigt · Väder från SMHI'],
    ['en', 8, 'CLOUDY', '8° cloudy · Weather from SMHI'],
    ['sv', -0.4, 'SNOW', '0° snö · Väder från SMHI'],
  ])('in %s at %s degrees and %s', (language, temperature, type, expected) => {
    expect(weatherSource(weather(temperature, type), i18n.getFixedT(language))).toBe(expected)
  })
})

describe('weather that can be used', () => {
  it('is used for three hours', () => {
    expect(usableWeather(response(NOW - 3 * HOUR), NOW)?.type).toBe('RAIN')
  })

  it('is not used when it is older', () => {
    expect(usableWeather(response(NOW - 3 * HOUR - 1), NOW)).toBeNull()
  })

  it('is missing when backend has none, or has not answered', () => {
    expect(usableWeather({ available: false }, NOW)).toBeNull()
    expect(usableWeather(undefined, NOW)).toBeNull()
  })
})

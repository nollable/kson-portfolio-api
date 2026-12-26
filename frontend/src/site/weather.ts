import { useQuery } from '@tanstack/react-query'
import type { TFunction } from 'i18next'
import { getWeather } from '../api/client'
import type { SiteSettings, Weather, WeatherResponse } from '../api/types'
import { useNow } from '../hooks/useNow'
import { createStore } from './store'

const REFRESH_MS = 15 * 60_000
const MAX_AGE_MS = 3 * 60 * 60_000

const store = createStore(true)

/** Anropas av applySite. */
export const setWeatherOn = (saved: SiteSettings['weather']): void => store.set(saved?.enabled ?? true)

/** Vädret om det går att använda. För gammalt väder räknas inte, till exempel i en flik som har legat och sovit. */
export function usableWeather(response: WeatherResponse | undefined, now: number): Weather | null {
  if (!response?.available) return null
  return Math.abs(now - Date.parse(response.time)) > MAX_AGE_MS ? null : response
}

/** Vädret i Stockholm just nu, eller null. Är det avstängt hämtas det inte alls. */
export function useWeather(on?: boolean): Weather | null {
  const published = store.useValue()
  const enabled = on ?? published
  const { data } = useQuery({ queryKey: ['weather'], queryFn: getWeather, enabled, retry: false, staleTime: REFRESH_MS, refetchInterval: REFRESH_MS })
  return usableWeather(enabled ? data : undefined, useNow(60_000))
}

/** Det texterna om vädret fylls i med. */
const weatherValues = ({ temperature, type }: Weather, t: TFunction) =>
  // + 0 gör om -0 till 0.
  ({ temperature: Math.round(temperature) + 0, weather: t(`contact.weather.${type}`) })

/** "Hej! 4° och regn i Stockholm." */
export const weatherLine = (weather: Weather, t: TFunction): string =>
  t('contact.weather.line', weatherValues(weather, t))

/** "4° regn · Väder från SMHI". Står under figuren, vilken replik som än visas. */
export const weatherSource = (weather: Weather, t: TFunction): string =>
  t('contact.weather.source', weatherValues(weather, t))

import type { Weather, WeatherType } from '../api/types'
import { isSunUp, sunElevation } from './sun'

export type Light = 'day' | 'twilight' | 'night'
/** Det vädret lägger till framför himlen. Varje namn är en klass i Scene.css. */
export type Sky = 'stars' | 'clouds' | 'rain' | 'snow'

export interface SceneView {
  light: Light
  sky: Sky[]
}

/** Så långt under horisonten är solen när den borgerliga skymningen är slut. */
const TWILIGHT_ENDS = -6

const WEATHER: Record<WeatherType, Sky[]> = {
  CLEAR: [],
  CLOUDY: ['clouds'],
  FOG: ['clouds'],
  RAIN: ['clouds', 'rain'],
  THUNDER: ['clouds', 'rain'],
  SLEET: ['clouds', 'rain', 'snow'],
  SNOW: ['clouds', 'snow'],
}

/** Ljuset i Stockholm efter solens höjd. Gryning räknas som skymning. */
export function lightAt(time: number): Light {
  if (isSunUp(time)) return 'day'
  return sunElevation(time) > TWILIGHT_ENDS ? 'twilight' : 'night'
}

/** Vad som syns bakom figuren. Utan väder syns bara tiden på dygnet. */
export function sceneAt(time: number, weather: Weather | null): SceneView {
  const light = lightAt(time)
  if (!weather) return { light, sky: [] }
  return { light, sky: weather.type === 'CLEAR' && light === 'night' ? ['stars'] : WEATHER[weather.type] }
}

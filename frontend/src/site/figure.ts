import type { SiteSettings } from '../api/types'
import { useNow } from '../hooks/useNow'
import { chooseOutfit, clothesForWeather, type FigureClothes, type Outfit, STANDARD_CLOTHES } from './clothes'
import { createStore } from './store'
import { isSunUp } from './sun'
import { useWeather } from './weather'

const store = createStore(STANDARD_CLOTHES)

/** De sparade valen. En plats som saknas har standardvalet. */
export const readClothes = (saved: SiteSettings['figure']): FigureClothes => {
  const { body, neck, eyes, head, extra } = { ...STANDARD_CLOTHES, ...saved }
  return { body, neck, eyes, head, extra }
}

/** Anropas av applySite. */
export const setClothes = (saved: SiteSettings['figure']): void => store.set(readClothes(saved))

export const useClothes = store.useValue

/** Vad figuren har på sig med de här valen, i vädret just nu. */
export function useOutfit(chosen: FigureClothes, weatherOn?: boolean): Outfit {
  const weather = useWeather(weatherOn)
  const sunUp = isSunUp(useNow(60_000))
  // Temat kopplas in här när temana finns (S6). Till dess är det aldrig något tema.
  return chooseOutfit(chosen, null, weather ? clothesForWeather(weather, sunUp) : {})
}

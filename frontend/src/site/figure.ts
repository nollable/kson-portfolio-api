import type { SiteSettings, Theme } from '../api/types'
import { useNow } from '../hooks/useNow'
import { chooseOutfit, clothesForWeather, type FigureClothes, type Outfit, STANDARD_CLOTHES } from './clothes'
import { type FigureMoves, STANDARD_MOVES } from './moves'
import { createStore } from './store'
import { isSunUp } from './sun'
import { useTheme } from './theme'
import { useWeather } from './weather'

const store = createStore(STANDARD_CLOTHES)
const movesStore = createStore(STANDARD_MOVES)

/** De sparade valen. En plats som saknas har standardvalet. */
export const readClothes = (saved: SiteSettings['figure']): FigureClothes => {
  const { body, neck, eyes, head, extra } = { ...STANDARD_CLOTHES, ...saved }
  return { body, neck, eyes, head, extra }
}

export const readMoves = (saved: SiteSettings['figure']): FigureMoves => {
  const { idle, click } = { ...STANDARD_MOVES, ...saved }
  return { idle, click }
}

/** Anropas av applySite. */
export const setFigure = (saved: SiteSettings['figure']): void => {
  store.set(readClothes(saved))
  movesStore.set(readMoves(saved))
}

export const useClothes = store.useValue
export const useMoves = movesStore.useValue

/** Vad figuren har på sig med de här valen, i temat och vädret just nu. Admin skickar med det som står i formuläret. */
export function useOutfit(chosen: FigureClothes, weatherOn?: boolean, themeSetting?: Theme): Outfit {
  const weather = useWeather(weatherOn)
  const sunUp = isSunUp(useNow(60_000))
  return chooseOutfit(chosen, useTheme(themeSetting), weather ? clothesForWeather(weather, sunUp) : {})
}

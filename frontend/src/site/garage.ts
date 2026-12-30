import type { GarageItem, GarageSettings } from '../api/types'
import { createStore } from './store'

/** Prylarna i garaget. Samma namn som GarageSettings.ITEMS i backend. */
export const GARAGE_ITEMS = [
  'engine', 'air', 'sofa', 'speakers', 'arcade', 'pool', 'desk', 'bike', 'printer', 'rack',
] as const satisfies GarageItem[]

/** Inställningarna med allt ifyllt. */
export type Garage = Omit<GarageSettings, 'items'> & { items: Record<GarageItem, boolean> }

/** Det som saknas får standardvärdet: det klassiska garaget, stil efter solen, pynt och alla prylar på. */
export function readGarage(saved: Partial<GarageSettings> | undefined): Garage {
  return {
    view: saved?.view ?? 'CLASSIC',
    style: saved?.style ?? 'AUTO',
    decor: saved?.decor ?? true,
    items: Object.fromEntries(GARAGE_ITEMS.map((item) => [item, saved?.items?.[item] ?? true])) as Record<GarageItem, boolean>,
  }
}

const store = createStore(readGarage(undefined))

/** Anropas av applySite när inställningarna har hämtats eller publicerats. */
export const setGarage = (saved: Partial<GarageSettings> | undefined): void => store.set(readGarage(saved))

export const useGarage = store.useValue

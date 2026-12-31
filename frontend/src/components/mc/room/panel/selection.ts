import type { MotorcycleCard } from '../../../../api/types'

/** Mekbänkens namn i adressen. */
export const BENCH = 'mekbanken'

/** Spelens namn i adressen. */
export const CONES = 'kontrollforlust'
export const SNAKE = 'luftslangen'

/** Hojen som bara finns i besökarens webbläsare, se extras/. Den har ingen egen sida. */
export const GOLD = 'guldhojen'

const KINDS = { [BENCH]: 'bench', [CONES]: 'cones', [SNAKE]: 'snake' } as const

export type Selection =
  | { kind: 'bike'; key: string; bike: MotorcycleCard }
  | { kind: (typeof KINDS)[keyof typeof KINDS]; key: string }

const isPlace = (key: string): key is keyof typeof KINDS => Object.hasOwn(KINDS, key)

export const isGame = (selection: Selection | null): boolean => selection?.kind === 'cones' || selection?.kind === 'snake'

/** Det som är valt enligt adressen, "#suzuki-gs-550-1978". null för en tom eller okänd: då visas bara garaget. */
export function selectionFrom(hash: string, bikes: MotorcycleCard[]): Selection | null {
  const key = hash.replace(/^#/, '')
  const bike = bikes.find(({ slug }) => slug === key)
  if (bike) return { kind: 'bike', key, bike }
  return isPlace(key) ? { kind: KINDS[key], key } : null
}

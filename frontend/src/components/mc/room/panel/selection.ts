import type { MotorcycleCard } from '../../../../api/types'

/** Mekbänkens namn i adressen. */
export const BENCH = 'mekbanken'

/** Spelens namn i adressen. */
export const CONES = 'kontrollforlust'
export const SNAKE = 'luftslangen'
export const HOJDHOPP = 'hojdhopp'
/** Konsolens meny, där man väljer spel. */
export const CONSOLE = 'konsolen'

/** Hojen som bara finns i besökarens webbläsare, se extras/. Den har ingen egen sida. */
export const GOLD = 'guldhojen'

const KINDS = { [BENCH]: 'bench', [CONES]: 'cones', [SNAKE]: 'snake', [HOJDHOPP]: 'hojdhopp', [CONSOLE]: 'console' } as const

export type Selection =
  | { kind: 'bike'; key: string; bike: MotorcycleCard }
  | { kind: (typeof KINDS)[keyof typeof KINDS]; key: string }

const isPlace = (key: string): key is keyof typeof KINDS => Object.hasOwn(KINDS, key)

/** Det som visas i konsolens egen ruta i stället för i panelen. null för allt annat. */
export const onConsole = (selection: Selection | null): 'console' | 'hojdhopp' | null =>
  selection?.kind === 'console' || selection?.kind === 'hojdhopp' ? selection.kind : null

export const isGame = (selection: Selection | null): boolean =>
  selection?.kind === 'cones' || selection?.kind === 'snake' || onConsole(selection) !== null

/** Det som är valt enligt adressen, "#suzuki-gs-550-1978". null för en tom eller okänd: då visas bara garaget. */
export function selectionFrom(hash: string, bikes: MotorcycleCard[]): Selection | null {
  const key = hash.replace(/^#/, '')
  const bike = bikes.find(({ slug }) => slug === key)
  if (bike) return { kind: 'bike', key, bike }
  return isPlace(key) ? { kind: KINDS[key], key } : null
}

import type { MotorcycleCard } from '../../../../api/types'

/** Mekbänkens namn i adressen. */
export const BENCH = 'mekbanken'

export type Selection = { kind: 'bike'; key: string; bike: MotorcycleCard } | { kind: 'bench'; key: string }

/** Det som är valt enligt adressen, "#suzuki-gs-550-1978". null för en tom eller okänd: då visas bara garaget. */
export function selectionFrom(hash: string, bikes: MotorcycleCard[]): Selection | null {
  const key = hash.replace(/^#/, '')
  const bike = bikes.find(({ slug }) => slug === key)
  if (bike) return { kind: 'bike', key, bike }
  return key === BENCH ? { kind: 'bench', key } : null
}

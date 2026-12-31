import type { AdminMotorcycle } from '../../../api/types'
import { moveItem } from '../projectOrder'

/** Grupperna på sidan, i samma ordning som backendens Motorcycle.DISPLAY_ORDER. Man kan bara flytta inom en grupp. */
export const GROUPS = ['garage', 'sold'] as const
export type GroupName = (typeof GROUPS)[number]

export const groupOf = ({ status }: AdminMotorcycle): GroupName => (status === 'SOLD' ? 'sold' : 'garage')

/**
 * Första och sista platsen i gruppen som hojen kan flyttas till. Sålda hojar visas alltid efter försäljningsår,
 * så där spelar ordningen bara roll mellan hojar med samma eller okänt år.
 */
export function moveRange(members: AdminMotorcycle[], index: number): [first: number, last: number] {
  const bike = members[index]
  if (groupOf(bike) === 'garage') return [0, members.length - 1]
  const sameYear = (other: AdminMotorcycle) => other.soldYear === bike.soldYear
  return [members.findIndex(sameYear), members.findLastIndex(sameYear)]
}

/** Hela listan efter att hojen på plats from i gruppen flyttats så nära plats to som det går. */
export function reorder(bikes: AdminMotorcycle[], group: GroupName, from: number, to: number): AdminMotorcycle[] {
  return GROUPS.flatMap((name) => {
    const members = bikes.filter((bike) => groupOf(bike) === name)
    if (name !== group) return members
    const [first, last] = moveRange(members, from)
    return moveItem(members, from, Math.min(Math.max(to, first), last))
  })
}

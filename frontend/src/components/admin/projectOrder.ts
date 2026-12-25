import type { Project } from '../../api/types'

/** Grupperna på sidan, i samma ordning som backendens Project.DISPLAY_ORDER. Man kan bara flytta inom en grupp. */
export const GROUPS = ['featured', 'normal', 'archived'] as const
export type GroupName = (typeof GROUPS)[number]

export function groupOf(p: Project): GroupName {
  if (p.status === 'ARCHIVED') return 'archived'
  return p.featured ? 'featured' : 'normal'
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = [...items]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** Hela listan efter att projektet på plats from i gruppen flyttats till plats to, numrerad 0, 1, 2... */
export function reorder(projects: Project[], group: GroupName, from: number, to: number): Project[] {
  return GROUPS.flatMap((g) => {
    const members = projects.filter((p) => groupOf(p) === g)
    return g === group ? moveItem(members, from, to) : members
  }).map((p, i) => ({ ...p, sortOrder: i }))
}

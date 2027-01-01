// Given fil (fas 5): klick per projekt i adminlistan. Ändra inte i tasks.
import { ta } from '../../i18n/admin'
import { useQuery } from '@tanstack/react-query'
import { getAdminStats } from '../../api/stats'
import type { StatsCount } from '../../api/types'

export const CLICK_DAYS = 30

/** Summan av project:<slug>:demo och project:<slug>:repo. */
export function clicksFor(clicks: StatsCount[], slug: string): number {
  const targets = [`project:${slug}:demo`, `project:${slug}:repo`]
  return clicks.filter((c) => targets.includes(c.label)).reduce((sum, c) => sum + c.count, 0)
}

/**
 * Klick per projekt de senaste 30 dagarna. Ger en funktion slug => text, t.ex. "14 klick",
 * eller null medan statistiken laddas eller om den inte gick att hämta.
 */
export function useProjectClicks(): (slug: string) => string | null {
  const { data } = useQuery({
    queryKey: ['admin-stats', CLICK_DAYS],
    queryFn: () => getAdminStats(CLICK_DAYS),
    retry: false,
    staleTime: 30_000,
  })
  return (slug) => (data ? ta('projects.clicks', { count: clicksFor(data.clicks, slug) }) : null)
}

// Given fil (fas 5): upptidshistoriken för maskinerna. Ändra inte i tasks.
import { useQuery } from '@tanstack/react-query'
import { getUptime } from '../api/client'
import type { NodeUptime, UptimeResponse } from '../api/types'

/** De senaste 30 dagarna. Ett nytt stickprov kommer var femte minut, så det räcker att hämta lika ofta. enabled=false hämtar inget. */
export function useUptime(enabled = true) {
  return useQuery({ queryKey: ['uptime'], queryFn: () => getUptime(30), refetchInterval: 5 * 60_000, retry: false, enabled })
}

/** Historiken för en maskin, eller undefined om den inte finns (än). */
export function uptimeFor(data: UptimeResponse | undefined, nodeId: string): NodeUptime | undefined {
  return data?.nodes.find((n) => n.id === nodeId)
}

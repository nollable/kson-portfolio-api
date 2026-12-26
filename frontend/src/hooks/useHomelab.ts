import { useQuery } from '@tanstack/react-query'
import { getHomelabSummary } from '../api/client'

/** Maskinernas läge, uppdaterat var 30:e sekund. enabled=false hämtar inget. */
export function useHomelab(enabled = true) {
  return useQuery({ queryKey: ['homelab'], queryFn: getHomelabSummary, refetchInterval: 30_000, enabled })
}

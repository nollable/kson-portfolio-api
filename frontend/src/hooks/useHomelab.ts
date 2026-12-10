import { useQuery } from '@tanstack/react-query'
import { getHomelabSummary } from '../api/client'

export function useHomelab() {
  return useQuery({ queryKey: ['homelab'], queryFn: getHomelabSummary, refetchInterval: 30_000 })
}

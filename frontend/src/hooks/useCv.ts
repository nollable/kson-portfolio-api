// Given fil (fas 5): om CV-knappen ska visas. Ändra inte i tasks.
import { useQuery } from '@tanstack/react-query'
import { getCvStatus } from '../api/client'

/** CV:t på det språket. Saknas det ger backend det andra. */
export const cvUrl = (language: string) => `/api/cv?lang=${language === 'en' ? 'en' : 'sv'}`

/** True när det finns ett CV uppladdat. Medan det laddas, och om API:t inte svarar, visas ingen knapp. */
export function useCvAvailable(): boolean {
  const { data } = useQuery({ queryKey: ['cv-status'], queryFn: getCvStatus, staleTime: 5 * 60_000, retry: false })
  return data?.available ?? false
}

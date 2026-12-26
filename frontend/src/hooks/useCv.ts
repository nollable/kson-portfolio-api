// Given fil (fas 5): om CV-knappen ska visas. Ändra inte i tasks.
import { useQuery } from '@tanstack/react-query'
import { getCvStatus } from '../api/client'

/** CV:t på det språket. Saknas det ger backend det andra. */
export const cvUrl = (language: string) => `/api/cv?lang=${language === 'en' ? 'en' : 'sv'}`

const useCvStatus = () =>
  useQuery({ queryKey: ['cv-status'], queryFn: getCvStatus, staleTime: 5 * 60_000, retry: false })

/** Om svaret är på väg, så att det inte går att veta än om det finns ett CV. */
export const useCvLoading = () => useCvStatus().isLoading

/** Språken som har ett uppladdat CV. Medan det laddas, och om API:t inte svarar, är listan tom. */
export function useCvLanguages(): ('sv' | 'en')[] {
  const { data } = useCvStatus()
  const languages: ('sv' | 'en')[] = []
  if (data?.updatedAt) languages.push('sv')
  if (data?.updatedAtEn) languages.push('en')
  return languages
}

// Given fil (fas 5): om CV-knappen ska visas. Ändra inte i tasks.
import { useQuery } from '@tanstack/react-query'
import { getCvStatus } from '../api/client'

/** CV:t på det språket. Saknas det ger backend det andra. */
export const cvUrl = (language: string) => `/api/cv?lang=${language === 'en' ? 'en' : 'sv'}`

/** Språken som har ett uppladdat CV. Medan det laddas, och om API:t inte svarar, är listan tom. */
export function useCvLanguages(): ('sv' | 'en')[] {
  const { data } = useQuery({ queryKey: ['cv-status'], queryFn: getCvStatus, staleTime: 5 * 60_000, retry: false })
  const languages: ('sv' | 'en')[] = []
  if (data?.updatedAt) languages.push('sv')
  if (data?.updatedAtEn) languages.push('en')
  return languages
}

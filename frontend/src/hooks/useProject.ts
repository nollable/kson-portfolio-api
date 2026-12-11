// Given fil (fas 4): projektsidans data, scroll och flikens titel. Ändra inte i tasks.
import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ApiError, getProject } from '../api/client'
import type { Project } from '../api/types'

export interface ProjectState {
  /** undefined medan projektet hämtas. */
  project: Project | undefined
  /** API:t svarade 404: projektet finns inte. */
  notFound: boolean
  /** Text att visa vid andra fel, annars null. */
  errorText: string | null
}

export function useProject(slug: string): ProjectState {
  const { data, error } = useQuery({
    queryKey: ['project', slug],
    queryFn: () => getProject(slug),
    // 404 betyder att projektet inte finns, ingen idé att försöka igen.
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 2,
  })

  // Klick på ett kort längst ner på startsidan: projektsidan ska börja överst, inte där man var.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [slug])

  // Fliken visar projektets namn medan sidan är öppen.
  useEffect(() => {
    if (!data) return
    const before = document.title
    document.title = `${data.title} · kson.nu`
    return () => {
      document.title = before
    }
  }, [data])

  const notFound = error instanceof ApiError && error.status === 404
  return {
    project: data,
    notFound,
    errorText: error && !notFound ? `Kunde inte hämta projektet: ${error.message}` : null,
  }
}

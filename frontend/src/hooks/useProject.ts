// Given fil (fas 4): projektsidans data och flikens titel. Ändra inte i tasks.
import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, getProject } from '../api/client'
import type { Project } from '../api/types'
import { useTranslation } from 'react-i18next'
import i18n from '../i18n'

export interface ProjectState {
  /** undefined medan projektet hämtas. */
  project: Project | undefined
  /** API:t svarade 404: projektet finns inte. */
  notFound: boolean
  /** Text att visa vid andra fel, annars null. */
  errorText: string | null
}

export function useProject(slug: string): ProjectState {
  const { i18n: { language } } = useTranslation()
  const queryClient = useQueryClient()
  const { data, error } = useQuery({
    queryKey: ['project', slug],
    queryFn: () => getProject(slug),
    // Kommer man från ett kort finns projektet redan i listan. Då visas det direkt, utan laddtext.
    placeholderData: () => queryClient.getQueryData<Project[]>(['projects'])?.find((p) => p.slug === slug),
    // 404 betyder att projektet inte finns, ingen idé att försöka igen.
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 2,
  })

  // Fliken visar projektets namn medan sidan är öppen.
  useEffect(() => {
    if (!data) return
    document.title = `${data.title} · kson.nu`
    return () => {
      document.title = i18n.t('meta.title')
    }
  }, [data, language])

  const notFound = error instanceof ApiError && error.status === 404
  return {
    project: data,
    notFound,
    errorText: error && !notFound ? i18n.t('project.error', { message: error.message }) : null,
  }
}

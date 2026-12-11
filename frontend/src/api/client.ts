import type { HomelabSummary, Project } from './types'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Relativa URL:er: Vite-proxyn (dev) och nginx (prod) skickar /api vidare till backend.
async function get<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    throw new ApiError(res.status, `${res.status} ${res.statusText} (${path})`)
  }
  return res.json() as Promise<T>
}

export const getProjects = () => get<Project[]>('/api/projects')

export const getProject = (slug: string) =>
  get<Project>(`/api/projects/${encodeURIComponent(slug)}`)

export const getHomelabSummary = () => get<HomelabSummary>('/api/homelab/summary')

// Spring Boot Actuator ligger utanför /api. Vite-proxyn skickar /actuator vidare (vite.config.ts).
export const getHealth = () => get<{ status: string }>('/actuator/health')

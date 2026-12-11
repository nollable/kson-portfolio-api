import type { DeployHistory, HomelabSummary, Project, VisitorCount } from './types'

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

export const getDeploys = () => get<DeployHistory>('/api/deploys')

/** Besöksräknaren plus hur länge Spring Boot jobbade med anropet (Server-Timing-headern). */
export interface VisitorStats {
  count: number
  /** Millisekunder enligt Server-Timing, null om headern saknas. */
  serverMs: number | null
}

/** Plockar ut dur ur "app;dur=3.4;desc=\"Spring Boot\"". null om headern eller app-delen saknas. */
export function parseServerTiming(header: string | null): number | null {
  if (!header) return null
  const match = /(?:^|,)\s*app;(?:[^,]*;)?dur=([\d.]+)/.exec(header)
  return match ? Number(match[1]) : null
}

async function visitors(method: 'GET' | 'POST'): Promise<VisitorStats> {
  const res = await fetch('/api/visitors', { method, headers: { Accept: 'application/json' } })
  if (!res.ok) {
    throw new ApiError(res.status, `${res.status} ${res.statusText} (/api/visitors)`)
  }
  const body = (await res.json()) as VisitorCount
  return { count: body.count, serverMs: parseServerTiming(res.headers.get('Server-Timing')) }
}

/** Räknar ett besök och ger nya totalen. */
export const registerVisit = () => visitors('POST')

/** Läser totalen utan att räkna. */
export const getVisitors = () => visitors('GET')

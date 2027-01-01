import type {
  CvStatus, DeployCalendar, DeployHistory, HomelabHistory, HomelabSummary, Project, SiteSettings, UptimeResponse, VisitorCount, WeatherResponse,
} from './types'
import { readRefCode } from './refCode'
import { sessionId } from './session'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Relativa URL:er: Vite-proxyn (dev) och nginx (prod) skickar /api vidare till backend.
export async function get<T>(path: string): Promise<T> {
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

export const getHomelabHistory = () => get<HomelabHistory>('/api/homelab/history')

// Spring Boot Actuator ligger utanför /api. Vite-proxyn skickar /actuator vidare (vite.config.ts).
export const getHealth = () => get<{ status: string }>('/actuator/health')

export const getDeploys = () => get<DeployHistory>('/api/deploys')

export const getDeployCalendar = () => get<DeployCalendar>('/api/deploys/calendar')

/** Startsidans publicerade inställningar. Startsidan själv hämtar dem i site/site.ts, innan den ritas. */
export const getPublishedSite = () => get<SiteSettings>('/api/site')

/** Vädret i Stockholm. Svarar alltid, men available är false när det är okänt eller avstängt. */
export const getWeather = () => get<WeatherResponse>('/api/weather')

/** Om det finns ett CV att ladda ner. Själva filen ligger på /api/cv. */
export const getCvStatus = () => get<CvStatus>('/api/cv/status')

/** Upptid per maskin och dag, äldst först. */
export const getUptime = (days = 30) => get<UptimeResponse>(`/api/homelab/uptime?days=${days}`)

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
  // Vid besöket skickas varifrån besökaren kom (backend sparar bara domänen, t.ex. linkedin.com)
  // och koden från en spårbar länk, ?r=volvo.
  const params = new URLSearchParams()
  if (method === 'POST') {
    if (document.referrer) params.set('ref', document.referrer)
    const code = readRefCode()
    if (code) params.set('c', code)
    const session = sessionId()
    if (session) params.set('s', session)
  }
  const query = params.toString()
  const res = await fetch(`/api/visitors${query ? `?${query}` : ''}`, { method, headers: { Accept: 'application/json' } })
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

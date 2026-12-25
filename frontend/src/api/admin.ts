import { ta } from '../i18n/admin'
import { ApiError } from './client'
import type {
  ContactMessageItem,
  Project,
  ProjectInput,
  RepoSuggestion,
  TrackedLink,
  TrackedLinkInput,
} from './types'

/** Fel från backend som ProblemDetail. field pekar ut formulärfältet när backend vet vilket det är. */
export class AdminApiError extends ApiError {
  readonly field: string | null

  constructor(status: number, message: string, field: string | null = null) {
    super(status, message)
    this.field = field
  }
}

/**
 * Anrop till /api/admin. Utan inloggning svarar Cloudflare Access med en redirect, som inte ska följas
 * av fetch: då blir det ett 401-fel så att sidan kan be om omladdning.
 */
export async function adminRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    redirect: 'manual',
    headers: { Accept: 'application/json', ...init.headers },
  })
  if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) {
    throw new AdminApiError(401, ta('errors.notSignedIn'))
  }
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText || ta('errors.server')}`
    let field: string | null = null
    try {
      const problem = (await res.json()) as { detail?: string; field?: string }
      if (problem.detail) detail = problem.detail
      if (problem.field) field = problem.field
    } catch {
      // Inget JSON-svar, statusraden får räcka.
    }
    throw new AdminApiError(res.status, detail, field)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export function json(method: string, body: unknown): RequestInit {
  return { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }
}

const projectPath = (slug: string) => `/api/admin/projects/${encodeURIComponent(slug)}`

export const listAdminProjects = () => adminRequest<Project[]>('/api/admin/projects')

export const getAdminProject = (slug: string) => adminRequest<Project>(projectPath(slug))

export const createProject = (input: ProjectInput) =>
  adminRequest<Project>('/api/admin/projects', json('POST', input))

/** input.version måste vara versionen du läste, annars blir det 409. */
export const updateProject = (slug: string, input: ProjectInput) =>
  adminRequest<Project>(projectPath(slug), json('PUT', input))

export const deleteProject = (slug: string) => adminRequest<void>(projectPath(slug), { method: 'DELETE' })

/** Laddar upp en bild och ger sökvägen att lägga i imageUrl. */
export async function uploadImage(file: File): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  const res = await adminRequest<{ imageUrl: string }>('/api/admin/images', { method: 'POST', body: form })
  return res.imageUrl
}

export type CvLanguage = 'sv' | 'en'

/** Byter CV:t på det språket. Bara PDF, max 5 MB. */
export async function uploadCv(language: CvLanguage, file: File): Promise<void> {
  const form = new FormData()
  form.append('file', file)
  return adminRequest<void>(`/api/admin/cv?lang=${language}`, { method: 'PUT', body: form })
}

export const deleteCv = (language: CvLanguage) => adminRequest<void>(`/api/admin/cv?lang=${language}`, { method: 'DELETE' })

export const suggestFromGitHub = (repoUrl: string) =>
  adminRequest<RepoSuggestion>(`/api/admin/github/suggestion?url=${encodeURIComponent(repoUrl)}`)

/** Ett befintligt projekt som indata, t.ex. för att bara byta status. */
export function toInput(project: Project): ProjectInput {
  return {
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    description: project.description ?? '',
    techStack: project.techStack,
    repoUrl: project.repoUrl,
    demoUrl: project.demoUrl,
    status: project.status,
    featured: project.featured,
    sortOrder: project.sortOrder,
    version: project.version,
    imageUrl: project.imageUrl,
    summaryEn: project.summaryEn,
    descriptionEn: project.descriptionEn,
  }
}

// Given fil (fas 6): kontaktinkorgen. Ändra inte i tasks.
const contactPath = (id: number) => `/api/admin/contact-messages/${id}`

/** Alla meddelanden, nyast först. */
export const listContactMessages = () => adminRequest<ContactMessageItem[]>('/api/admin/contact-messages')

/** Markerar som läst (true) eller oläst (false). 404 om meddelandet inte finns. */
export const setContactMessageRead = (id: number, read: boolean) =>
  adminRequest<void>(`${contactPath(id)}/read`, json('PUT', { read }))

/** Tar bort meddelandet för gott. 404 om det inte finns. */
export const deleteContactMessage = (id: number) => adminRequest<void>(contactPath(id), { method: 'DELETE' })

const linkPath = (code: string) => `/api/admin/links/${encodeURIComponent(code)}`

/** Alla spårbara länkar, senaste aktivitet först. */
export const listTrackedLinks = () => adminRequest<TrackedLink[]>('/api/admin/links')

/** Skapar länken, eller ersätter anteckningarna på en som finns. */
export const saveTrackedLink = (code: string, input: TrackedLinkInput) =>
  adminRequest<void>(linkPath(code), json('PUT', input))

/** Tar bort länken. Besöken finns kvar i statistiken, utan koden. */
export const deleteTrackedLink = (code: string) => adminRequest<void>(linkPath(code), { method: 'DELETE' })

/** Svaret när veckorapporten skickas. sent är false när mejl inte är konfigurerat på servern. */
export interface WeeklyReportResult {
  from: string
  to: string
  sent: boolean
}

/** Mejlar rapporten för senaste hela veckan nu, samma som går ut måndagar kl 08. */
export const sendWeeklyReport = () =>
  adminRequest<WeeklyReportResult>('/api/admin/stats/weekly-report', { method: 'POST' })

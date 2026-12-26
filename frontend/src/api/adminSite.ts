import { adminRequest, json } from './admin'
import type { SiteDraft, SiteSettings, SiteVersion } from './types'

const PATH = '/api/admin/site'

/** Utkastet, eller det som är publicerat om det inte finns något utkast. */
export const getSiteDraft = () => adminRequest<SiteDraft>(PATH)

// Alla ändringar skickar versionen man läste och får tillbaka det nya utkastet. Har det ändrats sedan dess blir det 409.

export const saveSiteDraft = (settings: SiteSettings, version: number) =>
  adminRequest<SiteDraft>(`${PATH}?version=${version}`, json('PUT', settings))

export const discardSiteDraft = (version: number) =>
  adminRequest<SiteDraft>(`${PATH}?version=${version}`, { method: 'DELETE' })

export const publishSite = (version: number, comment: string) =>
  adminRequest<SiteDraft>(`${PATH}/publish?version=${version}`, json('POST', { comment }))

/** Nyast först. */
export const listSiteVersions = () => adminRequest<SiteVersion[]>(`${PATH}/versions`)

/** Byter namn och kommentar. Tomt tar bort texten. Utkastet påverkas inte. */
export const updateSiteVersion = (id: number, name: string, comment: string) =>
  adminRequest<SiteVersion>(`${PATH}/versions/${id}`, json('PUT', { name, comment }))

/** Tar bort versionen för gott. 409 för den som visas nu. */
export const deleteSiteVersion = (id: number) =>
  adminRequest<void>(`${PATH}/versions/${id}`, { method: 'DELETE' })

/** Kopierar en gammal version till utkastet. Besökarna ser den först när den publiceras igen. */
export const restoreSiteVersion = (id: number, version: number) =>
  adminRequest<SiteDraft>(`${PATH}/versions/${id}/restore?version=${version}`, { method: 'POST' })

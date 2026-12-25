// Ren logik för rutan "Behöver åtgärdas" på adminstartsidan.
import type { Project, TrackedLink } from '../../api/types'

const DAY_MS = 86_400_000
/** En länk räknas som oöppnad efter en vecka. Efter en månad är ansökan gammal och tjatas inte om. */
const UNOPENED_AFTER_DAYS = 7
const UNOPENED_UNTIL_DAYS = 30

export type Missing = 'image' | 'english'

export interface ProjectGap {
  project: Project
  missing: Missing[]
}

const blank = (text: string | null) => !text?.trim()

/** Projekt som syns publikt men saknar bild eller någon engelsk text. Dolda är utkast och räknas inte. */
export function projectGaps(projects: Project[]): ProjectGap[] {
  return projects
    .filter((p) => p.status !== 'HIDDEN')
    .map((project) => {
      const missing: Missing[] = []
      if (blank(project.imageUrl)) missing.push('image')
      const noDescriptionEn = !blank(project.description) && blank(project.descriptionEn)
      if (blank(project.summaryEn) || noDescriptionEn) missing.push('english')
      return { project, missing }
    })
    .filter((gap) => gap.missing.length > 0)
}

export interface UnopenedLink {
  link: TrackedLink
  days: number
}

/** Länkar som skickades för 7 till 30 dagar sedan och aldrig har öppnats, äldst först. */
export function unopenedLinks(links: TrackedLink[], now: number): UnopenedLink[] {
  return links
    .filter((l) => l.visits === 0)
    .map((link) => ({ link, days: Math.floor((now - Date.parse(link.sentOn ?? link.createdAt)) / DAY_MS) }))
    .filter(({ days }) => days >= UNOPENED_AFTER_DAYS && days <= UNOPENED_UNTIL_DAYS)
    .sort((a, b) => b.days - a.days)
}

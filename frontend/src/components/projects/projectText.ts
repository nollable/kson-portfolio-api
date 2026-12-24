// Given fil (fas 4): texter och länkar för projektkorten och projektsidan. Ändra inte i tasks.
import type { Project, ProjectStatus } from '../../api/types'
import i18n from '../../i18n'

export interface Badge {
  text: string
  className: string
}

const BADGES = {
  ACTIVE: { key: 'projects.status.live', className: 'badge live' },
  IN_PROGRESS: { key: 'projects.status.inProgress', className: 'badge progress' },
  ARCHIVED: { key: 'projects.status.archived', className: 'badge archived' },
  HIDDEN: { key: 'projects.status.hidden', className: 'badge draft' },
} as const satisfies Record<ProjectStatus, { key: string; className: string }>

/** Projektets texter på valt språk. Saknas den engelska texten visas den svenska. */
export function projectTexts(project: Project): { summary: string; description: string | null } {
  const english = i18n.language === 'en'
  return {
    summary: (english && project.summaryEn) || project.summary,
    description: (english && project.descriptionEn) || project.description,
  }
}

/** "Live" i grönt, "Pågår" i orange, "Arkiverad" i grått. */
export function statusBadge(status: ProjectStatus): Badge {
  const { key, className } = BADGES[status]
  return { text: i18n.t(key), className }
}

/** Beskrivningen delad i stycken vid tomma rader. Tom eller null ger en tom lista. */
export function paragraphs(description: string | null): string[] {
  if (!description) return []
  return description
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
}

export interface ProjectLink {
  href: string
  text: string
  className: string
  /** Används i klickstatistiken: project:<slug>:demo eller :repo. */
  kind: 'demo' | 'repo'
}

/** Demo först som grön knapp ("rental.kson.nu →"), sedan koden ("Koden på GitHub →"). */
export function projectLinks(project: Project): ProjectLink[] {
  const links: ProjectLink[] = []
  if (project.demoUrl) {
    links.push({ href: project.demoUrl, text: `${hostOf(project.demoUrl)} →`, className: 'btn primary', kind: 'demo' })
  }
  if (project.repoUrl) {
    links.push({ href: project.repoUrl, text: `${i18n.t('projects.code')} →`, className: 'btn ghost', kind: 'repo' })
  }
  return links
}

/** Alt-text för skärmdumpen. */
export function imageAlt(project: Project): string {
  return i18n.t('projects.screenshot', { title: project.title })
}

function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

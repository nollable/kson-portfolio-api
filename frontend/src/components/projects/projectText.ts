// Given fil (fas 4): texter och länkar för projektkorten och projektsidan. Ändra inte i tasks.
import type { Project, ProjectStatus } from '../../api/types'

export interface Badge {
  text: string
  className: string
}

const BADGES: Record<ProjectStatus, Badge> = {
  ACTIVE: { text: 'Live', className: 'badge live' },
  IN_PROGRESS: { text: 'Pågår', className: 'badge progress' },
  ARCHIVED: { text: 'Arkiverad', className: 'badge archived' },
  HIDDEN: { text: 'Dold', className: 'badge draft' },
}

/** "Live" i grönt, "Pågår" i orange, "Arkiverad" i grått. */
export function statusBadge(status: ProjectStatus): Badge {
  return BADGES[status]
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
    links.push({ href: project.repoUrl, text: 'Koden på GitHub →', className: 'btn ghost', kind: 'repo' })
  }
  return links
}

/** Alt-text för skärmdumpen. */
export function imageAlt(project: Project): string {
  return `Skärmdump av ${project.title}`
}

function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

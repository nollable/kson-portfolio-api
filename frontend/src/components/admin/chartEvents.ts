import type { Job } from '../../api/jobs'
import type { Deploy, TrackedLink } from '../../api/types'
import { slugify } from './statsView'

/** Det som hände en dag och kan förklara besöken. */
export interface DayEvents {
  deploys: string[]
  /** Företagen som fick en ansökan. */
  sent: string[]
}

/** Samma dygn som backendens stats.zone, så att händelsen hamnar på rätt stapel. */
const dayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' })

/** Händelserna per dag, "2026-12-13" som nyckel. Bara lyckade deployer räknas, det var de som nådde sidan. */
export function eventsByDay(deploys: Deploy[], links: TrackedLink[], jobs: Job[]): Map<string, DayEvents> {
  const days = new Map<string, DayEvents>()
  const at = (day: string) => {
    const events = days.get(day) ?? { deploys: [], sent: [] }
    days.set(day, events)
    return events
  }
  for (const d of deploys) {
    if (d.outcome === 'SUCCEEDED') at(dayFormat.format(new Date(d.startedAt))).deploys.push(d.message || d.shortSha)
  }
  for (const j of jobs) at(j.appliedOn).sent.push(j.company)
  // Länkar som inte har någon ansökan i jobbsöket. Resten finns redan med ovanför.
  const known = new Set(jobs.map((j) => `${j.appliedOn}|${slugify(j.company)}`))
  const codes = new Set(jobs.map((j) => j.linkCode))
  for (const l of links) {
    if (codes.has(l.code) || known.has(`${l.sentOn}|${slugify(l.company ?? '')}`)) continue
    if (l.sentOn) at(l.sentOn).sent.push(l.company ?? l.code)
  }
  return days
}

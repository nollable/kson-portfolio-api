// Ren logik för jobbsöket: sökning, koppling till spårbara länkar och statistik.
import type { TrackedLink } from '../../api/types'
import type { Job, JobInput, JobStatus } from '../../api/jobs'
import { linkCode, slugify } from '../admin/statsView'

/** Dagens datum här, yyyy-mm-dd. */
export const todayIso = () => new Date().toLocaleDateString('sv-SE')

export const EMPTY_JOB: JobInput = {
  company: '', role: null, url: null, source: null, appliedOn: '', location: null, workMode: null, contactName: null,
  contactEmail: null, contactPhone: null, technologies: [], salary: null, cvVersion: null, notes: null, adText: null, letter: null,
  nextStep: null, nextStepOn: null, rating: null, linkCode: null,
}

export const SOURCES = ['LinkedIn', 'Företagets hemsida', 'Platsbanken', 'Indeed', 'Mejl', 'Kontakt']

/** Gissar källan ur annonsens adress. null när den inte säger något. */
export function guessSource(url: string): string | null {
  if (/linkedin\.com/i.test(url)) return 'LinkedIn'
  if (/arbetsformedlingen\.se/i.test(url)) return 'Platsbanken'
  if (/indeed\./i.test(url)) return 'Indeed'
  return null
}

/** Avslutade ansökningar behöver ingen uppföljning. */
export const isClosed = (status: JobStatus) => status === 'REJECTED' || status === 'WITHDRAWN'

// ---------- Listan ----------

/** Alla ord måste finnas någonstans i ansökan. */
export function matches(job: Job, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const text = [job.company, job.role, job.source, job.location, job.contactName, job.notes, ...job.technologies]
    .filter(Boolean).join(' ').toLowerCase()
  return words.every((w) => text.includes(w))
}

/** Tidigare ansökningar till samma företag, oavsett stora bokstäver och skiljetecken. */
export function sameCompany(jobs: Job[], company: string): Job[] {
  const slug = slugify(company)
  return slug ? jobs.filter((j) => slugify(j.company) === slug) : []
}

// ---------- Spårbara länkar ----------

/**
 * Länken som hör till ansökan: den valda koden, annars en med samma företag. Har företaget fått flera ansökningar
 * måste även dagen stämma, annars går det inte att veta vilken länken gäller.
 */
export function linkOf(job: Job, jobs: Job[], links: TrackedLink[]): TrackedLink | null {
  if (job.linkCode) return links.find((l) => l.code === job.linkCode) ?? null
  const slug = slugify(job.company)
  const candidates = links.filter((l) => l.company && slugify(l.company) === slug && !jobs.some((j) => j.linkCode === l.code))
  if (candidates.length === 0) return null
  const sameDay = candidates.find((l) => l.sentOn === job.appliedOn)
  if (sameDay) return sameDay
  return sameCompany(jobs, job.company).length === 1 && candidates.length === 1 ? candidates[0] : null
}

/** En kod som inte redan används: acme-dev, acme-dev-2... Annars hade den gamla länkens anteckningar skrivits över. */
export function freeLinkCode(company: string, role: string, taken: string[]): string {
  const base = linkCode(company, role)
  let code = base
  for (let n = 2; taken.includes(code); n++) code = `${base.slice(0, 32 - String(n).length - 1).replace(/-+$/, '')}-${n}`
  return code
}

// ---------- Statistik ----------

const REPLIES: JobStatus[] = ['REPLIED', 'INTERVIEW', 'OFFER', 'REJECTED']
const INTERVIEWS: JobStatus[] = ['INTERVIEW', 'OFFER']
const hasAny = (job: Job, statuses: JobStatus[]) => job.reached.some((s) => statuses.includes(s))

export interface Funnel {
  sent: number
  replied: number
  interviewed: number
  offered: number
}

/** Ett nej räknas som ett svar. */
export function funnel(jobs: Job[]): Funnel {
  return {
    sent: jobs.length,
    replied: jobs.filter((j) => hasAny(j, REPLIES)).length,
    interviewed: jobs.filter((j) => hasAny(j, INTERVIEWS)).length,
    offered: jobs.filter((j) => hasAny(j, ['OFFER'])).length,
  }
}

export interface GroupRow extends Funnel {
  label: string
}

/** Störst grupp först. En ansökan kan höra till flera grupper, t.ex. en per teknik. */
export function groupJobs(jobs: Job[], labelsOf: (job: Job) => string[]): GroupRow[] {
  const groups = new Map<string, Job[]>()
  for (const job of jobs) {
    for (const label of new Set(labelsOf(job))) groups.set(label, [...(groups.get(label) ?? []), job])
  }
  return [...groups].map(([label, members]) => ({ label, ...funnel(members) }))
    .sort((a, b) => b.sent - a.sent || a.label.localeCompare(b.label, 'sv'))
}

/** Rolltyp ur titeln. Första träffen vinner, så "Fullstack Java" räknas som Java. */
const ROLE_TYPES: [RegExp, string][] = [
  [/devops|infra|platt?form|cloud|\bsre\b|kubernetes/i, 'DevOps / infra'],
  [/\.net|c#/i, '.NET'],
  [/java(?!script)/i, 'Java'],
  [/full[\s-]?stack/i, 'Fullstack'],
  [/front[\s-]?end|react/i, 'Frontend'],
  [/back[\s-]?end/i, 'Backend'],
  [/trainee|intern|praktik|lia/i, 'Trainee / LIA'],
  [/utveckl|developer|engineer|software|mjukvaru/i, 'Utvecklare'],
]

/** null när titeln saknas eller inte liknar något av det ovan. */
export const roleType = (role: string | null): string | null =>
  role ? (ROLE_TYPES.find(([pattern]) => pattern.test(role))?.[1] ?? null) : null

export interface Week {
  /** Måndagen, yyyy-mm-dd. */
  start: string
  count: number
}

const DAY_MS = 86_400_000
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`)
const mondayOf = (day: string) => {
  const ms = utc(day)
  return ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY_MS
}

/** De senaste veckorna, äldst först, även de utan ansökningar. */
export function perWeek(jobs: Job[], today: string, weeks: number): Week[] {
  const counts = new Map<number, number>()
  for (const j of jobs) counts.set(mondayOf(j.appliedOn), (counts.get(mondayOf(j.appliedOn)) ?? 0) + 1)
  const last = mondayOf(today)
  return Array.from({ length: weeks }, (_, i) => {
    const ms = last - (weeks - 1 - i) * 7 * DAY_MS
    return { start: new Date(ms).toISOString().slice(0, 10), count: counts.get(ms) ?? 0 }
  })
}

/** Månaderna som har ansökningar, yyyy-mm, nyast först. */
export const monthsOf = (jobs: Job[]) => [...new Set(jobs.map((j) => j.appliedOn.slice(0, 7)))].sort().reverse()

/** Månadens ansökningar som text, en per rad och äldst först. */
export const monthReport = (jobs: Job[], month: string) =>
  jobs.filter((j) => j.appliedOn.startsWith(month))
    .sort((a, b) => a.appliedOn.localeCompare(b.appliedOn))
    .map((j) => [j.appliedOn, j.company, j.role, j.location].filter(Boolean).join(', '))
    .join('\n')

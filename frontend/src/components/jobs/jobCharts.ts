// Ren logik för diagrammen på jobbsökets statistik.
import { JOB_STATUSES, type Job, type JobStatus } from '../../api/jobs'
import { type GroupRow, funnel } from './jobsView'

const DAY_MS = 86_400_000
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`)
/** Hela dagar mellan två datum, yyyy-mm-dd. */
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY_MS)

// ---------- Nyckeltal ----------

/** Dagar sedan den senaste ansökan, null när det inte finns någon. */
export function daysSinceLast(jobs: Job[], today: string): number | null {
  const last = jobs.map((j) => j.appliedOn).filter((day) => day <= today).sort().at(-1)
  return last ? daysBetween(last, today) : null
}

// ---------- Svaren ----------

const POSITIVE: JobStatus[] = ['REPLIED', 'INTERVIEW', 'OFFER']
const isPositive = (job: Job) => job.reached.some((s) => POSITIVE.includes(s))

/** Svaren delade i två: de som fick ett annat svar än nej någon gång, och de som bara fick ett nej. */
export function splitReplies(jobs: Job[]): { positive: number; onlyNo: number } {
  return {
    positive: jobs.filter(isPositive).length,
    onlyNo: jobs.filter((j) => !isPositive(j) && j.reached.includes('REJECTED')).length,
  }
}

/** Efter så många dagar utan svar är det dags att höra av sig. Lite senare blir de ghostade och försvinner härifrån. */
export const FOLLOW_UP_DAYS = 14

export interface FollowUp {
  job: Job
  days: number
}

/** Ansökningar som fortfarande väntar på svar, äldst först. */
export function toFollowUp(jobs: Job[], today: string): FollowUp[] {
  return jobs.filter((j) => j.status === 'SENT')
    .map((job) => ({ job, days: daysBetween(job.appliedOn, today) }))
    .filter(({ days }) => days >= FOLLOW_UP_DAYS)
    .sort((a, b) => b.days - a.days)
}

// ---------- Cirkeldiagram ----------

export interface Slice {
  key: string
  label: string
  count: number
  color: string
}

/** Var ansökningarna står nu. Statusar som ingen har är inte med. */
export const byStatus = (jobs: Job[]): { status: JobStatus; count: number }[] =>
  JOB_STATUSES.map((status) => ({ status, count: jobs.filter((j) => j.status === status).length })).filter((s) => s.count > 0)

/** De största grupperna, en per färg, och resten som en bit. */
export function topSlices(rows: GroupRow[], colors: readonly string[], rest: { label: string; color: string }): Slice[] {
  const slices = rows.slice(0, colors.length).map((r, i) => ({ key: r.label, label: r.label, count: r.sent, color: colors[i] }))
  const left = rows.slice(colors.length).reduce((sum, r) => sum + r.sent, 0)
  return left > 0 ? [...slices, { key: '', label: rest.label, count: left, color: rest.color }] : slices
}

// ---------- Svar per månad ----------

export interface MonthRate {
  /** yyyy-mm */
  month: string
  sent: number
  replied: number
  positive: number
}

/** De senaste månaderna till och med den här, äldst först, efter när ansökan skickades. Även de utan ansökningar. */
export function monthRates(jobs: Job[], today: string, months: number): MonthRate[] {
  const [year, month] = today.split('-').map(Number)
  const first = jobs.map((j) => j.appliedOn.slice(0, 7)).sort()[0] ?? today.slice(0, 7)
  return Array.from({ length: months }, (_, i) =>
    new Date(Date.UTC(year, month - 1 - (months - 1 - i), 1)).toISOString().slice(0, 7))
    .filter((m) => m >= first)
    .map((m) => {
      const sent = jobs.filter((j) => j.appliedOn.startsWith(m))
      return { month: m, sent: sent.length, replied: funnel(sent).replied, positive: splitReplies(sent).positive }
    })
}

// ---------- Tid till svar ----------

/** Högsta antalet dagar i varje stapel. Den sista är resten. */
const REPLY_BUCKETS = [3, 7, 14, 30, Infinity]

export interface ReplyTimes {
  /** Så många svar har en egen dag. */
  known: number
  /** Hälften svarade inom så många dagar. null utan svar. */
  median: number | null
  buckets: { from: number; to: number; count: number }[]
}

/** Svar samma dag som ansökan räknas inte: Excel-importen sätter alltid den dagen, för arket säger inte när svaret kom. */
export function replyTimes(jobs: Job[]): ReplyTimes {
  const days = jobs.flatMap((j) => (j.repliedOn && j.repliedOn > j.appliedOn ? [daysBetween(j.appliedOn, j.repliedOn)] : []))
    .sort((a, b) => a - b)
  const middle = days.length / 2
  const median = days.length === 0 ? null : Math.round((days[Math.ceil(middle) - 1] + days[Math.floor(middle)]) / 2)
  return {
    known: days.length,
    median,
    buckets: REPLY_BUCKETS.map((to, i) => {
      const from = (REPLY_BUCKETS[i - 1] ?? 0) + 1
      return { from, to, count: days.filter((d) => d >= from && d <= to).length }
    }),
  }
}

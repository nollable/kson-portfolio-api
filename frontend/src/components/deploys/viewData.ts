import type { DeployOutcome } from '../../api/types'
import i18n from '../../i18n'
import { formatDuration } from './deploys'
import type { TimelineDeploy } from './deploys'

/** Det alla vyer utom kalendern får. Deployerna går från äldst till nyast. */
export interface DeployViewProps {
  deploys: TimelineDeploy[]
  selected: number
  onSelect: (index: number) => void
}

/** Tecknet gör att färgen aldrig är enda skillnaden. */
export const MARKS: Record<DeployOutcome, string> = { SUCCEEDED: '✓', FAILED: '✕', CANCELLED: '⊘', RUNNING: '…' }

/** Etikett på en knapp som står för en deploy: meddelandet, utfallet och åldern. */
export function buttonLabel(deploy: TimelineDeploy): string {
  return `${deploy.aria}, ${i18n.t('deploys.ago', { time: deploy.ago })}`
}

/** Tiden i raden under vyerna. En som pågår eller avbröts har inte byggts färdigt. */
export function tookText(deploy: TimelineDeploy): string | null {
  const duration = formatDuration(deploy.durationSeconds)
  if (deploy.outcome === 'RUNNING') return null
  if (deploy.outcome === 'CANCELLED') return i18n.t('deploys.cancelledAfter', { duration })
  return i18n.t('deploys.took', { duration })
}

export type StepState = 'done' | 'failed' | 'running' | 'cancelled' | 'waiting' | 'skipped' | 'unknown'

export interface PipelineStep {
  name: 'commit' | 'tests' | 'build' | 'published'
  state: StepState
  /** Hur lång tid steget tog, null när det inte är känt eller inte säger något. */
  seconds: number | null
}

/**
 * Var en fallerad deploy stannade. Bygget körs bara efter gröna tester, så en byggtid betyder att det föll där,
 * och testtid utan byggtid att det föll i testerna. Saknas båda gissas det på stegets namn.
 */
export function failedAt(deploy: TimelineDeploy): 'tests' | 'build' | null {
  if (deploy.buildSeconds !== null) return 'build'
  if (deploy.testsSeconds !== null) return 'tests'
  const step = deploy.failedStep ?? ''
  if (/docker|buildx|qemu|image|ghcr/i.test(step)) return 'build'
  if (/test|lint|npm|mvn|verify/i.test(step)) return 'tests'
  return null
}

/** Commit, Tester, Bygge, Publicerad, och hur långt deployen kom. */
export function pipelineSteps(deploy: TimelineDeploy): PipelineStep[] {
  const failed = deploy.outcome === 'FAILED' ? failedAt(deploy) : null
  const middle = (name: 'tests' | 'build'): StepState => {
    switch (deploy.outcome) {
      case 'SUCCEEDED':
        return 'done'
      case 'RUNNING':
        return 'running'
      case 'CANCELLED':
        return 'cancelled'
      case 'FAILED':
        if (failed === null) return 'unknown'
        if (failed === name) return 'failed'
        return name === 'tests' ? 'done' : 'skipped'
    }
  }
  // Den som pågår har inte stannat, publiceringen har bara inte börjat.
  const published: StepState = deploy.outcome === 'SUCCEEDED' ? 'done' : deploy.outcome === 'RUNNING' ? 'waiting' : 'skipped'
  const step = (name: 'tests' | 'build', seconds: number | null): PipelineStep => {
    const state = middle(name)
    return { name, state, seconds: state === 'done' || state === 'failed' ? seconds : null }
  }
  return [
    { name: 'commit', state: 'done', seconds: null },
    step('tests', deploy.testsSeconds),
    step('build', deploy.buildSeconds),
    { name: 'published', state: published, seconds: null },
  ]
}

export interface Flight {
  /** Andel av den högsta, 0 till 1. Den som inte lyckades har inte lyft: 0. */
  height: number
  /** Mer än 25 % över medianen. */
  slow: boolean
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const half = sorted.length >> 1
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}

/** Höjd och fart för de deployer som visas. Bara de som lyckades jämförs, de andra gick aldrig hela vägen. */
export function flights(deploys: TimelineDeploy[]): Flight[] {
  const seconds = deploys.filter((d) => d.outcome === 'SUCCEEDED').map((d) => d.durationSeconds)
  const longest = Math.max(1, ...seconds)
  const middle = seconds.length ? median(seconds) : 0
  return deploys.map((d) => d.outcome === 'SUCCEEDED'
    ? { height: d.durationSeconds / longest, slow: d.durationSeconds > middle * 1.25 }
    : { height: 0, slow: false })
}

/** "2026-01-01" -> "tor 1 jan". Dagen är redan i svensk tid, så den läses och skrivs som UTC. */
export function formatDay(day: string, language: string): string {
  return new Intl.DateTimeFormat(language, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(`${day}T00:00:00Z`))
}

/** Hur stark färgen är i kalendern, 0 (inga) till 4. */
export function level(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0
  if (count === 1) return 1
  if (count <= 3) return 2
  if (count <= 6) return 3
  return 4
}

/** Dit pilarna flyttar i rutnätet med en vecka per kolumn. Utanför kanten stannar man där man är. */
export function moveDay(index: number, key: string, count: number): number {
  const steps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  const next = index + (steps[key] ?? 0)
  return next >= 0 && next < count ? next : index
}

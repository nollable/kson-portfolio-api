// Given fil (fas 3): deploy-tidslinjens texter, färger och positioner. Ändra inte i tasks.
import type { CSSProperties } from 'react'
import type { Deploy, DeployHistory } from '../../api/types'
import i18n from '../../i18n'

export interface RocketColors {
  body: string
  window: string
  fin: string
}

/** En deploy färdig att visa. Tidslinjen går från äldst (vänster) till nyast (höger). */
export interface TimelineDeploy {
  key: string
  shortSha: string
  message: string
  ok: boolean
  failed: boolean
  outcome: Deploy['outcome']
  repo: string
  failedStep: string | null
  durationSeconds: number
  /** null när tiden inte är känd. */
  testsSeconds: number | null
  buildSeconds: number | null
  /** "5 d", "6 h", "12 min", "nyss" */
  ago: string
  /** "3m 12s" */
  duration: string
  statusText: string
  statusClass: string
  /** Etikett för skärmläsare på knappen i tidslinjen. */
  aria: string
  colors: RocketColors
}

const COLORS: Record<Deploy['outcome'], RocketColors> = {
  SUCCEEDED: { body: '#e6edf6', window: '#7cc4ff', fin: '#4ade80' },
  FAILED: { body: '#6b7585', window: '#3b4a60', fin: '#f87171' },
  CANCELLED: { body: '#6b7585', window: '#3b4a60', fin: '#9aa7b8' },
  RUNNING: { body: '#e6edf6', window: '#7cc4ff', fin: '#f6a04d' },
}

const SPOKEN = {
  SUCCEEDED: 'deploys.spoken.succeeded',
  FAILED: 'deploys.spoken.failed',
  CANCELLED: 'deploys.spoken.cancelled',
  RUNNING: 'deploys.spoken.running',
} as const satisfies Record<Deploy['outcome'], string>

/** Tid sedan iso, kort: "nyss", "12 min", "6 h", "5 d". */
export function formatAgo(iso: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000)
  if (!Number.isFinite(minutes) || minutes < 1) return i18n.t('deploys.justNow')
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h`
  return `${Math.floor(hours / 24)} d`
}

/** 192 -> "3m 12s", 48 -> "0m 48s". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
}

export function statusText(deploy: Deploy): string {
  switch (deploy.outcome) {
    case 'SUCCEEDED':
      return i18n.t('deploys.status.succeeded')
    case 'FAILED':
      return deploy.failedStep
        ? i18n.t('deploys.status.crashedAt', { step: deploy.failedStep.toUpperCase() })
        : i18n.t('deploys.status.crashed')
    case 'CANCELLED':
      return i18n.t('deploys.status.cancelled')
    case 'RUNNING':
      return i18n.t('deploys.status.running')
  }
}

function statusClass(deploy: Deploy): string {
  if (deploy.outcome === 'SUCCEEDED') return 'st'
  if (deploy.outcome === 'FAILED') return 'st off'
  if (deploy.outcome === 'RUNNING') return 'st run'
  return 'st unknown'
}

/** Så många raketer får plats på tidslinjen. API:t ger fler, de används i adminstatistikens graf. */
const TIMELINE_COUNT = 8

/** API:t ger nyast först, tidslinjen visar äldst först. */
export function toTimeline(history: DeployHistory | undefined, now: number): TimelineDeploy[] {
  if (!history) return []
  return history.deploys.slice(0, TIMELINE_COUNT).reverse().map((d) => ({
    key: d.sha + d.startedAt,
    shortSha: d.shortSha,
    message: d.message || i18n.t('deploys.noMessage'),
    ok: d.outcome === 'SUCCEEDED',
    failed: d.outcome === 'FAILED',
    outcome: d.outcome,
    repo: d.repo,
    failedStep: d.failedStep,
    durationSeconds: d.durationSeconds,
    testsSeconds: d.testsSeconds,
    buildSeconds: d.buildSeconds,
    ago: formatAgo(d.startedAt, now),
    duration: formatDuration(d.durationSeconds),
    statusText: statusText(d),
    statusClass: statusClass(d),
    aria: `${d.message}, ${i18n.t(SPOKEN[d.outcome])}`,
    colors: COLORS[d.outcome],
  }))
}

/** Klassen på en knapp i tidslinjen. */
export function depClass(selected: boolean): string {
  return selected ? 'dep sel' : 'dep'
}

/** Klassen på den lilla raketen: en kraschad ligger ner, och skakar medan den spelas upp. */
export function rocketClass(deploy: TimelineDeploy, playing: boolean): string {
  if (!deploy.failed) return 'dep-rocket'
  return playing ? 'dep-rocket crash shaking' : 'dep-rocket crash'
}

/**
 * Var den stora raketen startar: över deploy nummer index. 74 px = pilknappen (44) + mellanrum (8) + kortets padding (22).
 * Samma beräkning som i mockupen, så raketen lyfter rakt ovanför rätt knapp.
 */
export function rocketStyle(index: number, count: number): CSSProperties {
  const share = ((index + 0.5) / Math.max(1, count)).toFixed(3)
  return { left: `calc(74px + (100% - 148px) * ${share})`, top: '40px' }
}

/** Färgerna på den stora raketen som lyfter. */
export const LAUNCH_COLORS: RocketColors = COLORS.SUCCEEDED

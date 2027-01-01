import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { getDeploys } from '../../../api/client'
import { formatDuration } from '../deploys'
import { MARKS, buttonLabel } from '../viewData'
import type { DeployViewProps } from '../viewData'
import './views.css'

/** En rad per deploy, nyast först. Repot står bara med när det finns fler än ett. */
export default function LogView({ deploys, selected, onSelect }: DeployViewProps) {
  const { t } = useTranslation()
  // Samma fråga som tidslinjen. Alla deployer räknas, inte bara de som får plats här.
  const { data } = useQuery({ queryKey: ['deploys'], queryFn: getDeploys, retry: 1 })
  const manyRepos = new Set(data?.deploys.map((d) => d.repo)).size > 1
  return (
    <ol className={manyRepos ? 'dv-log repos' : 'dv-log'}>
      {deploys.map((d, i) => ({ d, i })).reverse().map(({ d, i }) => (
        <li key={d.key}>
          <button type="button" aria-pressed={i === selected} aria-label={`${buttonLabel(d)}${manyRepos ? `, ${d.repo}` : ''}`} onClick={() => onSelect(i)}>
            <span className="muted">{d.ago}</span>
            {manyRepos && <span className="dv-repo">{d.repo}</span>}
            <span className="dv-msg">{d.message}</span>
            <span className="dv-time muted">{d.outcome === 'RUNNING' ? '' : formatDuration(d.durationSeconds)}</span>
            <span className={`dv-result ${d.outcome}`}>{MARKS[d.outcome]} {t(SPOKEN[d.outcome])}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

const SPOKEN = {
  SUCCEEDED: 'deploys.spoken.succeeded',
  FAILED: 'deploys.spoken.failed',
  CANCELLED: 'deploys.spoken.cancelled',
  RUNNING: 'deploys.spoken.running',
} as const

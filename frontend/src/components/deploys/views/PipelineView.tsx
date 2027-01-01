import { useTranslation } from 'react-i18next'
import { formatDuration } from '../deploys'
import { MARKS, buttonLabel, pipelineSteps } from '../viewData'
import type { DeployViewProps, PipelineStep } from '../viewData'
import './views.css'

/** Commit, Tester, Bygge, Publicerad för den valda deployen, och en rad att välja deploy i. */
export default function PipelineView({ deploys, selected, onSelect }: DeployViewProps) {
  const { t } = useTranslation()
  const current = deploys[selected]

  const detail = (step: PipelineStep): string => {
    if (step.name === 'commit') return current.shortSha
    const time = step.seconds === null ? null : formatDuration(step.seconds)
    if (step.state === 'done') {
      if (step.name === 'published') return SITES[current.repo] ?? current.repo
      return time ?? t('deploys.step.done')
    }
    const state = t(`deploys.step.${step.state}`)
    return time === null ? state : `${state} · ${time}`
  }

  return (
    <>
      <ol className="dv-pipe">
        {pipelineSteps(current).map((step) => (
          <li key={step.name} className={`dv-step ${step.state}`}>
            <b>
              <span aria-hidden="true">{STEP_MARKS[step.state]} </span>
              {t(`deploys.step.${step.name}`)}
            </b>
            <span className="muted mono">{detail(step)}</span>
          </li>
        ))}
      </ol>
      <div className="dv-grid">
        {deploys.map((d, i) => (
          <button key={d.key} type="button" className="dv-pick" aria-pressed={i === selected} aria-label={buttonLabel(d)} onClick={() => onSelect(i)}>
            <span className={`dv-bar ${d.outcome}`} />
            <span className="dv-small">{MARKS[d.outcome]} {d.ago}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/** Var respektive repo publiceras. För andra repon vet vi inget, då står reponamnet. */
const SITES: Partial<Record<string, string>> = { 'kson-portfolio-api': 'kson.nu', 'kson-rental': 'rental.kson.nu' }

const STEP_MARKS: Record<PipelineStep['state'], string> = {
  done: MARKS.SUCCEEDED,
  failed: MARKS.FAILED,
  running: MARKS.RUNNING,
  cancelled: MARKS.CANCELLED,
  waiting: '○',
  skipped: '–',
  unknown: '?',
}

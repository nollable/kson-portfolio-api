import { useTranslation } from 'react-i18next'
import { MARKS, buttonLabel } from '../viewData'
import type { DeployViewProps } from '../viewData'
import './views.css'

const PAINT = ['var(--ok)', 'var(--lan)', '#f5e0a3', '#86efac']

/** En container per deploy i hamnen. */
export default function ContainersView({ deploys, selected, onSelect }: DeployViewProps) {
  const { t } = useTranslation()
  return (
    <>
      <div className="dv-yard">
        {deploys.map((d, i) => (
          <button
            key={d.key}
            type="button"
            className={`dv-box ${d.outcome}`}
            style={d.outcome === 'SUCCEEDED' ? { backgroundColor: PAINT[i % PAINT.length] } : undefined}
            aria-pressed={i === selected}
            aria-label={buttonLabel(d)}
            onClick={() => onSelect(i)}
          >
            <span aria-hidden="true">{MARKS[d.outcome]}</span> {d.shortSha}
          </button>
        ))}
      </div>
      <div className="dv-quay" />
      <p className="muted dv-help">{t('deploys.containersHelp')}</p>
    </>
  )
}

import { useTranslation } from 'react-i18next'
import Rocket from '../Rocket'
import { formatDuration } from '../deploys'
import { MARKS, buttonLabel, flights } from '../viewData'
import type { DeployViewProps } from '../viewData'
import './views.css'

/** Raketer på väg upp: ju längre bygget tog, desto högre. */
export default function LaunchView({ deploys, selected, onSelect }: DeployViewProps) {
  const { t } = useTranslation()
  const heights = flights(deploys)
  return (
    <>
      <div className="dv-grid dv-sky">
        {deploys.map((d, i) => {
          const { height, slow } = heights[i]
          const time = formatDuration(d.durationSeconds)
          return (
            <button
              key={d.key}
              type="button"
              className="dv-pick dv-flight"
              aria-pressed={i === selected}
              aria-label={`${buttonLabel(d)}, ${time}${slow ? `, ${t('deploys.slow')}` : ''}`}
              onClick={() => onSelect(i)}
            >
              <span className={`dv-mark ${slow ? 'slow' : d.outcome}`} aria-hidden="true">{slow ? '▲' : MARKS[d.outcome]}</span>
              <Rocket colors={d.colors} />
              {/* Den som pågår brinner fortfarande, den som inte lyckades står kvar nära marken. */}
              <span
                className={`dv-trail ${slow ? 'slow' : d.outcome}`}
                style={{ height: d.outcome === 'SUCCEEDED' ? Math.round(16 + height * 120) : d.outcome === 'RUNNING' ? 16 : 4 }}
              />
            </button>
          )
        })}
      </div>
      <p className="muted dv-help">{t('deploys.launchHelp')}</p>
    </>
  )
}

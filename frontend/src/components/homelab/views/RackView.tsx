import { useTranslation } from 'react-i18next'
import { loadColor, percentText } from '../machines'
import type { MachineViewProps } from '../MachineViews'
import { StatusText, Temp } from './parts'
import './RackView.css'

const SEGMENTS = 12

/** Sekunder per blink. Aldrig kortare än en tredjedel: högst tre blinkningar i sekunden. */
const blinkSeconds = (cpu: number) => Math.max(0.34, 2.2 - cpu / 40)

export default function RackView({ machines }: MachineViewProps) {
  const { t } = useTranslation()
  return (
    <div className="hl-card">
      <ul className="rack">
        {machines.map((m) => (
          <li key={m.id} className="rack-unit">
            <span
              className={`rack-led is-${m.state}`}
              style={m.state === 'online' ? { animationDuration: `${blinkSeconds(m.cpu ?? 0).toFixed(2)}s` } : undefined}
              aria-hidden="true"
            />
            <div className="rack-name">
              <div className="hl-cut rack-title">{m.name}</div>
              <div className="hl-cut muted">{m.role}</div>
            </div>
            <div className="rack-ram">
              <div className="rack-seg" aria-hidden="true">
                {Array.from({ length: SEGMENTS }, (_, i) => (
                  <i key={i} style={m.mem !== null && i < m.mem / (100 / SEGMENTS) ? { background: loadColor(m.mem) } : undefined} />
                ))}
              </div>
              <span className="muted">RAM {percentText(m.mem)}</span>
            </div>
            <span className="hl-num rack-cpu"><span className="sr-only">CPU </span>{percentText(m.cpu)}</span>
            <span className="hl-num"><Temp machine={m} /></span>
            <span className="rack-status"><StatusText machine={m} /></span>
          </li>
        ))}
      </ul>
      <p className="muted rack-hint">{t('homelab.rackHint')}</p>
    </div>
  )
}

import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import type { Delta } from './statsView'
import './Kpi.css'

interface KpiProps {
  title: string
  value: string
  /** Liten text bredvid siffran, t.ex. "12 av 40". */
  sub?: string
  /** Förklaringen bakom (i)-knappen. */
  hint: string
  delta: Delta
  vs: string
  /** De viktigaste siffrorna får ett större kort. */
  big?: boolean
}

export default function Kpi({ title, value, sub, hint, delta, vs, big = false }: KpiProps) {
  const { t } = useTranslation('admin')
  const hintId = useId()
  return (
    <div className={big ? 'admin-card kpi is-big' : 'admin-card kpi'}>
      <div className="kpi-head">
        <h3>{title}</h3>
        {/* Visas vid hover och fokus (Kpi.css), så den fungerar med tangentbord och på mobil. */}
        <button type="button" className="kpi-info" aria-label={t('common.about', { title })} aria-describedby={hintId}>
          i
        </button>
        <span id={hintId} role="tooltip" className="kpi-tip">{hint}</span>
      </div>
      <div className="kpi-value">
        {value}
        {sub && <span className="kpi-sub">{sub}</span>}
      </div>
      <div className="kpi-delta">
        <span className={`kpi-trend ${delta.trend}`}>{delta.text}</span>
        <span>{delta.note ?? vs}</span>
      </div>
    </div>
  )
}

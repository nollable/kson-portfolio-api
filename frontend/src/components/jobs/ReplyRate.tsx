import { type KeyboardEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n'
import '../../i18n/admin'
import type { Job } from '../../api/jobs'
import { percent, ratio } from '../admin/statsView'
import { type MonthRate, monthRates } from './jobCharts'
import { todayIso } from './jobsView'
import './JobCharts.css'

const MONTHS = 12
/** Färre ansökningar än så gör procenten slumpartad. De månaderna får ihåliga punkter. */
const FEW = 5
const LINES = ['replied', 'positive'] as const
type Line = (typeof LINES)[number]

const share = (m: MonthRate, line: Line) => (m.sent > 0 ? (m[line] / m.sent) * 100 : null)

const monthName = (month: string, style: 'short' | 'long') =>
  new Intl.DateTimeFormat(i18n.t('locale'), { month: style, year: style === 'long' ? 'numeric' : undefined, timeZone: 'UTC' })
    .format(new Date(`${month}-01T00:00:00Z`))

/** Hur stor del av varje månads ansökningar som fick svar. Mus, tryck eller piltangenter väljer månad. */
export default function ReplyRate({ jobs }: { jobs: Job[] }) {
  const { t } = useTranslation('admin')
  const [active, setActive] = useState<number | null>(null)
  const months = monthRates(jobs, todayIso(), MONTHS)
  const n = months.length
  const picked = active !== null && active < n ? active : null
  const month = picked === null ? null : months[picked]
  const middle = (i: number) => ((i + 0.5) / n) * 100
  const names: Record<Line, string> = { replied: t('jobs.stats.allReplies'), positive: t('jobs.stats.positive') }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') return setActive(null)
    const move = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (move === 0 || n === 0) return
    e.preventDefault()
    setActive(picked === null ? n - 1 : Math.min(n - 1, Math.max(0, picked + move)))
  }

  return (
    <section className="admin-card">
      <h2>{t('jobs.stats.perMonth')}</h2>
      <div className="rate-legend">
        {LINES.map((line) => <span key={line}><i className={`is-${line}`} />{names[line]}</span>)}
      </div>
      <div className="rate">
        <div className="rate-axis" aria-hidden="true">
          {[0, 50, 100].map((v) => <span key={v} style={{ bottom: `${v}%` }}>{v} %</span>)}
        </div>
        <div
          className="rate-plot"
          role="group"
          aria-label={t('jobs.stats.perMonthLabel')}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerLeave={(e) => {
            // På mobil ska rutan stå kvar efter ett tryck.
            if (e.pointerType === 'mouse') setActive(null)
          }}
        >
          {[0, 50, 100].map((v) => <span key={v} className="rate-grid" style={{ bottom: `${v}%` }} aria-hidden="true" />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {LINES.map((line) => (
              // Månader utan ansökningar hoppas över, så linjen går vidare till nästa som har några.
              <polyline key={line} className={`is-${line}`}
                points={months.flatMap((m, i) => (m.sent > 0 ? [`${middle(i)},${100 - share(m, line)!}`] : [])).join(' ')} />
            ))}
          </svg>
          {months.map((m, i) => (
            <div key={m.month} className={i === picked ? 'rate-col is-active' : 'rate-col'} onPointerEnter={() => setActive(i)}>
              {m.sent > 0 && LINES.map((line) => (
                <i key={line} className={`is-${line}${m.sent < FEW ? ' is-few' : ''}`} style={{ bottom: `${share(m, line)}%` }} />
              ))}
              {/* Varannan göms på smala skärmar, räknat bakifrån så att den här månaden alltid har sin. */}
              <small className={(n - 1 - i) % 2 === 1 ? 'is-extra' : undefined}>{monthName(m.month, 'short')}<br />{m.sent}</small>
            </div>
          ))}
          {month && picked !== null && (
            <div className="rate-tip" role="status" style={{ left: `${middle(picked)}%`, transform: `translateX(-${middle(picked)}%)` }}>
              <strong>{monthName(month.month, 'long')}</strong>
              <span>{t('jobs.stats.sent')}<b>{month.sent}</b></span>
              {LINES.map((line) => (
                <span key={line}>{names[line]}<b>{month[line]} ({percent(ratio(month[line], month.sent))})</b></span>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="muted job-note">{t('jobs.stats.perMonthNote', { few: FEW })}</p>
    </section>
  )
}

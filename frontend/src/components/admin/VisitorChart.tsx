import { type KeyboardEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import type { DayVisits, StatsDay } from '../../api/types'
import type { DayEvents } from './chartEvents'
import { shortDay, yTicks } from './statsView'
import './VisitorChart.css'

interface VisitorChartProps {
  days: StatsDay[]
  /** Lika många dagar direkt innan, äldst först. null när de inte går att hämta. */
  previous: StatsDay[] | null
  /** Rekorddagen. Markeras bara om den ligger i perioden. */
  best: DayVisits | null
  /** Deployer och skickade ansökningar per dag. */
  events: Map<string, DayEvents>
}

/** Fler rader än så göms bakom "+3" i rutan. */
const TIP_EVENTS = 3

/** Besökare per dag som staplar, med förra perioden som linje bakom. Mus, tryck eller piltangenter väljer dag. */
export default function VisitorChart({ days, previous, best, events }: VisitorChartProps) {
  const { t } = useTranslation('admin')
  const [active, setActive] = useState<number | null>(null)

  const n = days.length
  // Bara när perioderna är lika långa hör dag i ihop med dag i.
  const prev = previous && previous.length === n ? previous : null
  const max = Math.max(0, ...days.map(d => d.visits), ...(prev ?? []).map(d => d.visits))
  const ticks = yTicks(max)
  const top = ticks[ticks.length - 1]
  const pct = (v: number) => `${(v / top) * 100}%`
  const inPeriod = days.flatMap(d => events.get(d.day) ?? [])
  const hasDeploys = inPeriod.some(e => e.deploys.length > 0)
  const hasSent = inPeriod.some(e => e.sent.length > 0)
  const hasBest = days.some(d => d.day === best?.day)
  // Datum var 7:e dag räknat bakifrån, så att i dag alltid har ett. 7 dagar får alla.
  const step = n <= 7 ? 1 : 7
  const labelled = (i: number) => (n - 1 - i) % step === 0

  const line = prev?.map((d, i) => `${i + 0.5},${100 - (d.visits / top) * 100}`).join(' ')
  // Efter ett byte från 90 till 7 dagar kan den valda dagen ligga utanför.
  const picked = active !== null && active < n ? active : null
  const day = picked === null ? null : days[picked]

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') return setActive(null)
    const move = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (move === 0 || n === 0) return
    e.preventDefault()
    setActive(picked === null ? n - 1 : Math.min(n - 1, Math.max(0, picked + move)))
  }

  return (
    <>
      <div className="vc-legend">
        <span><i className="vc-key" />{t('stats.thisPeriod')}</span>
        {prev && <span><i className="vc-key is-line" />{t('stats.prevPeriod')}</span>}
        {hasBest && <span><i className="vc-key is-best" />{t('stats.recordDay')}</span>}
        {hasDeploys && <span><i className="vc-key is-deploy" />{t('stats.deploy')}</span>}
        {hasSent && <span><i className="vc-key is-sent" />{t('stats.sentApplication')}</span>}
      </div>
      <div className="vc">
        <div className="vc-yaxis" aria-hidden="true">
          {ticks.map(v => (
            <span key={v} style={{ bottom: pct(v) }}>{v}</span>
          ))}
        </div>
        <div
          className="vc-plot"
          role="group"
          aria-label={t('stats.chartLabel')}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerLeave={e => {
            // På mobil ska rutan stå kvar efter ett tryck.
            if (e.pointerType === 'mouse') setActive(null)
          }}
        >
          {ticks.map(v => (
            <span key={v} className="vc-grid" style={{ bottom: pct(v) }} aria-hidden="true" />
          ))}
          <div className={step > 1 ? 'vc-bars is-dense' : 'vc-bars'}>
            {days.map((d, i) => (
              <div
                key={d.day}
                className={i === picked ? 'vc-col is-active' : 'vc-col'}
                onPointerEnter={() => setActive(i)}
              >
                <span
                  className={d.day === best?.day ? 'vc-bar is-best' : 'vc-bar'}
                  style={{ height: pct(d.visits) }}
                />
                <span className="vc-marks" aria-hidden="true">
                  {(events.get(d.day)?.deploys.length ?? 0) > 0 && <i className="is-deploy" />}
                  {(events.get(d.day)?.sent.length ?? 0) > 0 && <i className="is-sent" />}
                </span>
                {labelled(i) && <span className="vc-xlabel">{shortDay(d.day)}</span>}
              </div>
            ))}
          </div>
          {line && (
            <svg className="vc-line" viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" aria-hidden="true">
              <polyline points={line} />
            </svg>
          )}
          {day && picked !== null && (
            <div
              className="vc-tip"
              role="status"
              style={{
                left: `${((picked + 0.5) / n) * 100}%`,
                // Glider från vänsterkant till högerkant, så rutan håller sig inom diagrammet.
                transform: `translateX(-${((picked + 0.5) / n) * 100}%)`,
              }}
            >
              <strong>{shortDay(day.day)}</strong>
              <span>{t('stats.visitors')}<b>{day.visits}</b></span>
              <span>{t('stats.clicks')}<b>{day.clicks}</b></span>
              {prev && (
                <span className="muted">{shortDay(prev[picked].day)}<b>{prev[picked].visits}</b></span>
              )}
              {day.day === best?.day && <em>{t('stats.recordDay')}</em>}
              <TipEvents kind="is-sent" title={t('stats.sentApplication')} items={events.get(day.day)?.sent ?? []} />
              <TipEvents kind="is-deploy" title={t('stats.deploy')} items={events.get(day.day)?.deploys ?? []} />
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function TipEvents({ kind, title, items }: { kind: string; title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="vc-tip-events">
      <small><i className={`vc-key ${kind}`} />{title}</small>
      {items.slice(0, TIP_EVENTS).map((item, i) => <div key={i}>{item}</div>)}
      {items.length > TIP_EVENTS && <div className="muted">+{items.length - TIP_EVENTS}</div>}
    </div>
  )
}

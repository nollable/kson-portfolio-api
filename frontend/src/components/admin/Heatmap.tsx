import { type CSSProperties, type PointerEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StatsHour } from '../../api/types'
import { percent, shortDay } from './statsView'
import './Heatmap.css'

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
const HOURS = Array.from({ length: 24 }, (_, h) => h)
/** Så många dagar får plats i rutan. Resten blir "+3 dagar", så att den aldrig växer över sidan. */
const TIP_DAYS = 4

const pad = (hour: number) => String(hour).padStart(2, '0')

interface Active {
  weekday: number
  hour: number
  /** Rutans plats i pixlar, räknat från heatmapens kant. */
  bottom: number
  left: number
  /** 0 vid vänsterkanten till 1 vid högerkanten. */
  along: number
}

/** Veckodag gånger timme. Håll över eller tryck på en ruta för antal besök och vilka dagar det var. */
export default function Heatmap({ hours }: { hours: StatsHour[] }) {
  const { t } = useTranslation('admin')
  const box = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<Active | null>(null)
  const cells = new Map(hours.map(h => [`${h.weekday}-${h.hour}`, h]))
  const max = Math.max(1, ...hours.map(h => h.count))
  const total = hours.reduce((sum, h) => sum + h.count, 0)

  function show(e: PointerEvent<HTMLElement>, weekday: number, hour: number) {
    if (!box.current) return
    const outer = box.current.getBoundingClientRect()
    const cell = e.currentTarget.getBoundingClientRect()
    const left = Math.min(outer.width, Math.max(0, cell.left + cell.width / 2 - outer.left))
    setActive({ weekday, hour, left, along: left / outer.width, bottom: outer.bottom - cell.top + 6 })
  }

  const slot = (weekday: number, hour: number) =>
    `${t(`weekdays.${WEEKDAYS[weekday - 1]}`)} ${pad(hour)}–${pad((hour + 1) % 24)}`
  const picked = active && cells.get(`${active.weekday}-${active.hour}`)

  return (
    <section className="admin-card">
      <h2>{t('stats.when')}</h2>
      <div
        className="st-heat-box"
        ref={box}
        onPointerLeave={e => {
          // På mobil ska rutan stå kvar efter ett tryck.
          if (e.pointerType === 'mouse') setActive(null)
        }}
      >
        <div className="st-heat-wrap" onScroll={() => setActive(null)}>
          <div className="st-heat">
            <span />
            {HOURS.map(h => (
              <span key={h} className="st-heat-hour">
                {h % 3 === 0 ? pad(h) : ''}
              </span>
            ))}
            {WEEKDAYS.map((day, d) => [
              <span key={day} className="st-heat-day">{t(`weekdays.${day}`)}</span>,
              ...HOURS.map(h => {
                const n = cells.get(`${d + 1}-${h}`)?.count ?? 0
                const strength = n === 0 ? 0 : 20 + Math.round((n / max) * 80)
                const on = active?.weekday === d + 1 && active.hour === h
                return (
                  <span
                    key={`${day}-${h}`}
                    role="img"
                    className={on ? 'st-heat-cell is-active' : 'st-heat-cell'}
                    style={{ '--heat': `${strength}%` } as CSSProperties}
                    aria-label={`${slot(d + 1, h)}: ${t('stats.heatVisits', { count: n })}`}
                    onPointerEnter={e => show(e, d + 1, h)}
                  />
                )
              }),
            ])}
          </div>
        </div>
        {active && (
          <div
            className="st-heat-tip"
            style={{
              left: active.left,
              bottom: active.bottom,
              // Glider från vänsterkant till högerkant, så rutan håller sig inom kortet.
              transform: `translateX(-${active.along * 100}%)`,
            }}
          >
            <strong>{slot(active.weekday, active.hour)}</strong>
            <span>
              {t('stats.heatVisits', { count: picked?.count ?? 0 })}
              {picked && <span className="muted"> · {t('stats.heatShare', { share: percent(picked.count / total) })}</span>}
            </span>
            {picked && picked.days?.length > 0 && (
              <ul>
                {picked.days.slice(0, TIP_DAYS).map(d => (
                  <li key={d.day}>{shortDay(d.day)}<b>{d.visits}</b></li>
                ))}
                {picked.days.length > TIP_DAYS && (
                  <li>{t('stats.heatMore', { count: picked.days.length - TIP_DAYS })}</li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

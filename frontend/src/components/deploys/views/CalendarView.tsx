import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { getDeployCalendar } from '../../../api/client'
import { trackClick } from '../../../api/stats'
import { formatDay, level, moveDay } from '../viewData'
import './views.css'

/** 20 veckor, en ruta per dag. Peka, tryck eller gå med pilarna för datum och antal. */
export default function CalendarView() {
  const { t, i18n } = useTranslation()
  const { data, isPending } = useQuery({ queryKey: ['deploys', 'calendar'], queryFn: getDeployCalendar, refetchInterval: 5 * 60_000, retry: 1 })
  // null = idag. Då följer valet med när det blir en ny dag.
  const [chosen, setChosen] = useState<number | null>(null)
  const grid = useRef<HTMLDivElement>(null)

  if (!data) return <p className="muted">{isPending ? t('deploys.calendarLoading') : t('deploys.calendarError')}</p>

  const days = data.days
  const active = Math.min(chosen ?? days.length - 1, days.length - 1)
  const text = (i: number) => `${formatDay(days[i].day, i18n.language)}: ${t('deploys.count', { count: days[i].count })}`

  const pick = (i: number) => {
    trackClick('fun:deploys')
    setChosen(i)
  }
  // En enda ruta går att tabba till, sedan går pilarna runt. Annars blir det 140 stopp på vägen förbi.
  const onKeyDown = (e: KeyboardEvent) => {
    const next = moveDay(active, e.key, days.length)
    if (next === active) return
    e.preventDefault()
    setChosen(next)
    grid.current?.querySelectorAll('button')[next]?.focus()
  }

  return (
    <>
      <div className="dv-cal" ref={grid} role="group" aria-label={t('deploys.calendarLabel')} onKeyDown={onKeyDown}>
        {days.map((d, i) => (
          <button
            key={d.day}
            type="button"
            className={`dv-day l${level(d.count)}`}
            tabIndex={i === active ? 0 : -1}
            aria-pressed={i === active}
            aria-label={text(i)}
            title={text(i)}
            onClick={() => pick(i)}
            onFocus={() => setChosen(i)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setChosen(i) }}
          />
        ))}
      </div>
      <div className="dv-ends muted">
        <span>{t('deploys.calendarStart')}</span>
        <span>{t('deploys.calendarEnd')}</span>
      </div>
      <p className="dv-readout" aria-live="polite">{days.length > 0 && text(active)}</p>
    </>
  )
}

import { useQuery } from '@tanstack/react-query'
import { type KeyboardEvent, type PointerEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getHomelabHistory } from '../../../api/client'
import type { HistoryPoint } from '../../../api/types'
import { CHART_HEIGHT, CHART_WIDTH, chartPaths, indexAt } from '../curves'
import { type Machine, percentText, tempText } from '../machines'
import type { MachineViewProps } from '../MachineViews'
import { MachineHead, Temp } from './parts'
import './CurvesView.css'

export default function CurvesView({ machines }: MachineViewProps) {
  const history = useQuery({ queryKey: ['homelab-history'], queryFn: getHomelabHistory, refetchInterval: 5 * 60_000, retry: 1 })
  return (
    <div className="hl-cards">
      {machines.map((m) => (
        <div key={m.id} className="hl-card">
          <MachineHead machine={m} />
          <Curves
            machine={m}
            points={history.data?.nodes.find((n) => n.id === m.id)?.points}
            pending={history.isPending}
            failed={history.isError}
          />
        </div>
      ))}
    </div>
  )
}

interface CurvesProps {
  machine: Machine
  points: HistoryPoint[] | undefined
  pending: boolean
  failed: boolean
}

function Curves({ machine, points, pending, failed }: CurvesProps) {
  const { t, i18n } = useTranslation()
  const [picked, setPicked] = useState<number | null>(null)

  if (machine.state !== 'online') {
    return (
      <>
        <p className="muted curves-note">{t(machine.state === 'resting' ? 'homelab.curves.resting' : 'homelab.curves.offline')}</p>
        <div className="muted curves-axis">
          <span>{t('homelab.curves.dayAgo')}</span>
          <span>{t('homelab.curves.now')}</span>
        </div>
      </>
    )
  }
  if (!points?.length) {
    const key = pending ? 'homelab.curves.loading' : failed ? 'homelab.curves.error' : 'homelab.curves.empty'
    return <p className="muted curves-note">{t(key)}</p>
  }

  const count = points.length
  const index = picked === null ? null : Math.min(picked, count - 1)
  const at = index === null ? null : points[index]
  const time = (point: HistoryPoint) => new Date(point.at).toLocaleTimeString(i18n.t('locale'), { hour: '2-digit', minute: '2-digit' })
  const readout = at === null
    ? ''
    : at.cpuPercent === null && at.memPercent === null && at.tempC === null
      ? `${time(at)} · ${t('homelab.noData')}`
      : `${time(at)} · CPU ${percentText(at.cpuPercent)} · Temp ${tempText(at.tempC)} · RAM ${percentText(at.memPercent)}`

  const point = (e: PointerEvent<HTMLDivElement>) => {
    // Bara själva kurvan räknas, inte namnet till vänster eller värdet till höger.
    const box = (e.currentTarget.querySelector('svg') as SVGSVGElement).getBoundingClientRect()
    if (box.width > 0) setPicked(indexAt((e.clientX - box.left) / box.width, count))
  }
  const key = (e: KeyboardEvent) => {
    const from = index ?? count - 1
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: count - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setPicked(Math.max(0, Math.min(count - 1, to)))
  }

  const rows = [
    { label: 'CPU', values: points.map((p) => p.cpuPercent), color: 'var(--ok)', now: percentText(machine.cpu) },
    { label: 'Temp', values: points.map((p) => p.tempC), color: 'var(--warn)', now: <Temp machine={machine} /> },
    { label: 'RAM', values: points.map((p) => p.memPercent), color: 'var(--lan)', now: percentText(machine.mem) },
  ]

  return (
    <>
      <div
        className="curves"
        role="slider"
        tabIndex={0}
        aria-label={t('homelab.curves.chart', { name: machine.name })}
        aria-valuemin={0}
        aria-valuemax={count - 1}
        aria-valuenow={index ?? count - 1}
        aria-valuetext={readout || undefined}
        onPointerMove={point}
        onPointerDown={point}
        onKeyDown={key}
      >
        {rows.map((row) => {
          const paths = chartPaths(row.values)
          return (
            <div key={row.label} className="curves-row">
              <span className="muted">{row.label}</span>
              <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
                <path d={paths.area} fill={row.color} opacity=".15" />
                <path className="curves-line" d={paths.line} stroke={row.color} />
                {index !== null && <path className="curves-cursor" d={`M${(index / Math.max(1, count - 1)) * CHART_WIDTH} 0V${CHART_HEIGHT}`} />}
              </svg>
              <span className="hl-num curves-now">{row.now}</span>
            </div>
          )
        })}
      </div>
      <div className="muted curves-axis">
        <span>{t('homelab.curves.dayAgo')}</span>
        <span className="curves-readout" aria-hidden="true">{readout}</span>
        <span>{t('homelab.curves.now')}</span>
      </div>
    </>
  )
}

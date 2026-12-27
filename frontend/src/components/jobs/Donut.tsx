import { useState } from 'react'
import { percent, ratio } from '../admin/statsView'
import type { Slice } from './jobCharts'
import './JobCharts.css'

interface DonutProps {
  slices: Slice[]
  /** Texten under summan i mitten. */
  unit: string
  /** Gör raderna i listan till knappar. */
  onPick?: (key: string) => void
}

/** Cirkelns omkrets i svg-enheter. Bitarna ritas som streck längs den. */
const RADIUS = 40
const AROUND = 2 * Math.PI * RADIUS
const GAP = 1.2

/** Cirkeldiagram med alla siffror i listan bredvid. Håll över en bit eller en rad så visas den i mitten. */
export default function Donut({ slices, unit, onPick }: DonutProps) {
  const [active, setActive] = useState<string | null>(null)
  const total = slices.reduce((sum, s) => sum + s.count, 0)
  const picked = slices.find((s) => s.key === active)
  const gap = slices.length > 1 ? GAP : 0
  const startOf = (i: number) => (slices.slice(0, i).reduce((sum, s) => sum + s.count, 0) / total) * AROUND

  return (
    <div className="donut" onPointerLeave={() => setActive(null)}>
      <div className="donut-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {slices.map((s, i) => (
            <circle
              key={s.key}
              className={picked && picked !== s ? 'is-dim' : undefined}
              cx="50"
              cy="50"
              r={RADIUS}
              stroke={s.color}
              strokeDasharray={`${Math.max(0.8, (s.count / total) * AROUND - gap)} ${AROUND}`}
              strokeDashoffset={-startOf(i)}
              onPointerEnter={() => setActive(s.key)}
            />
          ))}
        </svg>
        <div className="donut-middle" aria-hidden="true">
          <strong>{picked ? percent(ratio(picked.count, total)) : total}</strong>
          <span>{picked?.label ?? unit}</span>
        </div>
      </div>
      <ul className="donut-list">
        {slices.map((s) => {
          const row = (
            <>
              <i style={{ background: s.color }} />
              <span>{s.label}</span>
              <b>{s.count}</b>
              <small>{percent(ratio(s.count, total))}</small>
            </>
          )
          return (
            <li key={s.key} className={picked === s ? 'is-active' : undefined} onPointerEnter={() => setActive(s.key)}>
              {onPick ? (
                <button type="button" onClick={() => onPick(s.key)} onFocus={() => setActive(s.key)} onBlur={() => setActive(null)}>{row}</button>
              ) : <div>{row}</div>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

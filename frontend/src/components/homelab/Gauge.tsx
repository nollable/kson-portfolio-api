import { GAUGE_PATH, gaugeDash, gaugeColor } from './gaugeMath'

interface GaugeProps {
  label: string
  value: string
  percent: number | null
}

export default function Gauge({ label, value, percent }: GaugeProps) {
  return (
    <div className="gauge">
      <svg viewBox="0 0 96 56" aria-hidden="true">
        <path className="gauge-bg" d={GAUGE_PATH} />
        <path
          className="gauge-val"
          d={GAUGE_PATH}
          style={{ strokeDasharray: gaugeDash(percent), stroke: gaugeColor(percent ?? 0) }}
        />
      </svg>
      <span className="gauge-value">{value}</span>
      <span className="gauge-label">{label}</span>
    </div>
  )
}

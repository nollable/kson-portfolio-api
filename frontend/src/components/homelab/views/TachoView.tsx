import { useTranslation } from 'react-i18next'
import { TEMP_MAX_C } from '../gaugeMath'
import { loadColor, type Machine, percentText, tempColor, tempLevel, tempText } from '../machines'
import type { MachineViewProps } from '../MachineViews'
import { MachineHead } from './parts'
import './TachoView.css'

const at = (cx: number, cy: number, r: number, degrees: number): [number, number] =>
  [cx + r * Math.cos((degrees * Math.PI) / 180), cy + r * Math.sin((degrees * Math.PI) / 180)]

function arc(cx: number, cy: number, r: number, from: number, to: number): string {
  const text = (d: number) => at(cx, cy, r, d).map((v) => v.toFixed(1)).join(' ')
  return `M${text(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${text(to)}`
}

const TICKS = Array.from({ length: 11 }, (_, i) => i)

interface SmallGaugeProps {
  x: number
  label: string
  value: string
  percent: number | null
  color: string
}

function SmallGauge({ x, label, value, percent, color }: SmallGaugeProps) {
  return (
    <g>
      <path d={arc(x, 86, 34, 150, 390)} className="tacho-track" />
      {percent !== null && (
        <path d={arc(x, 86, 34, 150, 150 + Math.max(1, Math.min(100, percent) * 2.4))} className="tacho-value" stroke={color} />
      )}
      <text x={x} y="92" className="tacho-number">{value}</text>
      <text x={x} y="136" className="tacho-label">{label}</text>
    </g>
  )
}

function Dial({ machine }: { machine: Machine }) {
  const { t } = useTranslation()
  const needle = 135 + Math.max(0, Math.min(100, machine.cpu ?? 0)) * 2.7
  const [nx, ny] = at(110, 100, 74, needle)
  const level = tempLevel(machine.temp, machine.tempWarn)
  const summary = t('homelab.gaugeSummary', {
    name: machine.name, cpu: percentText(machine.cpu), temp: level === 'calm' ? tempText(machine.temp) : `${tempText(machine.temp)}, ${t(`homelab.level.${level}`)}`, mem: percentText(machine.mem),
  })
  const coolant = level === 'calm' ? t('homelab.coolant') : `${t('homelab.coolant')}, ${t(`homelab.level.${level}`)}`
  return (
    <svg viewBox="0 0 420 190" role="img" aria-label={summary} className="tacho">
      <path d={arc(110, 100, 90, 135, 405)} className="tacho-rim" />
      <path d={arc(110, 100, 90, 351, 405)} className="tacho-redline" />
      {TICKS.map((i) => {
        const degrees = 135 + i * 27
        const [x1, y1] = at(110, 100, 80, degrees)
        const [x2, y2] = at(110, 100, 90, degrees)
        const [tx, ty] = at(110, 100, 65, degrees)
        return (
          <g key={i} className={i > 7 ? 'tacho-tick red' : 'tacho-tick'}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} />
            <text x={tx} y={ty + 5}>{i}</text>
          </g>
        )
      })}
      <text x="110" y="150" className="tacho-label">{t('homelab.rpm')}</text>
      {/* Nålen ligger vid noll när maskinen inte svarar, och streckas då. */}
      <line x1="110" y1="100" x2={nx} y2={ny} className={machine.cpu === null ? 'tacho-needle idle' : 'tacho-needle'} />
      <circle cx="110" cy="100" r="8" className="tacho-hub" />
      <SmallGauge x={262} label={coolant} value={tempText(machine.temp)}
        percent={machine.temp === null ? null : (machine.temp / TEMP_MAX_C) * 100} color={tempColor(machine.temp, machine.tempWarn)} />
      <SmallGauge x={362} label={t('homelab.tank')} value={percentText(machine.mem)} percent={machine.mem} color={loadColor(machine.mem)} />
    </svg>
  )
}

export default function TachoView({ machines }: MachineViewProps) {
  return (
    <div className="hl-cards">
      {machines.map((m) => (
        <div key={m.id} className="hl-card">
          <MachineHead machine={m} />
          <Dial machine={m} />
        </div>
      ))}
    </div>
  )
}

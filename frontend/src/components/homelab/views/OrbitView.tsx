import { useTranslation } from 'react-i18next'
import { type Machine, machineColor, percentText } from '../machines'
import type { MachineViewProps } from '../MachineViews'
import { StatusText, Temp } from './parts'
import './OrbitView.css'

const CENTER = { x: 300, y: 170 }

/** Ett varv, i sekunder. Mer CPU ger högre fart. */
const lapSeconds = (cpu: number) => Math.max(8, 46 - cpu * 0.5)

function Planet({ machine, radius, angle }: { machine: Machine; radius: number; angle: number }) {
  const online = machine.state === 'online'
  const size = online ? 7 + (machine.mem ?? 0) / 9 : 7
  return (
    <g className="orbit-turn" style={online ? { animationDuration: `${lapSeconds(machine.cpu ?? 0)}s` } : { animation: 'none' }}>
      <circle
        className={`orbit-planet is-${machine.state}`}
        cx={CENTER.x + radius * Math.cos(angle)}
        cy={CENTER.y + radius * Math.sin(angle)}
        r={size}
        style={{ fill: online ? machineColor(machine) : 'var(--surface)', stroke: machineColor(machine) }}
      />
    </g>
  )
}

export default function OrbitView({ machines }: MachineViewProps) {
  const { t } = useTranslation()
  const gap = machines.length > 1 ? Math.min(48, 100 / (machines.length - 1)) : 0
  return (
    <div className="hl-card">
      <svg viewBox="112 -8 376 356" className="orbit" role="img" aria-label={t('homelab.orbitLabel')}>
        {/* Alla banor först, så att ingen bana ritas över en planet. */}
        {machines.map((m, i) => <circle key={m.id} className="orbit-path" cx={CENTER.x} cy={CENTER.y} r={56 + i * gap} />)}
        {machines.map((m, i) => <Planet key={m.id} machine={m} radius={56 + i * gap} angle={i * 1.9 + 0.5} />)}
        <circle className="orbit-router" cx={CENTER.x} cy={CENTER.y} r="22" />
      </svg>
      <ul className="orbit-list">
        {machines.map((m) => (
          <li key={m.id}>
            <span className="orbit-name">
              <span className={`orbit-dot is-${m.state}`} style={{ borderColor: machineColor(m), background: m.state === 'online' ? machineColor(m) : undefined }} aria-hidden="true" />
              {m.name}
            </span>
            <span className="muted">
              {m.state === 'online' ? <>CPU {percentText(m.cpu)} · RAM {percentText(m.mem)} · <Temp machine={m} /></> : <StatusText machine={m} />}
            </span>
          </li>
        ))}
      </ul>
      <p className="muted orbit-legend">{t('homelab.orbitLegend')}</p>
    </div>
  )
}

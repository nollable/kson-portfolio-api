import type { NodeUptime } from '../../api/types'
import { tempToPercent } from './gaugeMath'
import Gauge from './Gauge'
import UptimeBars from './UptimeBars'
import { useTranslation } from 'react-i18next'
import { type Machine, percentText, statusClass, tempColor, tempText } from './machines'

interface MachineCardProps {
  machine: Machine
  uptime?: NodeUptime
}

export default function MachineCard({ machine, uptime }: MachineCardProps) {
  const { t } = useTranslation()

  const gauges = [
    { label: 'CPU', value: percentText(machine.cpu), percent: machine.cpu },
    {
      label: 'Temp',
      value: tempText(machine.temp),
      percent: tempToPercent(machine.temp),
      color: machine.temp === null ? undefined : tempColor(machine.temp, machine.tempWarn),
    },
    { label: 'RAM', value: percentText(machine.mem), percent: machine.mem },
  ]

  const stats = [
    { label: t('homelab.containers'), value: machine.containers === null ? '–' : String(machine.containers) },
    { label: t('homelab.uptime'), value: machine.uptime ?? '–' },
    { label: 'Disk', value: percentText(machine.disk) },
  ]

  return (
    <div className="machine">
      <div className="machine-head">
        <div>
          <h3>{machine.name}</h3>
          <p>{machine.role}</p>
        </div>
        <span className={statusClass(machine.state)}>{machine.statusText}</span>
      </div>
      <div className="gauges">
        {gauges.map(g => (
          <Gauge key={g.label} label={g.label} value={g.value} percent={g.percent} color={g.color} />
        ))}
      </div>
      <div className="stats">
        {stats.map(s => (
          <div key={s.label} className="stat">
            <span className="stat-label">{s.label}</span>
            <span className="stat-value">{s.value}</span>
          </div>
        ))}
      </div>
      {uptime && <UptimeBars uptime={uptime} />}
    </div>
  )
}

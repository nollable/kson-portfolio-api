import type { HomelabNode, NodeUptime } from '../../api/types'
import type { Status } from '../map/topology'
import { statusClass } from '../map/topology'
import { tempToPercent } from './gaugeMath'
import Gauge from './Gauge'
import UptimeBars from './UptimeBars'
import { useTranslation } from 'react-i18next'

interface MachineCardProps {
  node: HomelabNode
  status: Status
  statusText: string
  uptime?: NodeUptime
}

export default function MachineCard({
  node,
  status,
  statusText,
  uptime,
}: MachineCardProps) {
  const { t } = useTranslation()
  const down = status !== 'online'

  const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v)}%`)

  const gauges = [
    { label: 'CPU', value: pct(node.cpuPercent), percent: node.cpuPercent },
    {
      label: 'Temp',
      value: node.tempC === null ? '–' : `${Math.round(node.tempC)}°`,
      percent: tempToPercent(node.tempC),
    },
    { label: 'RAM', value: pct(node.memPercent), percent: node.memPercent },
  ].map(g => ({
    ...g,
    value: down ? '–' : g.value,
    percent: down ? null : g.percent,
  }))

  const stats = [
    {
      label: t('homelab.containers'),
      value:
        node.containersRunning === null ? '–' : String(node.containersRunning),
    },
    { label: t('homelab.uptime'), value: node.uptime ?? '–' },
    { label: 'Disk', value: pct(node.diskPercent) },
  ].map(s => ({
    ...s,
    value: down ? '–' : s.value,
  }))

  return (
    <div className="machine">
      <div className="machine-head">
        <div>
          <h3>{node.displayName}</h3>
          <p>{node.role}</p>
        </div>
        <span className={statusClass(status)}>{statusText}</span>
      </div>
      <div className="gauges">
        {gauges.map(g => (
          <Gauge
            key={g.label}
            label={g.label}
            value={g.value}
            percent={g.percent}
          />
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

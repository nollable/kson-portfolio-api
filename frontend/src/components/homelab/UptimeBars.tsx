import type { NodeUptime } from '../../api/types'
import { uptimeView } from './uptimeView'

interface UptimeBarsProps {
  uptime: NodeUptime
}

export default function UptimeBars({ uptime }: UptimeBarsProps) {
  const view = uptimeView(uptime)

  return (
    <div className="uptime">
      <div className="uptime-head">
        <span className="stat-label">Senaste 30 dagarna</span>
        <span className="uptime-label">{view.label}</span>
      </div>
      <div className="uptime-bars" role="img" aria-label={`Upptid: ${view.label}`}>
        {view.bars.map((b) => (
          <span key={b.key} className={b.className} title={b.title} />
        ))}
      </div>
    </div>
  )
}

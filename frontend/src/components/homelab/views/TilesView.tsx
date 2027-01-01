import { machineColor, percentText } from '../machines'
import type { MachineViewProps } from '../MachineViews'
import { StatusText, Temp } from './parts'
import './TilesView.css'

export default function TilesView({ machines }: MachineViewProps) {
  return (
    <ul className="hl-tiles">
      {machines.map((m) => (
        <li key={m.id} className={`hl-tile is-${m.state}`} style={{ borderLeftColor: machineColor(m) }}>
          <div className="hl-cut hl-tile-name" title={m.name}>{m.name}</div>
          <div className="hl-num hl-tile-temp"><Temp machine={m} /></div>
          <div className="muted hl-tile-load">CPU {percentText(m.cpu)} · RAM {percentText(m.mem)}</div>
          <StatusText machine={m} />
        </li>
      ))}
    </ul>
  )
}

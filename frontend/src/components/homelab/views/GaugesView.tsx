import { uptimeFor } from '../../../hooks/useUptime'
import MachineCard from '../MachineCard'
import type { MachineViewProps } from '../MachineViews'

/** Dagens kort. */
export default function GaugesView({ machines, uptime }: MachineViewProps) {
  return (
    <div className="grid-cards">
      {machines.map((machine) => <MachineCard key={machine.id} machine={machine} uptime={uptimeFor(uptime, machine.id)} />)}
    </div>
  )
}

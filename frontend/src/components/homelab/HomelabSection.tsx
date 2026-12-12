import type { HomelabSummary } from '../../api/types'
import type { Simulation } from '../map/topology'
import { cardStatus } from '../map/topology'
import MachineCard from './MachineCard'
import DeployTimeline from '../deploys/DeployTimeline'
import { useUptime, uptimeFor } from '../../hooks/useUptime'

interface HomelabSectionProps {
  summary: HomelabSummary | undefined
  isPending: boolean
  error: Error | null
  sim: Simulation
}

export default function HomelabSection({
  summary,
  isPending,
  error,
  sim,
}: HomelabSectionProps) {
  const uptime = useUptime()
  const note = summary?.stale || (summary && error) ? 'Visar senast kända värden' : 'Uppdateras var 30:e sekund'
  
  let content
  // Behåll senast kända data om en enstaka uppdatering misslyckas.
  if (summary) {
    content = (
      <div className="grid-cards">
        {summary.nodes.map((node) => {
          const s = cardStatus(node, sim)
          return <MachineCard key={node.id} node={node} status={s.status} statusText={s.statusText} uptime={uptimeFor(uptime.data, node.id)} />
        })}
      </div>
    )
  } else if (isPending) {
    content = <p className="muted">Hämtar status från maskinerna...</p>
  } else {
    content = <p className="error">Kunde inte nå homelabben just nu.</p>
  }

  return (
    <section id="homelab" className="section">
      <div className="section-head">
        <div>
          <span className="eyebrow">02 / Homelab</span>
          <h2>Maskinerna just nu</h2>
        </div>
        <span className="section-note">{note}</span>
      </div>
      {content}
      <DeployTimeline />
    </section>
  )
}

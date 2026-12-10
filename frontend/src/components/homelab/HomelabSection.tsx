import type { HomelabSummary } from '../../api/types'
import type { Simulation } from '../map/topology'
import { cardStatus } from '../map/topology'
import MachineCard from './MachineCard'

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
  const note = summary?.stale ? 'Visar senast kända värden' : 'Uppdateras var 30:e sekund'
  
  let content
  if (isPending) {
    content = <p className="muted">Hämtar status från maskinerna...</p>
  } else if (error || !summary) {
    content = <p className="error">Kunde inte nå homelabben just nu.</p>
  } else {
    content = (
      <div className="grid-cards">
        {summary.nodes.map((node) => {
          const s = cardStatus(node, sim)
          return (
            <MachineCard 
              key={node.id} 
              node={node} 
              status={s.status} 
              statusText={s.statusText} 
            />
          )
        })}
      </div>
    )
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
    </section>
  )
}

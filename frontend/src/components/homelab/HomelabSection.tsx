import type { HomelabSummary } from '../../api/types'
import type { Simulation } from '../map/topology'
import { cardStatus } from '../map/topology'
import MachineCard from './MachineCard'
import SectionEyebrow from '../home/SectionEyebrow'
import DeployTimeline from '../deploys/DeployTimeline'
import { useUptime, uptimeFor } from '../../hooks/useUptime'
import { useTranslation } from 'react-i18next'
import { useFeatures } from '../../site/features'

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
  const { t } = useTranslation()
  const features = useFeatures()
  const uptime = useUptime(features.uptime)
  const note = summary?.stale || (summary && error) ? t('homelab.stale') : t('homelab.updates')
  
  let content
  // Behåll senast kända data om en enstaka uppdatering misslyckas.
  if (summary) {
    content = (
      <div className="grid-cards">
        {summary.nodes.map((node) => {
          const s = cardStatus(node, sim)
          return <MachineCard key={node.id} node={node} status={s.status} statusText={s.statusText} uptime={features.uptime ? uptimeFor(uptime.data, node.id) : undefined} />
        })}
      </div>
    )
  } else if (isPending) {
    content = <p className="muted">{t('homelab.loading')}</p>
  } else {
    content = <p className="error">{t('homelab.error')}</p>
  }

  return (
    <section id="homelab" className="section">
      <div className="section-head">
        <div>
          <SectionEyebrow id="homelab">Homelab</SectionEyebrow>
          <h2>{t('homelab.heading')}</h2>
        </div>
        <span className="section-note">{note}</span>
      </div>
      {content}
      {features.deploys && <DeployTimeline />}
    </section>
  )
}

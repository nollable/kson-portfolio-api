import type { HomelabSummary } from '../../api/types'
import type { Simulation } from '../map/topology'
import SectionEyebrow from '../home/SectionEyebrow'
import DeployTimeline from '../deploys/DeployTimeline'
import { useUptime } from '../../hooks/useUptime'
import { useTranslation } from 'react-i18next'
import { useFeatures } from '../../site/features'
import MachineViews from './MachineViews'
import ViewSwitch from './ViewSwitch'
import { toMachines } from './machines'
import { useDeployViewChoice, useViewChoice } from './viewChoice'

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
  const machineView = useViewChoice()
  const deployView = useDeployViewChoice()
  const uptime = useUptime(features.uptime && machineView.view === 'GAUGES')
  const note = summary?.stale || (summary && error) ? t('homelab.stale') : t('homelab.updates')

  let content
  // Behåll senast kända data om en enstaka uppdatering misslyckas.
  if (summary) {
    content = <MachineViews view={machineView.view} machines={toMachines(summary.nodes, sim)} uptime={features.uptime ? uptime.data : undefined} />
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
        <div className="hl-tools">
          <span className="section-note">{note}</span>
          {machineView.canSwitch && (
            <ViewSwitch
              text={t('homelab.switch')}
              label={t('homelab.switchLabel', { view: t(`homelab.views.${machineView.view}`) })}
              onNext={machineView.next}
            />
          )}
        </div>
      </div>
      {content}
      {features.deploys && (
        <div className="hl-deploys">
          {deployView.canSwitch && (
            <ViewSwitch
              text={t('homelab.switchDeploys')}
              label={t('homelab.switchDeploysLabel', { view: t(`homelab.deployViews.${deployView.view}`) })}
              onNext={deployView.next}
            />
          )}
          <DeployTimeline />
        </div>
      )}
    </section>
  )
}

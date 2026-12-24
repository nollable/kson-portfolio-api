import type { Launch } from '../../hooks/useDeployTimeline'
import { LAUNCH_COLORS } from './deploys'
import Rocket from './Rocket'
import { useTranslation } from 'react-i18next'

interface DeployLaunchProps {
  launch: Launch | null
}

export default function DeployLaunch({ launch }: DeployLaunchProps) {
  const { t } = useTranslation()
  if (launch === null || !launch.ok) {
    return null
  }

  return (
    <div key={launch.run} className="launch">
      <div className="rocket" style={launch.style}>
        <Rocket colors={LAUNCH_COLORS} big />
      </div>
      <div className="px launch-banner">
        DEPLOY {launch.shortSha} · {t('deploys.ago', { time: launch.ago })}
      </div>
    </div>
  )
}

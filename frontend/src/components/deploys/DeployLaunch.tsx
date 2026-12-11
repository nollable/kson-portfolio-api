import type { Launch } from '../../hooks/useDeployTimeline'
import { LAUNCH_COLORS } from './deploys'
import Rocket from './Rocket'

interface DeployLaunchProps {
  launch: Launch | null
}

export default function DeployLaunch({ launch }: DeployLaunchProps) {
  if (launch === null || !launch.ok) {
    return null
  }

  return (
    <div key={launch.run} className="launch">
      <div className="rocket" style={launch.style}>
        <Rocket colors={LAUNCH_COLORS} big />
      </div>
      <div className="px launch-banner">
        DEPLOY {launch.shortSha} · {launch.ago} sedan
      </div>
    </div>
  )
}

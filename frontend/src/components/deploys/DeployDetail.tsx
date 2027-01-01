import { useTranslation } from 'react-i18next'
import type { TimelineDeploy } from './deploys'

interface DeployDetailProps {
  deploy: TimelineDeploy
  /** "8 / 8" */
  pos: string
  /** Tiden i text, null när den inte säger något. */
  took: string | null
}

/** Raden under alla deployvyer: meddelande, sha, ålder, byggtid och hur det gick. */
export default function DeployDetail({ deploy, pos, took }: DeployDetailProps) {
  const { t } = useTranslation()
  return (
    <div className="deploys-detail">
      <div className="deploys-info">
        <div className="deploys-msg">{deploy.message}</div>
        <div className="deploys-meta">
          <span className="px deploys-pos">{pos}</span> · <span className="mono">{deploy.shortSha}</span> ·{' '}
          {t('deploys.ago', { time: deploy.ago })}{took !== null && <> · {took}</>} · <span className={deploy.statusClass}>{deploy.statusText}</span>
        </div>
      </div>
    </div>
  )
}

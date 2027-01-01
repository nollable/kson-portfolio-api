import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import './deploys.css'

interface DeployHeadProps {
  note: string
  /** Till höger om texten, till exempel knappen som byter vy. */
  action?: ReactNode
}

export default function DeployHead({ note, action }: DeployHeadProps) {
  const { t } = useTranslation()
  const noteText = <span className="section-note">{note}</span>
  return (
    <div className="deploys-head">
      <h3>{t('deploys.heading')}</h3>
      {action ? <div className="deploys-tools">{noteText}{action}</div> : noteText}
    </div>
  )
}

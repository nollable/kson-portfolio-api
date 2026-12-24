import type { NodeUptime } from '../../api/types'
import { uptimeView } from './uptimeView'
import { useTranslation } from 'react-i18next'

interface UptimeBarsProps {
  uptime: NodeUptime
}

export default function UptimeBars({ uptime }: UptimeBarsProps) {
  const { t } = useTranslation()
  const view = uptimeView(uptime)

  return (
    <div className="uptime">
      <div className="uptime-head">
        <span className="stat-label">{t('homelab.last30')}</span>
        <span className="uptime-label">{view.label}</span>
      </div>
      <div className="uptime-bars" role="img" aria-label={t('homelab.uptimeLabel', { label: view.label })}>
        {view.bars.map((b) => (
          <span key={b.key} className={b.className} title={b.title} />
        ))}
      </div>
    </div>
  )
}

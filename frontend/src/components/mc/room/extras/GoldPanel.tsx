import { useTranslation } from 'react-i18next'
import EngineButton from '../panel/EngineButton'
import type { Sound } from '../sound/useSound'

interface GoldPanelProps {
  engine: Sound
}

/** Hojen har ingen egen sida och inget i API:t, så allt om den står här. */
export default function GoldPanel({ engine }: GoldPanelProps) {
  const { t } = useTranslation('mc')
  return (
    <>
      <p className="panel-status ok">{t('extras.gold.status')}</p>
      <h2>{t('extras.gold.name')}</h2>
      <p>{t('extras.gold.text')}</p>
      <div className="panel-actions"><EngineButton engine={engine} /></div>
    </>
  )
}

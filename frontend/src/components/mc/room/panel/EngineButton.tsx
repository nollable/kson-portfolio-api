import { useTranslation } from 'react-i18next'
import type { Sound } from '../sound/useSound'

interface EngineButtonProps {
  engine: Sound
}

export default function EngineButton({ engine }: EngineButtonProps) {
  const { t } = useTranslation('mc')
  return <button type="button" onClick={engine.toggle}>{t(engine.playing ? 'panel.engineOff' : 'panel.engineOn')}</button>
}

import { trackClick } from '../../api/stats'
import { simulationTargets, type Simulation } from './topology'
import { useTranslation } from 'react-i18next'
import { useFeatures } from '../../site/features'

interface MapControlsProps {
  sim: Simulation
  onToggle: (id: string) => void
  overclocking: boolean
  overclockDisabled: boolean
  onOverclock: () => void
  playing: boolean
  playDisabled: boolean
  onPlay: () => void
}

export default function MapControls({ sim, onToggle, overclocking, overclockDisabled, onOverclock, playing, playDisabled, onPlay }: MapControlsProps) {
  const { t } = useTranslation()
  const features = useFeatures()
  const targets = simulationTargets()
  if (!features.outages && !features.overclock && !features.game) return null

  return (
    <div className="map-controls">
      {features.outages && (
        <>
          <span className="label">{t('map.controls.label')}</span>
          {targets.map((target) => (
            <button key={target.id} type="button" className="tog" aria-pressed={!!sim[target.id]} onClick={() => { if (!sim[target.id]) trackClick(`fun:unplug:${target.id}`); onToggle(target.id) }}>
              {t(sim[target.id] ? 'map.controls.plug' : 'map.controls.unplug', { name: target.label })}
            </button>
          ))}
        </>
      )}
      {features.overclock && (
        <button type="button" className="tog" aria-pressed={overclocking} disabled={overclockDisabled} onClick={() => { trackClick('fun:overclock'); onOverclock() }}>
          {t('map.controls.overclock')}
        </button>
      )}
      {features.game && (
        <button type="button" className="tog" aria-pressed={playing} disabled={playDisabled} onClick={() => { trackClick('fun:game:play'); onPlay() }}>
          {t('map.controls.play')}
        </button>
      )}
    </div>
  )
}

import { trackClick } from '../../api/stats'
import type { Simulation } from './topology'
import { useTranslation } from 'react-i18next'
import { useFeatures } from '../../site/features'

/** Samma tecken som i dagens två namn, i annan ordning, så att bredden blir exakt. De syns aldrig, de bara håller platsen. */
const PLACEHOLDERS = ['5i P', '4i PAH']

interface MapControlsProps {
  /** Maskinerna hämtas för första gången: platsen för två och deras knappar hålls, så att sidan inte hoppar när de kommer.
   * Går de inte att hämta hålls ingen plats. */
  pending: boolean
  targets: { id: string; label: string }[]
  /** Maskinen som överklockas. null: den finns inte, och då finns ingen knapp. */
  overclockName: string | null
  sim: Simulation
  onToggle: (id: string) => void
  overclocking: boolean
  overclockDisabled: boolean
  onOverclock: () => void
  playing: boolean
  playDisabled: boolean
  onPlay: () => void
}

export default function MapControls({ pending, targets, overclockName, sim, onToggle, overclocking, overclockDisabled, onOverclock, playing, playDisabled, onPlay }: MapControlsProps) {
  const { t } = useTranslation()
  const features = useFeatures()
  if (!features.outages && !features.overclock && !features.game) return null

  return (
    <div className="map-controls">
      {features.outages && (
        <>
          <span className="label">{t('map.controls.label')}</span>
          {pending && PLACEHOLDERS.map((name) => <Placeholder key={name} text={t('map.controls.unplug', { name })} />)}
          {targets.map((target) => (
            <button key={target.id} type="button" className="tog" aria-pressed={!!sim[target.id]} onClick={() => { if (!sim[target.id]) trackClick(`fun:unplug:${target.id}`); onToggle(target.id) }}>
              {t(sim[target.id] ? 'map.controls.plug' : 'map.controls.unplug', { name: target.label })}
            </button>
          ))}
        </>
      )}
      {features.overclock && pending && <Placeholder text={t('map.controls.overclock', { name: PLACEHOLDERS[0] })} />}
      {features.overclock && overclockName !== null && (
        <button type="button" className="tog" aria-pressed={overclocking} disabled={overclockDisabled} onClick={() => { trackClick('fun:overclock'); onOverclock() }}>
          {t('map.controls.overclock', { name: overclockName })}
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

/** Tar samma plats som en knapp. visibility: hidden döljer den även för skärmläsare och tangentbord. */
function Placeholder({ text }: { text: string }) {
  return <button type="button" className="tog" disabled style={{ visibility: 'hidden' }}>{text}</button>
}

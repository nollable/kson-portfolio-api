import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { AdminMotorcycle, EngineRecording } from '../../../../api/types'
import { nameWithYear } from '../../../mc/garage/garageText'
import SoundEditor from './SoundEditor'
import { useListen } from './useListen'

interface SoundCardProps {
  recording: EngineRecording
  /** Hojarna som har ljudet. */
  bikes: AdminMotorcycle[]
  open: boolean
  onToggle: () => void
}

/** Ett ljud i biblioteket. Öppnat går det att redigera. */
export default function SoundCard({ recording, bikes, open, onToggle }: SoundCardProps) {
  const { t } = useTranslation('adminMc')
  const { playing, play, stop } = useListen()
  return (
    <li className="admin-card af">
      <div className="sound-row">
        <div>
          <h2>{recording.name}</h2>
          <p className="muted">
            {bikes.length === 0 ? t('sounds.unused') : t('sounds.usedBy')}
            {bikes.map((bike, i) => (
              <span key={bike.slug}>{i > 0 && ', '}<Link viewTransition to={`/admin/mc/${bike.slug}`}>{nameWithYear(bike)}</Link></span>
            ))}
          </p>
        </div>
        <div className="af-inline">
          {!open && (
            <button type="button" className="ap-btn" onClick={() => (playing ? stop() : play(recording))}>
              {t(playing ? 'edit.stop' : 'edit.listen')}
            </button>
          )}
          <button type="button" className="ap-btn" aria-expanded={open} onClick={() => { stop(); onToggle() }}>
            {t(open ? 'sounds.close' : 'sounds.edit')}
          </button>
        </div>
      </div>
      {open && <SoundEditor recording={recording} bikes={bikes} />}
    </li>
  )
}

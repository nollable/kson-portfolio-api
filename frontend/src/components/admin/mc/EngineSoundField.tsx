import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { listSounds } from '../../../api/sounds'
import type { EngineSound } from '../../../api/types'
import { canStart, startBike } from '../../mc/room/sound/startBike'

const SOUNDS = ['V_TWIN', 'FOUR', 'SINGLE', 'NONE'] as const satisfies EngineSound[]
const isSimple = (value: string): value is EngineSound => (SOUNDS as readonly string[]).includes(value)

/** Så länge låter motorn när man lyssnar, om man inte stänger av den själv. En inspelad behöver hinna starta. */
const LISTEN_MS = 4000
const LISTEN_RECORDED_MS = 12_000

export interface ChosenSound {
  /** Det enkla ljudet. Hörs också om det inspelade inte går att hämta. */
  engineSound: EngineSound
  engineRecordingId: string | null
}

interface EngineSoundFieldProps {
  value: ChosenSound
  onChange: (value: ChosenSound) => void
}

/** Hojens motorljud: ett inspelat ur biblioteket eller ett av de enkla, med en knapp för att lyssna. */
export default function EngineSoundField({ value, onChange }: EngineSoundFieldProps) {
  const { t } = useTranslation('adminMc')
  const { data: sounds = [] } = useQuery({ queryKey: ['admin-sounds'], queryFn: listSounds, retry: false })
  const recordings = sounds.filter(({ category }) => category === 'ENGINE')
  const [playing, setPlaying] = useState(false)
  const turnOff = useRef<(() => void) | null>(null)
  const chosen = {
    engineSound: value.engineSound,
    engineRecording: recordings.find(({ id }) => id === value.engineRecordingId) ?? null,
  }

  const stop = () => {
    turnOff.current?.()
    turnOff.current = null
    setPlaying(false)
  }
  const listen = () => {
    const engine = startBike(chosen)
    const timer = window.setTimeout(stop, chosen.engineRecording ? LISTEN_RECORDED_MS : LISTEN_MS)
    turnOff.current = () => {
      window.clearTimeout(timer)
      engine.stop()
    }
    setPlaying(true)
  }
  // Tyst när man lämnar sidan.
  useEffect(() => () => turnOff.current?.(), [])

  return (
    <div className="af-field">
      <label className="af-label" htmlFor="engine-sound">{t('edit.engineSound')}</label>
      <div className="af-inline mc-engine">
        <select id="engine-sound" value={value.engineRecordingId ?? value.engineSound} onChange={(e) => {
          stop()
          const choice = e.target.value
          onChange(isSimple(choice) ? { engineSound: choice, engineRecordingId: null } : { ...value, engineRecordingId: choice })
        }}>
          {/* Listan är inte hämtad än, eller gick inte att hämta. Valet ska synas och sparas ändå. */}
          {value.engineRecordingId && !chosen.engineRecording && <option value={value.engineRecordingId}>{t('edit.recorded')}</option>}
          {recordings.length > 0 && (
            <optgroup label={t('edit.recordedSounds')}>
              {recordings.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </optgroup>
          )}
          <optgroup label={t('edit.simpleSounds')}>
            {SOUNDS.map((sound) => <option key={sound} value={sound}>{t(`edit.engineSounds.${sound}`)}</option>)}
          </optgroup>
        </select>
        <button type="button" className="ap-btn" disabled={!canStart(chosen)} onClick={playing ? stop : listen}>
          {t(playing ? 'edit.stop' : 'edit.listen')}
        </button>
      </div>
      <span className="af-hint">{t('edit.engineHint')} <Link viewTransition to="/admin/mc/sounds">{t('edit.soundLibrary')}</Link></span>
    </div>
  )
}

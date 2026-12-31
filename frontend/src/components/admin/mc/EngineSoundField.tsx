import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { EngineSound } from '../../../api/types'
import { startEngine } from '../../mc/room/sound/engine'

const SOUNDS = ['V_TWIN', 'FOUR', 'SINGLE', 'NONE'] as const satisfies EngineSound[]

/** Så länge låter motorn när man lyssnar, om man inte stänger av den själv. */
const LISTEN_MS = 4000

interface EngineSoundFieldProps {
  value: EngineSound
  onChange: (value: EngineSound) => void
}

/** Hojens motorljud, med en knapp för att lyssna. */
export default function EngineSoundField({ value, onChange }: EngineSoundFieldProps) {
  const { t } = useTranslation('adminMc')
  const [playing, setPlaying] = useState(false)
  const turnOff = useRef<(() => void) | null>(null)

  const stop = () => {
    turnOff.current?.()
    turnOff.current = null
    setPlaying(false)
  }
  const listen = () => {
    const engineOff = startEngine(value)
    const timer = window.setTimeout(stop, LISTEN_MS)
    turnOff.current = () => {
      window.clearTimeout(timer)
      engineOff()
    }
    setPlaying(true)
  }
  // Tyst när man lämnar sidan.
  useEffect(() => () => turnOff.current?.(), [])

  return (
    <div className="af-field">
      <label className="af-label" htmlFor="engine-sound">{t('edit.engineSound')}</label>
      <div className="af-inline mc-engine">
        <select id="engine-sound" value={value} onChange={(e) => {
          stop()
          onChange(e.target.value as EngineSound)
        }}>
          {SOUNDS.map((sound) => <option key={sound} value={sound}>{t(`edit.engineSounds.${sound}`)}</option>)}
        </select>
        <button type="button" className="ap-btn" disabled={value === 'NONE'} onClick={playing ? stop : listen}>
          {t(playing ? 'edit.stop' : 'edit.listen')}
        </button>
      </div>
      <span className="af-hint">{t('edit.engineHint')}</span>
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { percentText, statusClass, tempColor, tempLevel, tempText } from '../machines'
import type { MachineViewProps } from '../MachineViews'
import Sprite, { type SpriteMood } from './Sprite'
import './PixelView.css'

export default function PixelView({ machines }: MachineViewProps) {
  const { t } = useTranslation()
  return (
    <div className="pixels">
      {machines.map((m) => {
        const level = tempLevel(m.temp, m.tempWarn)
        const mood: SpriteMood = m.state === 'online' ? level : m.state
        return (
          <div key={m.id} className="hl-card pixel-card">
            <div className="pixel-art"><Sprite kind={m.kind} mood={mood} /></div>
            <h3>{m.name}</h3>
            {m.state === 'online' ? (
              <>
                <p style={{ color: tempColor(m.temp, m.tempWarn) }}>{tempText(m.temp)}{m.temp !== null && `, ${t(`homelab.level.${level}`)}`}</p>
                <p className="muted">CPU {percentText(m.cpu)} · RAM {percentText(m.mem)}</p>
              </>
            ) : (
              <p className={statusClass(m.state)}>{t(m.state === 'resting' ? 'homelab.sleeps' : 'homelab.noAnswer')}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

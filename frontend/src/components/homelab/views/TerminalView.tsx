import { useTranslation } from 'react-i18next'
import { TEMP_MAX_C } from '../gaugeMath'
import { loadColor, type Machine, percentText, statusClass, tempColor, tempLevel, tempText } from '../machines'
import type { MachineViewProps } from '../MachineViews'
import './TerminalView.css'

const CELLS = 20

function Bar({ label, percent, color, text }: { label: string; percent: number | null; color: string; text: string }) {
  const filled = percent === null ? 0 : Math.round(Math.max(0, Math.min(100, percent)) / (100 / CELLS))
  return (
    <>
      {` ${label} `}
      <span style={{ color }}>{'█'.repeat(filled)}</span>
      <span className="term-empty">{'█'.repeat(CELLS - filled)}</span>
      {` ${text.padStart(4)}\n`}
    </>
  )
}

export default function TerminalView({ machines }: MachineViewProps) {
  const { t } = useTranslation()
  const mark = (m: Machine) => {
    const level = tempLevel(m.temp, m.tempWarn)
    return level === 'calm' ? '' : ` ${t(`homelab.level.${level}`)}`
  }
  return (
    <div className="hl-card term-view">
      {/* Staplarna är tecken, så en skärmläsare får listan nedanför i stället. */}
      <pre aria-hidden="true">
        <span className="term-ok">{t('homelab.prompt')}</span>{':~$ homelab top\n\n'}
        {machines.map((m) => (
          <span key={m.id}>
            <span className="term-name">{m.name}</span>{'  '}<span className={statusClass(m.state)}>{m.statusText}</span>{'\n'}
            {m.state === 'online' && (
              <>
                <Bar label="cpu" percent={m.cpu} color={loadColor(m.cpu)} text={percentText(m.cpu)} />
                <Bar label="ram" percent={m.mem} color={loadColor(m.mem)} text={percentText(m.mem)} />
                <Bar label="tmp" percent={m.temp === null ? null : (m.temp / TEMP_MAX_C) * 100} color={tempColor(m.temp, m.tempWarn)} text={`${tempText(m.temp)}${mark(m)}`} />
              </>
            )}
            {'\n'}
          </span>
        ))}
        <span className="term-ok">{t('homelab.prompt')}</span>{':~$ '}<span className="term-caret">_</span>
      </pre>
      <ul className="sr-only">
        {machines.map((m) => (
          <li key={m.id}>
            {m.name}: {m.statusText}
            {m.state === 'online' && `, CPU ${percentText(m.cpu)}, RAM ${percentText(m.mem)}, Temp ${tempText(m.temp)}${mark(m)}`}
          </li>
        ))}
      </ul>
    </div>
  )
}

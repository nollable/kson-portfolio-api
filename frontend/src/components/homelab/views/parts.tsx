// Småbitar som flera vyer ritar likadant.
import { useTranslation } from 'react-i18next'
import { type Machine, statusClass, tempColor, tempLevel, tempText } from '../machines'

export function StatusText({ machine }: { machine: Machine }) {
  return <span className={statusClass(machine.state)}>{machine.statusText}</span>
}

/** Temperaturen i sin färg. Varm och het har även ett tecken och ett uppläst ord, så att färgen inte är enda skillnaden. */
export function Temp({ machine }: { machine: Machine }) {
  const { t } = useTranslation()
  const level = tempLevel(machine.temp, machine.tempWarn)
  return (
    <span style={{ color: tempColor(machine.temp, machine.tempWarn) }}>
      {tempText(machine.temp)}
      {level !== 'calm' && (
        <>
          <span className="hl-mark" aria-hidden="true">{level === 'hot' ? '▲▲' : '▲'}</span>
          <span className="sr-only"> {t(`homelab.level.${level}`)}</span>
        </>
      )}
    </span>
  )
}

export function MachineHead({ machine }: { machine: Machine }) {
  return (
    <div className="hl-head">
      <div>
        <h3>{machine.name}</h3>
        <p>{machine.role}</p>
      </div>
      <StatusText machine={machine} />
    </div>
  )
}

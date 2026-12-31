import { useTranslation } from 'react-i18next'
import type { Wheels } from '../../../../api/types'
import { SPRITE } from '../../../mc/garage/stage'
import { NEW_WHEELS, toWheelFields, WHEEL_FIELDS, type WheelFields } from './wheels'

interface WheelsFormProps {
  fields: WheelFields
  /** Hjulen i fälten: null när de är tomma, och undefined när hjulen inte ryms i bilden. */
  wheels: Wheels | null | undefined
  changed: boolean
  busy: boolean
  saving: boolean
  /** null ångrar det som inte är sparat. */
  onChange: (fields: WheelFields | null) => void
  onSave: (wheels: Wheels | null) => void
}

/** Var hjulen sitter, i siffror. Samma hjul som ringarna på bilden. */
export default function WheelsForm({ fields, wheels, changed, busy, saving, onChange, onSave }: WheelsFormProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  return (
    <form className="af" noValidate onSubmit={(e) => {
      e.preventDefault()
      if (wheels !== undefined) onSave(wheels)
    }}>
      <div>
        <h3>{t('sprite.wheels')}</h3>
        <span className="af-hint">{t('sprite.wheelsHint')}</span>
      </div>
      {wheels !== null && (
        <div className="lamp-fields wheel-fields">
          {WHEEL_FIELDS.map((field) => (
            <label key={field} className={wheels === undefined ? 'af-field has-error' : 'af-field'}>
              <span className="af-label">{t(`sprite.wheel.${field}`)}</span>
              <input type="number" inputMode="numeric" min={field === 'radius' ? 1 : 0}
                max={field === 'rearX' || field === 'frontX' ? SPRITE.width : SPRITE.height} value={fields[field]}
                onChange={(e) => onChange({ ...fields, [field]: e.target.value })} />
            </label>
          ))}
        </div>
      )}
      {wheels === undefined && <span className="af-error" role="alert">{t('sprite.wheelsOutside')}</span>}
      <div className="af-inline">
        {wheels === null && (
          <button type="button" className="ap-btn" disabled={busy} onClick={() => onChange(toWheelFields(NEW_WHEELS))}>
            {t('sprite.addWheels')}
          </button>
        )}
        <button type="submit" className="ap-btn primary" disabled={busy || !changed || wheels === undefined}>
          {t(saving ? 'admin:edit.saving' : 'sprite.saveWheels')}
        </button>
        {changed && (
          <button type="button" className="ap-btn" disabled={busy} onClick={() => onChange(null)}>{t('sprite.undo')}</button>
        )}
        {wheels !== null && (
          <button type="button" className="ap-btn" disabled={busy} onClick={() => onChange(toWheelFields(null))}>
            {t('sprite.noWheels')}
          </button>
        )}
      </div>
    </form>
  )
}

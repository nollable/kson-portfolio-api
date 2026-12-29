import { useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { CONTACT_LIMITS, ContactApiError, sendContact } from '../../api/contact'
import { trackClick } from '../../api/stats'
import type { ContactField, ContactInput } from '../../api/types'
import { isChanged, openMailWithoutAsking, useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import { EMPTY_CONTACT, validateContact } from './contactValidation'
import { useClothes, useMoves, useOutfit } from '../../site/figure'
import Figure from './Figure'
import { useTranslation } from 'react-i18next'
import { TextArea, TextInput } from '../form/TextInput'

/** Pixelkonfetti: 14 bitar runt figuren, med riktning, avstånd och färg som CSS-variabler. */
const CONFETTI = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 - Math.PI / 2
  const distance = 70 + (i % 3) * 22
  return {
    '--x': `${Math.round(Math.cos(angle) * distance)}px`,
    '--y': `${Math.round(Math.sin(angle) * distance * 0.8)}px`,
    '--r': `${(i % 2 ? 1 : -1) * (90 + i * 20)}deg`,
    '--c': ['var(--accent)', 'var(--lan)', 'var(--warn)', 'var(--danger)'][i % 4],
  } as CSSProperties
})

interface ContactFormProps {
  directEmail: string
  /** Visar en Stäng-knapp i tack-läget när formuläret ligger i en ruta. */
  onClose?: () => void
}

type Status = 'idle' | 'sending' | 'sent'

interface FieldProps {
  field: ContactField
  label: string
  values: ContactInput
  error: string | undefined
  onChange: (field: ContactField, value: string) => void
  onBlur: (field: ContactField) => void
  type?: string
  autoComplete?: string
  optional?: boolean
  multiline?: boolean
}

/** Ett fält med label, felmeddelande och (för meddelandet) teckenräknare. */
function Field({ field, label, values, error, onChange, onBlur, type = 'text', autoComplete, optional, multiline }: FieldProps) {
  const { t } = useTranslation()
  const id = `cf-${field}`
  const errorId = `${id}-error`
  const max = CONTACT_LIMITS[field]
  const common = {
    id,
    name: field,
    className: 'cf-input',
    value: values[field],
    maxLength: max + 50,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    onBlur: () => onBlur(field),
  }
  return (
    <div className="cf-field">
      <label className="cf-label" htmlFor={id}>
        {label}
        {optional && <span className="cf-optional">{t('contactForm.optional')}</span>}
        {multiline && (
          <span className={`cf-count${values[field].length > max ? ' is-over' : ''}`}>
            {values[field].length} / {max}
          </span>
        )}
      </label>
      {multiline ? (
        <TextArea {...common} rows={6} onChange={(e) => onChange(field, e.target.value)} />
      ) : (
        <TextInput {...common} type={type} autoComplete={autoComplete} onChange={(e) => onChange(field, e.target.value)} />
      )}
      {error && (
        <span className="cf-error" id={errorId}>
          {error}
        </span>
      )}
    </div>
  )
}

/** Kontaktformuläret: validering medan man skriver, skickar-läge och tack-läge. */
export default function ContactForm({ directEmail, onClose }: ContactFormProps) {
  const { t } = useTranslation()
  const outfit = useOutfit(useClothes())
  const { idle } = useMoves()
  const [values, setValues] = useState<ContactInput>(EMPTY_CONTACT)
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({})
  const [tried, setTried] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  // När det är skickat ligger värdena kvar tills man stänger, men då finns inget att förlora.
  useUnsavedChanges(status !== 'sent' && isChanged(EMPTY_CONTACT, values))

  const errors = validateContact(values)
  const shown = (field: ContactField) => (touched[field] || tried ? errors[field] : undefined)

  const change = (field: ContactField, value: string) => setValues((v) => ({ ...v, [field]: value }))
  const blur = (field: ContactField) => setTouched((t) => ({ ...t, [field]: true }))

  const reset = () => {
    setValues(EMPTY_CONTACT)
    setTouched({})
    setTried(false)
    setError(null)
    setStatus('idle')
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTried(true)
    if (Object.keys(errors).length > 0) return
    setStatus('sending')
    setError(null)
    try {
      await sendContact(values)
      setStatus('sent')
    } catch (err) {
      setStatus('idle')
      setError(
        err instanceof ContactApiError ? err.message : t('contactForm.errors.failed')
      )
    }
  }

  if (status === 'sent') {
    return (
      <div className="cf-thanks" role="status">
        <div className="cf-cheer" aria-hidden="true">
          {CONFETTI.map((style, i) => (
            <span key={i} className="cf-confetti" style={style} />
          ))}
          <div className="cf-cheer-figure">
            <Figure pose="thumbs" outfit={outfit} idle={idle} size={128} alt="" />
            <span className="cf-cheer-blink">
              <Figure pose="thumbs" face="blink" outfit={outfit} idle={idle} size={128} alt="" />
            </span>
          </div>
          <p className="cf-cheer-bubble">{t('contactForm.cheer')}</p>
        </div>
        <h4>{t('contactForm.sent')}</h4>
        <p>{t('contactForm.reply')}</p>
        <div className="cf-actions">
          {onClose && (
            <button
              type="button"
              className="px-btn primary"
              onClick={() => {
                onClose()
                reset()
              }}
            >
              {t('common.close')}
            </button>
          )}
          <button type="button" className="px-btn" onClick={reset}>
            {t('contactForm.another')}
          </button>
        </div>
      </div>
    )
  }

  const props = { values, onChange: change, onBlur: blur }
  return (
    <form className="cf" noValidate onSubmit={submit}>
      <div className="cf-row">
        <Field field="name" label={t('contactForm.name')} autoComplete="name" error={shown('name')} {...props} />
        <Field field="email" label={t('contactForm.email')} type="email" autoComplete="email" error={shown('email')} {...props} />
      </div>
      <div className="cf-row">
        <Field field="subject" label={t('contactForm.subject')} error={shown('subject')} {...props} />
        <Field field="company" label={t('contactForm.company')} autoComplete="organization" optional error={shown('company')} {...props} />
      </div>
      <Field field="message" label={t('contactForm.message')} multiline error={shown('message')} {...props} />

      <div className="cf-hp" aria-hidden="true">
        <label htmlFor="cf-website">{t('contactForm.website')}</label>
        <input
          id="cf-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => setValues((v) => ({ ...v, website: e.target.value }))}
        />
      </div>

      <div className="cf-actions">
        <button type="submit" className="px-btn primary" disabled={status === 'sending'}>
          {status === 'sending' ? t('contactForm.sending') : t('contactForm.send')}
        </button>
        <a className="cf-direct" href={`mailto:${directEmail}`} onClick={() => { trackClick('contact:email'); openMailWithoutAsking() }}>
          {t('contactForm.direct')}
        </a>
      </div>

      {error && (
        <p className="cf-status is-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

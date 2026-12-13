import { useState } from 'react'
import type { FormEvent } from 'react'
import { CONTACT_LIMITS, ContactApiError, sendContact } from '../../api/contact'
import { trackClick } from '../../api/stats'
import type { ContactField, ContactInput } from '../../api/types'
import { EMPTY_CONTACT, validateContact } from './contactValidation'

interface ContactFormProps {
  directEmail: string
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
        {optional && <span className="cf-optional">valfritt</span>}
        {multiline && (
          <span className={`cf-count${values[field].length > max ? ' is-over' : ''}`}>
            {values[field].length} / {max}
          </span>
        )}
      </label>
      {multiline ? (
        <textarea {...common} rows={6} onChange={(e) => onChange(field, e.target.value)} />
      ) : (
        <input {...common} type={type} autoComplete={autoComplete} onChange={(e) => onChange(field, e.target.value)} />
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
export default function ContactForm({ directEmail }: ContactFormProps) {
  const [values, setValues] = useState<ContactInput>(EMPTY_CONTACT)
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({})
  const [tried, setTried] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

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
        err instanceof ContactApiError ? err.message : 'Kunde inte skicka just nu. Försök igen senare, eller mejla direkt.'
      )
    }
  }

  if (status === 'sent') {
    return (
      <div className="cf-thanks" role="status">
        <h4>Tack!</h4>
        <p>Meddelandet är skickat. Jag svarar så snart jag kan, oftast samma dag.</p>
        <button type="button" className="px-btn" onClick={reset}>
          Skriv ett till
        </button>
      </div>
    )
  }

  const props = { values, onChange: change, onBlur: blur }
  return (
    <form className="cf" noValidate onSubmit={submit}>
      <div className="cf-row">
        <Field field="name" label="Namn" autoComplete="name" error={shown('name')} {...props} />
        <Field field="email" label="E-post" type="email" autoComplete="email" error={shown('email')} {...props} />
      </div>
      <div className="cf-row">
        <Field field="subject" label="Ämne" error={shown('subject')} {...props} />
        <Field field="company" label="Företag" autoComplete="organization" optional error={shown('company')} {...props} />
      </div>
      <Field field="message" label="Meddelande" multiline error={shown('message')} {...props} />

      <div className="cf-hp" aria-hidden="true">
        <label htmlFor="cf-website">Webbplats</label>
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
          {status === 'sending' ? 'Skickar...' : 'Skicka meddelande'}
        </button>
        <a className="cf-direct" href={`mailto:${directEmail}`} onClick={() => trackClick('contact:email')}>
          eller mejla direkt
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

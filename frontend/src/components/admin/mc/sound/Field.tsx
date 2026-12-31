import type { ReactNode } from 'react'

interface FieldProps {
  label: string
  hint?: string
  error?: ReactNode
  children: ReactNode
}

export default function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label className={error ? 'af-field has-error' : 'af-field'}>
      <span className="af-label">{label}</span>
      {children}
      {hint && <span className="af-hint">{hint}</span>}
      {error}
    </label>
  )
}

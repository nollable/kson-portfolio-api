import { type ChangeEvent, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { SOUND_TYPES } from './readSound'

interface FileButtonProps {
  label: string
  /** Filen skickas just nu. */
  busy: boolean
  disabled: boolean
  className?: string
  onFile: (file: File) => void
}

/** En knapp som väljer en ljudfil. */
export default function FileButton({ label, busy, disabled, className = 'ap-btn', onFile }: FileButtonProps) {
  const { t } = useTranslation('admin')
  const input = useRef<HTMLInputElement>(null)
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Annars händer inget när samma fil väljs igen.
    e.target.value = ''
    if (file) onFile(file)
  }
  return (
    <>
      <input ref={input} type="file" accept={SOUND_TYPES} hidden aria-label={label} onChange={onChange} />
      <button type="button" className={className} disabled={disabled} onClick={() => input.current?.click()}>
        {busy ? t('cv.uploading') : label}
      </button>
    </>
  )
}

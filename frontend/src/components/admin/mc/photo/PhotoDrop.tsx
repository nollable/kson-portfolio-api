import { type ChangeEvent, type DragEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import './photo.css'

interface PhotoDropProps {
  label: string
  disabled: boolean
  /** Hur det går, eller vad som nyss hände. */
  status: string
  onFiles: (files: File[]) => void
}

/** Välj foton med knappen, eller släpp dem i rutan. */
export default function PhotoDrop({ label, disabled, status, onFiles }: PhotoDropProps) {
  const { t } = useTranslation('adminMc')
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    // Annars händer inget när samma foto väljs igen.
    e.target.value = ''
    if (files.length > 0) onFiles(files)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    const files = [...e.dataTransfer.files]
    if (files.length > 0 && !disabled) onFiles(files)
  }

  return (
    <div className={over ? 'photo-drop is-over' : 'photo-drop'} onDrop={onDrop} onDragLeave={() => setOver(false)}
      // Utan det öppnar webbläsaren filen i stället.
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}>
      <input ref={input} type="file" accept="image/*" multiple hidden aria-label={label} onChange={onChange} />
      <button type="button" className="ap-btn primary" disabled={disabled} onClick={() => input.current?.click()}>{label}</button>
      <span className="af-hint">{t('photo.drop')}</span>
      <span role="status">{status}</span>
    </div>
  )
}

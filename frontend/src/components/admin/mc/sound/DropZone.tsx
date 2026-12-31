import { type DragEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import FileButton from './FileButton'

interface DropZoneProps {
  busy: boolean
  onFile: (file: File) => void
}

/** Släpp en ljudfil här, eller välj en. */
export default function DropZone({ busy, onFile }: DropZoneProps) {
  const { t } = useTranslation('adminMc')
  const [over, setOver] = useState(false)
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    const file = e.dataTransfer.files[0]
    if (file && !busy) onFile(file)
  }
  return (
    <div className={over ? 'sound-drop is-over' : 'sound-drop'} onDrop={onDrop} onDragLeave={() => setOver(false)}
      // Utan det öppnar webbläsaren filen i stället.
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}>
      <FileButton label={t('sounds.add')} busyLabel={t('sounds.opening')} busy={busy} disabled={busy} className="btn primary" onFile={onFile} />
      <span>{t('sounds.drop')}</span>
    </div>
  )
}

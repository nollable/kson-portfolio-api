import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ImageVisibility, MotorcycleImage, Translated } from '../../../../api/types'
import { isChanged, useCloseGuard, useReportChanges, useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import TextPair from '../../site/TextPair'
import PhotoEditor from '../photo/PhotoEditor'
import { VISIBILITIES } from './galleryOrder'

interface PhotoDialogProps {
  slug: string
  photo: MotorcycleImage
  position: number
  busy: boolean
  error: string | null
  onText: (text: Translated) => Promise<unknown>
  onVisibility: (to: ImageVisibility) => void
  onCover: (cover: boolean) => void
  /** Bilden har beskurits, vridits eller fått nytt ljus. */
  onEdited: () => void
  onDelete: () => void
  onClose: () => void
}

const MAX_ALT = 200

/** En bild ur galleriet: var den syns, beskrivningen och resten man kan göra med den. */
export default function PhotoDialog({ slug, photo, position, busy, error, onText, onVisibility, onCover, onEdited, onDelete, onClose }: PhotoDialogProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const ref = useRef<HTMLDialogElement>(null)
  const saved = { sv: photo.alt, en: photo.altEn }
  const [text, setText] = useState<Translated>(saved)
  const [editing, setEditing] = useState(false)
  const edited = isChanged(saved, text)
  const { onChanged, mayClose } = useCloseGuard()
  useReportChanges(edited, onChanged)
  useUnsavedChanges(edited)

  useEffect(() => ref.current?.showModal(), [])

  const close = async () => {
    if (await mayClose()) ref.current?.close()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    // Felet visas i rutan, och texten är kvar.
    onText(text).catch(() => {})
  }

  return (
    <dialog ref={ref} className="cf-dialog photo-editor" aria-label={t('gallery.dialog', { position })} onClose={onClose}
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        // Escape. En ruta ovanpå, som redigeraren, skickar också hit sitt cancel.
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        void close()
      }}>
      <div className="cf-dialog-bar">
        <span>{t('gallery.dialog', { position })}</span>
        <button type="button" className="cf-dialog-close" aria-label={t('admin:common.close')} onClick={() => void close()}>{'\u2715'}</button>
      </div>
      <form className="photo-editor-body" onSubmit={submit}>
        <img className="gal-preview" src={photo.imageUrl} alt={photo.alt} width={photo.width} height={photo.height} />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="af-field">
          <span className="af-label">{t('gallery.where')}</span>
          <div className="gal-where" role="group" aria-label={t('gallery.where')}>
            {VISIBILITIES.map((to) => (
              <button key={to} type="button" className={to === photo.visibility ? 'ap-btn primary' : 'ap-btn'} aria-pressed={to === photo.visibility} disabled={busy}
                onClick={() => { if (to !== photo.visibility) onVisibility(to) }}>
                {t(`gallery.visibility.${to}`)}
              </button>
            ))}
          </div>
          {photo.cover && <span className="af-hint">{'\u2605'} {t('gallery.coverIs')}</span>}
        </div>
        <TextPair label={t('gallery.alt', { position })} value={text} gap={null} maxLength={MAX_ALT} onChange={setText} />
        <div className="af-inline">
          <button type="submit" className="ap-btn primary" disabled={busy || !edited}>{t('gallery.saveText')}</button>
          <button type="button" className="ap-btn" disabled={busy} onClick={() => onCover(!photo.cover)}>
            {t(photo.cover ? 'gallery.unmakeCover' : 'gallery.makeCover')}
          </button>
          <button type="button" className="ap-btn" disabled={busy} onClick={() => setEditing(true)}>{t('photo.title')}</button>
          <button type="button" className="ap-btn danger" disabled={busy} aria-label={t('gallery.remove', { position })} onClick={onDelete}>{t('admin:common.remove')}</button>
        </div>
      </form>
      {editing && (
        <PhotoEditor slug={slug} photo={photo} onClose={() => setEditing(false)} onSaved={() => {
          setEditing(false)
          onEdited()
        }} />
      )}
    </dialog>
  )
}

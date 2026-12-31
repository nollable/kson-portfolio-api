import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { MotorcycleImage } from '../../../api/types'

/** En bild ur loggen kan ha en text under sig. */
export type ViewerPhoto = MotorcycleImage & { caption?: string }

interface PhotoViewerProps {
  photos: ViewerPhoto[]
  /** Bilden som visas, eller null när rutan är stängd. */
  index: number | null
  onMove: (index: number) => void
  onClose: () => void
}

/** En bild i taget, stort. Piltangenterna bläddrar. Webbläsaren sköter Esc och håller fokus i rutan. */
export default function PhotoViewer({ photos, index, onMove, onClose }: PhotoViewerProps) {
  const { t } = useTranslation('mc')
  const { t: common } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const open = index !== null

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  // Efter den sista kommer den första igen.
  const move = (step: number) => {
    if (index !== null) onMove((index + step + photos.length) % photos.length)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    // Sidans egna genvägar ska inte höra tangenterna.
    e.stopPropagation()
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    move(e.key === 'ArrowLeft' ? -1 : 1)
  }

  const photo = index === null ? undefined : photos[index]
  return (
    <dialog
      ref={ref}
      className="cf-dialog bike-viewer"
      aria-label={t('bike.gallery.viewer')}
      onClose={onClose}
      onClick={(e) => {
        // Klick på bakgrunden (utanför rutan) stänger.
        if (e.target === e.currentTarget) ref.current?.close()
      }}
      onKeyDown={onKeyDown}
    >
      <div className="cf-dialog-bar">
        <span aria-live="polite">
          {index !== null && t('bike.gallery.position', { number: index + 1, total: photos.length })}
        </span>
        <button type="button" className="cf-dialog-close" aria-label={common('common.close')} onClick={() => ref.current?.close()}>
          {'\u2715'}
        </button>
      </div>
      {photo && <img key={photo.id} src={photo.imageUrl} alt={photo.alt} width={photo.width} height={photo.height} />}
      {photo?.caption && <p className="bike-viewer-caption">{photo.caption}</p>}
      {photos.length > 1 && (
        <div className="bike-viewer-steps">
          <button type="button" className="px-btn" onClick={() => move(-1)}>{'\u2190'} {t('bike.gallery.previous')}</button>
          <button type="button" className="px-btn" onClick={() => move(1)}>{t('bike.gallery.next')} {'\u2192'}</button>
        </div>
      )}
    </dialog>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { LogCategory, MotorcycleDetail, MotorcycleImage } from '../../../api/types'
import { photoCategories } from './bikeText'

interface AllPhotosProps {
  bike: MotorcycleDetail
  photos: MotorcycleImage[]
  open: boolean
  /** Bilderna som visas just nu följer med, så att man bläddrar bland dem. */
  onOpen: (photos: MotorcycleImage[], index: number, button: HTMLButtonElement) => void
  onClose: () => void
}

/** Delarna i samma ordning som i admin. */
const ORDER = ['ENGINE', 'ELECTRICAL', 'CHASSIS', 'PAINT', 'OTHER'] as const satisfies LogCategory[]

/** Alla bilder i en ruta. Filtren kommer från byggloggen: en bild hör till delen som inlägget handlar om. */
export default function AllPhotos({ bike, photos, open, onOpen, onClose }: AllPhotosProps) {
  const { t } = useTranslation('mc')
  const { t: common } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const [wanted, setWanted] = useState<LogCategory | null>(null)
  const categories = useMemo(() => photoCategories(bike), [bike])
  const within = (category: LogCategory) => photos.filter(({ id }) => categories.get(id)?.has(category))
  const filters = ORDER.map((category) => ({ category, count: within(category).length })).filter(({ count }) => count > 0)
  const shown = wanted ? within(wanted) : photos

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="cf-dialog bike-all"
      aria-label={t('bike.gallery.viewer')}
      onClose={onClose}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close()
      }}
    >
      <div className="cf-dialog-bar">
        <span>{t('bike.gallery.count', { count: photos.length })}</span>
        <button type="button" className="cf-dialog-close" aria-label={common('common.close')} onClick={() => ref.current?.close()}>{'\u2715'}</button>
      </div>
      {open && (
        <div className="bike-all-body">
          {filters.length > 0 && (
            <div className="bike-all-filters" role="group" aria-label={t('bike.gallery.filter')}>
              {[{ category: null, count: photos.length }, ...filters].map(({ category, count }) => (
                <button key={category ?? 'all'} type="button" aria-pressed={category === wanted} onClick={() => setWanted(category)}>
                  {category ? t(`bike.category.${category}`) : t('bike.gallery.everything')} <span>{count}</span>
                </button>
              ))}
            </div>
          )}
          <ul className="bike-photos">
            {shown.map((photo, i) => (
              <li key={photo.id}>
                <button type="button" aria-haspopup="dialog" onClick={(e) => onOpen(shown, i, e.currentTarget)}>
                  <img src={photo.imageUrl} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </dialog>
  )
}

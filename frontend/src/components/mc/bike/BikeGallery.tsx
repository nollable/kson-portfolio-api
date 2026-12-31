import { useTranslation } from 'react-i18next'
import type { MotorcycleImage } from '../../../api/types'

interface BikeGalleryProps {
  /** Bilderna utom visningsbilden, som redan syns överst. */
  photos: MotorcycleImage[]
  onOpen: (index: number, button: HTMLButtonElement) => void
}

export default function BikeGallery({ photos, onOpen }: BikeGalleryProps) {
  const { t } = useTranslation('mc')
  if (photos.length === 0) return null

  return (
    <section className="bike-section">
      <div>
        <p className="eyebrow">{t('bike.gallery.eyebrow')}</p>
        <h2>{t('bike.gallery.title')}</h2>
      </div>
      <ul className="bike-photos">
        {photos.map((photo, i) => (
          <li key={photo.id}>
            <button type="button" aria-haspopup="dialog" onClick={(e) => onOpen(i, e.currentTarget)}>
              <img src={photo.imageUrl} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

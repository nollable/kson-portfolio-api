import { useTranslation } from 'react-i18next'
import type { MotorcycleImage } from '../../../api/types'
import { tilePhotos } from './bikeText'

interface BikeGalleryProps {
  /** Alla bilder, med visningsbilden först. */
  photos: MotorcycleImage[]
  onOpen: (photo: MotorcycleImage, button: HTMLButtonElement) => void
  onShowAll: (button: HTMLButtonElement) => void
}

/** Några bilder på hojen. Finns det fler visar den sista rutan hur många, och öppnar alla. */
export default function BikeGallery({ photos, onOpen, onShowAll }: BikeGalleryProps) {
  const { t } = useTranslation('mc')
  const tiles = tilePhotos(photos)
  if (tiles.length === 0) return null
  // Visningsbilden räknas inte, den syns redan.
  const more = photos.length - 1 - tiles.length

  return (
    <section className="bike-section">
      <div>
        <p className="eyebrow">{t('bike.gallery.eyebrow')}</p>
        <h2>{t('bike.gallery.title')}</h2>
      </div>
      <ul className="bike-photos">
        {tiles.map((photo, i) => {
          const isLast = more > 0 && i === tiles.length - 1
          return (
            <li key={photo.id}>
              <button
                type="button"
                className={isLast ? 'bike-photos-more' : undefined}
                aria-haspopup="dialog"
                aria-label={isLast ? t('bike.gallery.all', { count: photos.length }) : undefined}
                onClick={(e) => (isLast ? onShowAll(e.currentTarget) : onOpen(photo, e.currentTarget))}
              >
                <img src={photo.imageUrl} alt={isLast ? '' : photo.alt} width={photo.width} height={photo.height} loading="lazy" />
                {isLast && <span aria-hidden="true"><strong>+{more}</strong>{t('bike.gallery.showAll')}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

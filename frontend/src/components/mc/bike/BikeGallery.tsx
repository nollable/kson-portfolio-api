import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MotorcycleDetail } from '../../../api/types'
import { coverImage, photoAlt } from './bikeText'
import PhotoViewer from './PhotoViewer'

interface BikeGalleryProps {
  bike: MotorcycleDetail
}

/** Bilderna utom visningsbilden, som redan syns överst. */
export default function BikeGallery({ bike }: BikeGalleryProps) {
  const { t } = useTranslation('mc')
  const [open, setOpen] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const cover = coverImage(bike)
  const photos = bike.images.filter((image) => image !== cover)
    .map((image) => ({ ...image, alt: photoAlt(image, bike) }))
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
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={(e) => {
                opener.current = e.currentTarget
                setOpen(i)
              }}
            >
              <img src={photo.imageUrl} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
            </button>
          </li>
        ))}
      </ul>
      <PhotoViewer
        photos={photos}
        index={open}
        onMove={setOpen}
        onClose={() => {
          setOpen(null)
          // Safari ger inte knappar fokus vid klick, så webbläsaren vet inte alltid själv var man var.
          opener.current?.focus()
        }}
      />
    </section>
  )
}

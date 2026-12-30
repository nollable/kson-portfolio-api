import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MotorcycleDetail } from '../../../api/types'
import './bike.css'
import BikeGallery from './BikeGallery'
import BikeIntro from './BikeIntro'
import BikeLog from './BikeLog'
import { bikePhotos } from './bikeText'
import FuseBox from './FuseBox'
import PhotoViewer from './PhotoViewer'

interface BikeDetailProps {
  bike: MotorcycleDetail
}

export default function BikeDetail({ bike }: BikeDetailProps) {
  const { t } = useTranslation('mc')
  const [open, setOpen] = useState<number | null>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const photos = bikePhotos(bike)
  const openPhoto = (index: number, button: HTMLButtonElement) => {
    opener.current = button
    setOpen(index)
  }

  return (
    <article className="bike-page">
      <Link viewTransition to="/mc" className="px-btn back-link">{'\u2190'} {t('bike.back')}</Link>
      <BikeIntro bike={bike} cover={photos[0]} onOpen={(button) => openPhoto(0, button)} />
      {bike.fuseBox && <FuseBox bike={bike} />}
      <BikeGallery photos={photos.slice(1)} onOpen={(i, button) => openPhoto(i + 1, button)} />
      <BikeLog bike={bike} />
      {photos.length > 0 && (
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
      )}
    </article>
  )
}

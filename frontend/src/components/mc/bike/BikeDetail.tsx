import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { trackClick } from '../../../api/stats'
import type { MotorcycleDetail } from '../../../api/types'
import AllPhotos from './AllPhotos'
import './bike.css'
import BikeGallery from './BikeGallery'
import BikeIntro from './BikeIntro'
import BikeLog from './BikeLog'
import { bikePhotos } from './bikeText'
import FuseBox from './FuseBox'
import PhotoViewer, { type ViewerPhoto } from './PhotoViewer'

interface BikeDetailProps {
  bike: MotorcycleDetail
}

export default function BikeDetail({ bike }: BikeDetailProps) {
  const { t } = useTranslation('mc')
  const { hash } = useLocation()
  // Rutan bläddrar bland bilderna där man klickade: hela galleriet eller ett inlägg i loggen.
  const [open, setOpen] = useState<{ photos: ViewerPhoto[]; index: number } | null>(null)
  const [all, setAll] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const allOpener = useRef<HTMLButtonElement>(null)
  const photos = bikePhotos(bike)
  const openPhoto = (from: ViewerPhoto[], index: number, button: HTMLButtonElement) => {
    trackClick(`fun:bike-photo:${bike.slug}`)
    opener.current = button
    setOpen({ photos: from, index })
  }

  return (
    <article className="bike-page">
      <Link viewTransition to="/mc" className="px-btn back-link">{'\u2190'} {t('bike.back')}</Link>
      <BikeIntro bike={bike} cover={photos[0]} onOpen={(button) => openPhoto(photos, 0, button)} />
      {bike.fuseBox && <FuseBox bike={bike} />}
      <BikeGallery
        photos={photos}
        onOpen={(photo, button) => openPhoto(photos, photos.indexOf(photo), button)}
        onShowAll={(button) => {
          trackClick(`fun:bike-all:${bike.slug}`)
          allOpener.current = button
          setAll(true)
        }}
      />
      {/* Ny adress till ett inlägg fäller ut det. */}
      <BikeLog key={hash} bike={bike} linked={hash.slice(1)} onOpen={openPhoto} />
      <AllPhotos bike={bike} photos={photos} open={all} onOpen={openPhoto} onClose={() => {
        setAll(false)
        allOpener.current?.focus()
      }} />
      {/* Efter alla bilder, för den öppnas ovanpå dem. */}
      <PhotoViewer
        photos={open?.photos ?? []}
        index={open?.index ?? null}
        onMove={(index) => setOpen((now) => now && { ...now, index })}
        onClose={() => {
          setOpen(null)
          // Safari ger inte knappar fokus vid klick, så webbläsaren vet inte alltid själv var man var.
          opener.current?.focus()
        }}
      />
    </article>
  )
}

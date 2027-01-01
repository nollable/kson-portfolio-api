import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../../api/stats'
import type { LogEntry, LogImage, MotorcycleDetail } from '../../../api/types'
import Reveal from '../../Reveal'
import { paragraphs } from '../../projects/projectText'
import { local, logAnchor, logDate, logPictures, photoAlt } from './bikeText'
import type { ViewerPhoto } from './PhotoViewer'

type OnOpen = (photos: ViewerPhoto[], index: number, button: HTMLButtonElement) => void

interface BikeLogProps {
  bike: MotorcycleDetail
  /** Ankaret i adressen. Pekar det på ett inlägg är det utfällt från början. */
  linked: string
  onOpen: OnOpen
}

/** Byggloggen som en tidslinje. Inläggen kommer nyast först från API:t. */
export default function BikeLog({ bike, linked, onOpen }: BikeLogProps) {
  const { t } = useTranslation('mc')
  if (bike.log.length === 0) return null

  return (
    <section className="bike-section">
      <div>
        <p className="eyebrow">{t('bike.log.eyebrow')}</p>
        <h2>{t('bike.log.title')}</h2>
      </div>
      <ol className="bike-log">
        {bike.log.map((entry) => (
          <LogItem key={entry.id} entry={entry} bike={bike} linked={linked === logAnchor(entry.id)} onOpen={onOpen} />
        ))}
      </ol>
    </section>
  )
}

interface LogItemProps {
  entry: LogEntry
  bike: MotorcycleDetail
  linked: boolean
  onOpen: OnOpen
}

/** Ihopfällt: datum, rubrik och miniatyrerna. Utfällt: texten och alla bilder med sina texter. */
function LogItem({ entry, bike, linked, onOpen }: LogItemProps) {
  const { t } = useTranslation('mc')
  const [open, setOpen] = useState(linked)
  const item = useRef<HTMLLIElement>(null)
  const title = local(entry.title, entry.titleEn)
  const body = paragraphs(local(entry.body, entry.bodyEn))
  const count = entry.images.length
  const toggle = () => {
    if (!open) trackClick(`fun:bike-log:${bike.slug}`)
    setOpen(!open)
  }
  const thumbnails = entry.images.filter((used) => used.thumbnail)

  // Hojen hämtas efter sidbytet, så webbläsaren hittar inte ankaret själv.
  useEffect(() => {
    if (linked) item.current?.scrollIntoView?.({ block: 'start' })
  }, [linked])

  return (
    <li ref={item} id={logAnchor(entry.id)} className={open ? 'is-open' : undefined}>
      <div className="bike-log-head">
        <div className="bike-log-text">
          <p className="bike-log-when">
            <time dateTime={entry.date}>{logDate(entry.date)}</time> · {t(`bike.category.${entry.category}`)}
          </p>
          <h3>
            {/* Hela rutan är klickbar, se .bike-log-toggle::after. */}
            {body.length > 0 || count > 0
              ? <button type="button" className="bike-log-toggle" aria-expanded={open} onClick={toggle}>{title}</button>
              : title}
          </h3>
          {!open && count > 0 && <p className="bike-log-count">{t('bike.log.images', { count })}</p>}
        </div>
        {!open && thumbnails.length > 0 && (
          // Samma bilder har sin beskrivning när inlägget är utfällt.
          <div className="bike-log-thumbs" aria-hidden="true">
            {thumbnails.map(({ image }) => (
              <img key={image.id} src={image.imageUrl} alt={photoAlt(image, bike)} width={image.width} height={image.height} loading="lazy" />
            ))}
          </div>
        )}
      </div>
      <Reveal open={open}>
        <div className="bike-log-body">
          {body.length > 0 && <div className="bike-log-text">{body.map((p, i) => <p key={i}>{p}</p>)}</div>}
          <LogPhotos entry={entry} bike={bike} onOpen={onOpen} />
        </div>
      </Reveal>
    </li>
  )
}

/** Inläggets bilder som knappar under texten. Rutan bläddrar bara bland dem. */
function LogPhotos({ entry, bike, onOpen }: Omit<LogItemProps, 'linked'>) {
  const { t } = useTranslation('mc')
  if (entry.images.length === 0) return null
  const { normal, pairs } = logPictures(entry)
  // Samma ordning i rutan som på sidan.
  const shown = [...normal, ...pairs.flatMap(({ before, after }) => [before, after])].filter((used) => used !== undefined)
  const photos = shown.map((used) => ({
    ...used.image, alt: photoAlt(used.image, bike), caption: local(used.caption, used.captionEn),
  }))
  const photo = (used: LogImage, label?: string) => {
    const index = shown.indexOf(used)
    const { id, imageUrl, alt, width, height, caption } = photos[index]
    return (
      <figure key={id}>
        <button type="button" aria-haspopup="dialog" onClick={(e) => onOpen(photos, index, e.currentTarget)}>
          <img src={imageUrl} alt={alt} width={width} height={height} loading="lazy" />
        </button>
        {(label || caption) && (
          <figcaption>
            {label && <strong>{label}</strong>}
            {caption && <span>{caption}</span>}
          </figcaption>
        )}
      </figure>
    )
  }

  return (
    <div className="bike-log-photos">
      {normal.map((used) => photo(used))}
      {pairs.map(({ before, after }, i) => (
        <div key={i} className="bike-log-pair">
          {before && photo(before, t('bike.log.before'))}
          {after && photo(after, t('bike.log.after'))}
        </div>
      ))}
    </div>
  )
}

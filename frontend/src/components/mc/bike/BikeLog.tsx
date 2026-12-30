import { useTranslation } from 'react-i18next'
import type { LogEntry, MotorcycleDetail, MotorcycleImage } from '../../../api/types'
import { paragraphs } from '../../projects/projectText'
import { local, logDate, logPictures, photoAlt } from './bikeText'

interface BikeLogProps {
  bike: MotorcycleDetail
  onOpen: (photos: MotorcycleImage[], index: number, button: HTMLButtonElement) => void
}

/** Byggloggen som en tidslinje. Inläggen kommer nyast först från API:t. */
export default function BikeLog({ bike, onOpen }: BikeLogProps) {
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
          <li key={entry.id}>
            <div className="bike-log-text">
              <p className="bike-log-when">
                <time dateTime={entry.date}>{logDate(entry.date)}</time> · {t(`bike.category.${entry.category}`)}
              </p>
              <h3>{local(entry.title, entry.titleEn)}</h3>
              {paragraphs(local(entry.body, entry.bodyEn)).map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <LogPhotos entry={entry} bike={bike} onOpen={onOpen} />
          </li>
        ))}
      </ol>
    </section>
  )
}

interface LogPhotosProps extends BikeLogProps {
  entry: LogEntry
}

/** Inläggets bilder som små knappar under texten. Rutan bläddrar bara bland dem. */
function LogPhotos({ entry, bike, onOpen }: LogPhotosProps) {
  const { t } = useTranslation('mc')
  if (entry.images.length === 0) return null
  const { normal, pairs } = logPictures(entry)
  // Samma ordning i rutan som på sidan.
  const shown = [...normal, ...pairs.flatMap(({ before, after }) => [before, after])]
    .filter((image) => image !== undefined)
  const photos = shown.map((image) => ({ ...image, alt: photoAlt(image, bike) }))
  const photo = (image: MotorcycleImage, label?: string) => {
    const index = shown.indexOf(image)
    return (
      <figure key={image.id}>
        <button type="button" aria-haspopup="dialog" onClick={(e) => onOpen(photos, index, e.currentTarget)}>
          <img src={image.imageUrl} alt={photos[index].alt} width={image.width} height={image.height} loading="lazy" />
        </button>
        {label && <figcaption>{label}</figcaption>}
      </figure>
    )
  }

  return (
    <div className="bike-log-photos">
      {normal.map((image) => photo(image))}
      {pairs.map(({ before, after }, i) => (
        <div key={i} className="bike-log-pair">
          {before && photo(before, t('bike.log.before'))}
          {after && photo(after, t('bike.log.after'))}
        </div>
      ))}
    </div>
  )
}

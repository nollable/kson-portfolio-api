import { useTranslation } from 'react-i18next'
import type { LogEntry, MotorcycleDetail, MotorcycleImage } from '../../../api/types'
import { paragraphs } from '../../projects/projectText'
import { local, logDate, logPictures, photoAlt } from './bikeText'

interface BikeLogProps {
  bike: MotorcycleDetail
}

/** Byggloggen som en tidslinje. Inläggen kommer nyast först från API:t. */
export default function BikeLog({ bike }: BikeLogProps) {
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
            <LogPhotos entry={entry} bike={bike} />
          </li>
        ))}
      </ol>
    </section>
  )
}

interface LogPhotosProps {
  entry: LogEntry
  bike: MotorcycleDetail
}

function LogPhotos({ entry, bike }: LogPhotosProps) {
  const { t } = useTranslation('mc')
  if (entry.images.length === 0) return null
  const { normal, pairs } = logPictures(entry)
  const photo = (image: MotorcycleImage) => (
    <img src={image.imageUrl} alt={photoAlt(image, bike)} width={image.width} height={image.height} loading="lazy" />
  )

  return (
    <div className="bike-log-photos">
      {normal.map((image) => <div key={image.id}>{photo(image)}</div>)}
      {pairs.map(({ before, after }, i) => (
        <div key={i} className="bike-log-pair">
          {before && <figure>{photo(before)}<figcaption>{t('bike.log.before')}</figcaption></figure>}
          {after && <figure>{photo(after)}<figcaption>{t('bike.log.after')}</figcaption></figure>}
        </div>
      ))}
    </div>
  )
}

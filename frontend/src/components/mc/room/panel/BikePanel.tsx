import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MotorcycleCard, MotorcycleStatus } from '../../../../api/types'
import { bikePhotos, local } from '../../bike/bikeText'
import { nameWithYear, soldText } from '../../garage/garageText'
import type { Sound } from '../sound/useSound'
import { bikeQuery } from './bikeQuery'

interface BikePanelProps {
  /** Hojen från garaget. Specarna och bilderna hämtas redan medan hojen rullar ut. */
  bike: MotorcycleCard
  engine: Sound
}

const PHOTOS = 3

const STATUS_CLASS = {
  RIDING: 'ok',
  DONE: 'ok',
  IN_PROGRESS: 'warn',
  RENOVATING: 'warn',
  PLANNED: 'warn',
  SOLD: 'muted',
} as const satisfies Record<MotorcycleStatus, string>

/** Det viktigaste om hojen. Resten står på hojens egen sida. */
export default function BikePanel({ bike, engine }: BikePanelProps) {
  const { t } = useTranslation('mc')
  const { data, error } = useQuery(bikeQuery(bike.slug))
  const photos = data ? bikePhotos(data).slice(0, PHOTOS) : []
  return (
    <>
      <p className={`panel-status ${STATUS_CLASS[bike.status]}`}>
        {bike.status === 'SOLD' ? soldText(bike) : t(`status.${bike.status}`)}
      </p>
      <h2>{nameWithYear(bike)}</h2>
      <p>{local(bike.summary, bike.summaryEn)}</p>
      {error && <p className="error">{t('bike.error', { message: error.message })}</p>}
      {data && data.specs.length > 0 && (
        <dl>
          {data.specs.map((row, i) => (
            <div key={i}>
              <dt>{local(row.label, row.labelEn)}</dt>
              <dd>{local(row.value, row.valueEn)}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="panel-actions">
        {bike.engineSound !== 'NONE' && (
          <button type="button" onClick={engine.toggle}>{t(engine.playing ? 'panel.engineOff' : 'panel.engineOn')}</button>
        )}
        <Link viewTransition to={`/mc/${bike.slug}`} className="panel-more">
          {t('panel.more')} <span aria-hidden="true">{'\u2192'}</span>
        </Link>
      </div>
      {photos.length > 0 && (
        <ul className="panel-photos">
          {photos.map((photo) => (
            <li key={photo.id}><img src={photo.imageUrl} alt={photo.alt} width={photo.width} height={photo.height} /></li>
          ))}
        </ul>
      )}
    </>
  )
}

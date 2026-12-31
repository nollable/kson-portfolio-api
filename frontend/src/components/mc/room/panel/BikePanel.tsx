import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MotorcycleCard, MotorcycleStatus } from '../../../../api/types'
import { bikePhotos, local } from '../../bike/bikeText'
import { nameWithYear, soldText } from '../../garage/garageText'
import { canStart } from '../sound/startBike'
import type { Engine } from '../sound/useSound'
import { bikeQuery } from './bikeQuery'
import EngineButton from './EngineButton'

interface BikePanelProps {
  /** Hojen från garaget. Specarna och bilderna hämtas redan medan hojen rullar ut. */
  bike: MotorcycleCard
  engine: Engine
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
        {canStart(bike) && <EngineButton engine={engine} />}
        {engine.playing && bike.engineRecording?.rev && <button type="button" onClick={engine.rev}>{t('panel.rev')}</button>}
        <Link viewTransition to={`/mc/${bike.slug}`} className="panel-more">
          {t('panel.more')} <span aria-hidden="true">{'\u2192'}</span>
        </Link>
      </div>
      {bike.engineRecording?.credit && (
        <p className="panel-credit">
          {t('panel.sound')}{' '}
          {bike.engineRecording.sourceUrl
            ? <a href={bike.engineRecording.sourceUrl} target="_blank" rel="noreferrer">{bike.engineRecording.credit}</a>
            : bike.engineRecording.credit}
        </p>
      )}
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

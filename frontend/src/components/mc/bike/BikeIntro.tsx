import { useTranslation } from 'react-i18next'
import type { MotorcycleDetail, MotorcycleStatus } from '../../../api/types'
import { paragraphs } from '../../projects/projectText'
import { bikeTitle, coverImage, local, ownedYears, photoAlt } from './bikeText'
import PixelBike from './PixelBike'

const STATUS_CLASS = {
  RIDING: 'ok',
  DONE: 'ok',
  IN_PROGRESS: 'warn',
  RENOVATING: 'warn',
  SOLD: 'muted',
} as const satisfies Record<MotorcycleStatus, string>

interface BikeIntroProps {
  bike: MotorcycleDetail
}

/** Överst på hojsidan: status, namn, beskrivning, specar och visningsbilden. */
export default function BikeIntro({ bike }: BikeIntroProps) {
  const { t } = useTranslation('mc')
  const cover = coverImage(bike)
  const years = ownedYears(bike)
  // En hoj som ännu saknar beskrivning får sammanfattningen från garaget.
  const text = local(bike.description, bike.descriptionEn) || local(bike.summary, bike.summaryEn)

  return (
    <section className="bike-intro">
      <div className="bike-about">
        <p className={`bike-status ${STATUS_CLASS[bike.status]}`}>{t(`status.${bike.status}`)}</p>
        <h1>{bikeTitle(bike)}</h1>
        {years && <p className="bike-years">{years}</p>}
        <div className="bike-lead">{paragraphs(text).map((p, i) => <p key={i}>{p}</p>)}</div>
        {bike.specs.length > 0 && (
          <dl className="bike-specs">
            {bike.specs.map((row, i) => (
              <div key={i}>
                <dt>{local(row.label, row.labelEn)}</dt>
                <dd>{local(row.value, row.valueEn)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="bike-cover">
        {cover
          ? <img src={cover.imageUrl} alt={photoAlt(cover, bike)} width={cover.width} height={cover.height} />
          : <PixelBike bike={bike} alt={t('bike.pixelArt', { name: bikeTitle(bike) })} />}
      </div>
    </section>
  )
}

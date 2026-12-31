import { useTranslation } from 'react-i18next'
import type { MotorcycleDetail, MotorcycleImage, MotorcycleStatus } from '../../../api/types'
import { paragraphs } from '../../projects/projectText'
import { bikeTitle, local, ownedYears } from './bikeText'
import PixelBike from './PixelBike'

const STATUS_CLASS = {
  RIDING: 'ok',
  DONE: 'ok',
  IN_PROGRESS: 'warn',
  RENOVATING: 'warn',
  PLANNED: 'warn',
  SOLD: 'muted',
} as const satisfies Record<MotorcycleStatus, string>

/** Så högt får fotot bli, i px. Ett stående foto blir smalare i stället för att beskäras. */
const MAX_PHOTO_HEIGHT = 640

interface BikeIntroProps {
  bike: MotorcycleDetail
  /** Visningsbilden. Utan den visas pixelbilden. */
  cover: MotorcycleImage | undefined
  onOpen: (button: HTMLButtonElement) => void
}

/** Överst på hojsidan: status, namn, beskrivning, specar och visningsbilden. */
export default function BikeIntro({ bike, cover, onOpen }: BikeIntroProps) {
  const { t } = useTranslation('mc')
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
      <div className={cover ? 'bike-cover photo' : 'bike-cover'}>
        {cover
          ? (
            <button
              type="button"
              aria-haspopup="dialog"
              style={{ maxWidth: Math.round((MAX_PHOTO_HEIGHT * cover.width) / cover.height) }}
              onClick={(e) => onOpen(e.currentTarget)}
            >
              <img src={cover.imageUrl} alt={cover.alt} width={cover.width} height={cover.height} />
            </button>
          )
          : <PixelBike bike={bike} alt={t('bike.pixelArt', { name: bikeTitle(bike) })} />}
      </div>
    </section>
  )
}

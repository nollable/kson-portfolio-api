import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MotorcycleCard } from '../../../api/types'
import { nameWithYear } from '../garage/garageText'

interface BikeListProps {
  floor: MotorcycleCard[]
  sold: MotorcycleCard[]
}

/** Alla hojar som vanliga länkar: även de utan plats i rummet, och de sålda som väntar på att tavlan ska bläddra. */
export default function BikeList({ floor, sold }: BikeListProps) {
  const { t } = useTranslation('mc')
  return (
    <nav className="room-list" aria-label={t('room.list')}>
      {[{ heading: t('room.floor'), bikes: floor }, { heading: t('room.sold'), bikes: sold }]
        .filter(({ bikes }) => bikes.length > 0)
        .map(({ heading, bikes }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <ul>
              {bikes.map((bike) => (
                <li key={bike.slug}><Link viewTransition to={`/mc/${bike.slug}`}>{nameWithYear(bike)}</Link></li>
              ))}
            </ul>
          </section>
        ))}
    </nav>
  )
}

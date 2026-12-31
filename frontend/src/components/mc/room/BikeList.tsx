import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MotorcycleCard } from '../../../api/types'
import { nameWithYear } from '../garage/garageText'

interface BikeListProps {
  floor: MotorcycleCard[]
  sold: MotorcycleCard[]
  /** Ett vanligt klick väljer hojen i rummet. Länken går till hojens egen sida, för sökmotorer och nya flikar. */
  onChoose: (slug: string) => void
}

/** Alla hojar som vanliga länkar: även de utan plats i rummet, och de sålda som väntar på att tavlan ska bläddra. */
export default function BikeList({ floor, sold, onChoose }: BikeListProps) {
  const { t } = useTranslation('mc')
  const choose = (event: MouseEvent, slug: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    onChoose(slug)
  }
  return (
    <nav className="room-list" aria-label={t('room.list')}>
      {[{ heading: t('room.floor'), bikes: floor }, { heading: t('room.sold'), bikes: sold }]
        .filter(({ bikes }) => bikes.length > 0)
        .map(({ heading, bikes }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <ul>
              {bikes.map((bike) => (
                <li key={bike.slug}>
                  <Link to={`/mc/${bike.slug}`} data-target={bike.slug} onClick={(event) => choose(event, bike.slug)}>
                    {nameWithYear(bike)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </nav>
  )
}

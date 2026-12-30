import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../i18n/mc'
import { trackClick } from '../../../api/stats'
import type { MotorcycleCard } from '../../../api/types'
import FloorBike from './FloorBike'
import FreeSpot from './FreeSpot'
import './Garage.css'
import SoldWall from './SoldWall'

interface GarageProps {
  /** Hojarna som inte är sålda, i ordning. */
  floor: MotorcycleCard[]
  sold: MotorcycleCard[]
}

/** Garaget med väggen, golvet och lampan. Släcker man lampan tänds hojarnas strålkastare. */
export default function Garage({ floor, sold }: GarageProps) {
  const { t } = useTranslation('mc')
  const [lit, setLit] = useState(true)
  return (
    <section className={lit ? 'garage' : 'garage is-dark'} aria-labelledby="garage">
      <div className="garage-bar">
        <h2 id="garage">{t('garage.title')}</h2>
        <button type="button" className="garage-switch" onClick={() => { trackClick('fun:garage-lamp'); setLit(!lit) }}>
          {lit ? t('garage.lampOff') : t('garage.lampOn')}
        </button>
      </div>
      <div className="garage-room">
        <div className="garage-tube" aria-hidden="true" />
        <SoldWall bikes={sold} />
        <ul className="garage-floor">
          {floor.map((bike) => <li key={bike.slug}><FloorBike bike={bike} lightsOn={!lit} /></li>)}
          <li><FreeSpot /></li>
        </ul>
      </div>
    </section>
  )
}

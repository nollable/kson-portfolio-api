import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { trackClick } from '../../../api/stats'
import type { MotorcycleCard, MotorcycleStatus } from '../../../api/types'
import PixelImage from '../../decor/PixelImage'
import { LIFT } from './garageArt'
import { nameWithYear, spriteUrl, summaryText } from './garageText'
import { headlight, LIFT_HEIGHT, SPRITE, STAGE } from './stage'

interface FloorBikeProps {
  bike: MotorcycleCard
  /** Strålkastaren är tänd, alltså när lampan i taket är släckt. */
  lightsOn: boolean
}

const STATUS_COLORS: Record<MotorcycleStatus, string> = {
  RIDING: 'is-ok',
  DONE: 'is-ok',
  IN_PROGRESS: 'is-warn',
  RENOVATING: 'is-warn',
  PLANNED: 'is-warn',
  SOLD: 'is-muted',
}

const viewBox = `0 0 ${STAGE.width} ${STAGE.height}`

/** En hoj på golvet. Hela rutan är en länk till hojens sida. */
export default function FloorBike({ bike, lightsOn }: FloorBikeProps) {
  const { t } = useTranslation('mc')
  const onLift = bike.garageSpot === 'LIFT'
  const light = lightsOn && bike.sprite?.lamp ? headlight(bike.sprite.lamp, onLift) : null
  return (
    <Link viewTransition to={`/mc/${bike.slug}`} className="garage-spot" onClick={() => trackClick(`fun:garage-bike:${bike.slug}`)}>
      <div className="garage-ground">
        <div className="garage-stage">
          {/* Namnet står i länken, så bilden behöver ingen egen text. */}
          <img className={onLift ? 'garage-sprite on-lift' : 'garage-sprite'} src={spriteUrl(bike)} alt=""
            width={SPRITE.width} height={SPRITE.height} />
          {onLift && (
            <svg className="garage-lift" viewBox={viewBox} shapeRendering="crispEdges" aria-hidden="true">
              <PixelImage art={LIFT} x={(STAGE.width - LIFT.width) / 2} y={STAGE.height - LIFT_HEIGHT} />
              {/* Spännbandet från styret ner till skivan. */}
              <path fill="#e23a22" d="M73 12h2L68 65h-2z" />
            </svg>
          )}
          {light && (
            <svg className="garage-light" viewBox={viewBox} shapeRendering="crispEdges" aria-hidden="true">
              <path fill="#ffe9a8" opacity="0.28" d={light.beam} />
              <path fill="#fff3c4" d={light.lamp} />
            </svg>
          )}
        </div>
      </div>
      <div className="garage-info">
        <span className={`garage-status ${STATUS_COLORS[bike.status]}`}>{t(`status.${bike.status}`)}</span>
        <h3>{nameWithYear(bike)}</h3>
        <p>{summaryText(bike)}</p>
        <span className="garage-open">{t('garage.open')} <span className="arrow" aria-hidden="true">{'\u2192'}</span></span>
      </div>
    </Link>
  )
}

import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { trackClick } from '../../../api/stats'
import type { MotorcycleCard } from '../../../api/types'
import PixelImage from '../../decor/PixelImage'
import { TOOLS } from './garageArt'
import { nameWithYear, soldText, spriteUrl } from './garageText'
import { SPRITE } from './stage'

interface SoldWallProps {
  bikes: MotorcycleCard[]
}

/** Väggen: sålda hojar i ram med mässingsskylt, och verktygstavlan. På mobil sveper man i sidled. */
export default function SoldWall({ bikes }: SoldWallProps) {
  const { t } = useTranslation('mc')
  return (
    <div className="garage-wall">
      {bikes.length > 0 && (
        <ul aria-label={t('garage.wall')}>
          {bikes.map((bike) => (
            <li key={bike.slug}>
              <Link viewTransition to={`/mc/${bike.slug}`} className="garage-picture" onClick={() => trackClick(`fun:garage-bike:${bike.slug}`)}>
                <span className="garage-frame">
                  <img className="garage-sprite" src={spriteUrl(bike)} alt="" width={SPRITE.width} height={SPRITE.height} />
                </span>
                <span className="garage-plate">
                  <strong>{nameWithYear(bike)}</strong>
                  <span>{soldText(bike)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <svg className="garage-tools" viewBox="0 0 80 44" shapeRendering="crispEdges" aria-hidden="true">
        <rect width="80" height="44" fill="#6b4226" />
        <rect x="1" y="1" width="78" height="42" fill="#39322c" />
        {TOOLS.map(({ art, x, y }) => <PixelImage key={x} art={art} x={x} y={y} />)}
      </svg>
    </div>
  )
}

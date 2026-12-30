import { useTranslation } from 'react-i18next'
import PixelImage from '../../decor/PixelImage'
import { CONE, FLOOR_MARKS } from './garageArt'
import { STAGE } from './stage'

/** Den lediga platsen, alltid sist på golvet. */
export default function FreeSpot() {
  const { t } = useTranslation('mc')
  return (
    <div className="garage-spot">
      <div className="garage-ground">
        <div className="garage-stage">
          <svg viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} shapeRendering="crispEdges" aria-hidden="true">
            <PixelImage art={FLOOR_MARKS} x={10} y={72} />
            <PixelImage art={CONE} x={52} y={48} />
          </svg>
        </div>
      </div>
      <div className="garage-info">
        <span className="garage-status is-muted">{t('garage.free.status')}</span>
        <h3>{t('garage.free.name')}</h3>
        <p>{t('garage.free.text')}</p>
      </div>
    </div>
  )
}

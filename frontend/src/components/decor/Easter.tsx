import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useInView } from '../../hooks/useInView'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { EASTER_GRASS, EGG_BOTTOM, EGG_TOP, HARE_LONG, HARE_SHORT, NEST } from './easterArt'
import HidingPlace from './HidingPlace'
import Lane from './Lane'
import PixelImage from './PixelImage'
import Tile from './Tile'
import { useMiniCv } from './useMiniCv'
import { useRides } from './useRides'

/** Påsken: ägg i gräset, en hare som skuttar förbi ibland, och ett stort ägg med ett litet CV i. */
export default function Easter() {
  const { t } = useTranslation()
  const lane = useRef<HTMLDivElement>(null)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const inView = useInView(lane)
  const { ride, riding, done } = useRides(inView && !still)
  const cv = useMiniCv()
  return (
    <>
      <Lane className="is-easter" ref={lane}>
        <div aria-hidden="true"><Tile tile={EASTER_GRASS} /></div>
        {(riding || still) && (
          <div key={ride} className={still ? 'hare is-parked' : 'hare'} aria-hidden="true" onAnimationEnd={done}>
            <svg viewBox="0 0 22 16" shapeRendering="crispEdges">
              <PixelImage art={HARE_SHORT} className="frame-a" />
              <PixelImage art={HARE_LONG} className="frame-b" />
            </svg>
          </div>
        )}
        <HidingPlace label={t('decor.egg')} event="fun:egg" isOpen={cv.isOpen} onOpen={cv.show}>
          <PixelImage art={EGG_BOTTOM} x={5} y={8} />
          <PixelImage art={EGG_TOP} x={5} y={2} className="gift-lid" />
          <PixelImage art={NEST} y={13} />
        </HidingPlace>
      </Lane>
      {cv.dialog}
    </>
  )
}

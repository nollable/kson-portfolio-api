import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { BAT_DOWN, BAT_UP, BATS, GRAVEYARD, PUMPKIN, PUMPKIN_FACE, PUMPKIN_LID } from './halloweenArt'
import HidingPlace from './HidingPlace'
import Lane from './Lane'
import PixelImage from './PixelImage'
import Tile from './Tile'
import { useMiniCv } from './useMiniCv'

/** Halloween: fladdermöss under menyn, och en pumpa med ett litet CV i. */
export default function Halloween() {
  const { t } = useTranslation()
  const cv = useMiniCv()
  return (
    <>
      <Lane className="is-halloween">
        <div aria-hidden="true">
          <Tile tile={GRAVEYARD} />
          {BATS.map(({ rest, up, seconds, start }) => (
            <div
              key={rest}
              className="bat"
              style={{ '--rest': rest, '--up': up, '--fly': `${seconds}s`, '--start': `${start}s` } as CSSProperties}
            >
              <svg viewBox="0 0 15 8" shapeRendering="crispEdges">
                <PixelImage art={BAT_UP} className="frame-a" />
                <PixelImage art={BAT_DOWN} className="frame-b" />
              </svg>
            </div>
          ))}
        </div>
        <HidingPlace label={t('decor.pumpkin')} event="fun:pumpkin" isOpen={cv.isOpen} onOpen={cv.show}>
          <PixelImage art={PUMPKIN} x={2} y={6} />
          <PixelImage art={PUMPKIN_FACE} x={2} y={6} className="pumpkin-face" />
          <PixelImage art={PUMPKIN_LID} x={2} y={2} className="gift-lid" />
        </HidingPlace>
      </Lane>
      {cv.dialog}
    </>
  )
}

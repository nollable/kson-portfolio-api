import type { CSSProperties } from 'react'
import Lane from './Lane'
import PixelImage from './PixelImage'
import { BUTTERFLIES, butterfly, SUMMER_GRASS } from './summerArt'
import Tile from './Tile'

/** Sommaren: fjärilar som fladdrar över blommorna under menyn. */
export default function Summer() {
  return (
    <Lane className="is-summer">
      <div aria-hidden="true">
        <Tile tile={SUMMER_GRASS} />
        {BUTTERFLIES.map(({ at, up, wing, edge, start }) => {
          const { open, folded } = butterfly(wing, edge)
          return (
            <div key={at} className="butterfly" style={{ left: at, '--up': up, '--start': `${start}s` } as CSSProperties}>
              <svg viewBox="0 0 9 7" shapeRendering="crispEdges">
                <PixelImage art={open} className="frame-a" />
                <PixelImage art={folded} className="frame-b" />
              </svg>
            </div>
          )
        })}
      </div>
    </Lane>
  )
}

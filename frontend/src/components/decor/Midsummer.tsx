import Lane from './Lane'
import { MAYPOLE, MEADOW, RIBBONS_LEFT, RIBBONS_RIGHT } from './midsummerArt'
import Pixels from './Pixels'
import Tile from './Tile'

/** Midsommar: en blommande äng under menyn, med en midsommarstång där banden vajar. */
export default function Midsummer() {
  return (
    <Lane className="is-midsummer">
      <div aria-hidden="true">
        <svg className="maypole" viewBox="0 0 23 28" shapeRendering="crispEdges">
          <Pixels art={MAYPOLE} />
          <Pixels art={RIBBONS_LEFT} y={5} className="frame-a" />
          <Pixels art={RIBBONS_RIGHT} y={5} className="frame-b" />
        </svg>
        <Tile tile={MEADOW} />
      </div>
    </Lane>
  )
}

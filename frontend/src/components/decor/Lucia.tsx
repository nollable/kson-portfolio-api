import Lane from './Lane'
import { CANDLES, FLAMES_LEFT, FLAMES_RIGHT, GLOW } from './luciaArt'
import Tile from './Tile'

/** Lucia: en rad levande ljus under menyn. Lågorna fladdrar, men slocknar aldrig. */
export default function Lucia() {
  return (
    <Lane className="is-lucia">
      <div aria-hidden="true">
        <Tile tile={GLOW} className="candle-glow" />
        <Tile tile={CANDLES} />
        <Tile tile={FLAMES_LEFT} className="frame-a" />
        <Tile tile={FLAMES_RIGHT} className="frame-b" />
      </div>
    </Lane>
  )
}

import Lane from './Lane'
import Snow from './Snow'
import Tile from './Tile'
import { SNOWY_GROUND } from './winterArt'

/** Vintern: lättare snö än i jul, och snö på marken under menyn. */
export default function Winter() {
  return (
    <>
      <Snow light />
      <Lane className="is-winter">
        <div className="decor-snow" aria-hidden="true"><i className="snow-near" /></div>
        <div aria-hidden="true"><Tile tile={SNOWY_GROUND} /></div>
      </Lane>
    </>
  )
}

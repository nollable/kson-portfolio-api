import { FALLEN_LEAVES } from './autumnArt'
import { LEAVES_FAR, LEAVES_NEAR } from './fallingArt'
import Lane from './Lane'
import Snow from './Snow'
import Tile from './Tile'

/** Hösten: löv som faller och lägger sig på marken under menyn. */
export default function Autumn() {
  return (
    <>
      <Snow far={LEAVES_FAR} near={LEAVES_NEAR} />
      <Lane className="is-autumn">
        <div className="decor-snow" aria-hidden="true">
          <i className="snow-near" style={{ backgroundImage: LEAVES_NEAR.image }} />
        </div>
        <div aria-hidden="true"><Tile tile={FALLEN_LEAVES} /></div>
      </Lane>
    </>
  )
}

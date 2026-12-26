import { PETALS_FAR, PETALS_NEAR } from './fallingArt'
import Lane from './Lane'
import { BRANCH } from './springArt'
import Snow from './Snow'
import Tile from './Tile'

/** Våren: en blommande gren under menyn, och kronblad som faller. */
export default function Spring() {
  return (
    <>
      <Snow far={PETALS_FAR} near={PETALS_NEAR} />
      <Lane className="is-spring">
        <div className="decor-snow" aria-hidden="true">
          <i className="snow-near" style={{ backgroundImage: PETALS_NEAR.image }} />
        </div>
        <div aria-hidden="true"><Tile tile={BRANCH} className="is-hanging" /></div>
      </Lane>
    </>
  )
}

import type { AdminMotorcycle } from '../../../api/types'
import GalleryEditor from './gallery/GalleryEditor'
import LogEditor from './log/LogEditor'
import SpriteEditor from './sprite/SpriteEditor'

interface MotorcycleMediaProps {
  bike: AdminMotorcycle
}

/**
 * Galleriet, pixelbilden och loggen. De ligger utanför formuläret, eftersom de sparas för sig
 * och loggen har ett eget formulär.
 */
export default function MotorcycleMedia({ bike }: MotorcycleMediaProps) {
  return (
    <>
      <GalleryEditor bike={bike} />
      <SpriteEditor bike={bike} />
      <LogEditor bike={bike} />
    </>
  )
}

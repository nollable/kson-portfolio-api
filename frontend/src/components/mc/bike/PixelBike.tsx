import type { ReactNode } from 'react'
import type { MotorcycleCard } from '../../../api/types'

const FALLBACK = {
  CHOPPER: '/sprites/mc/reserv-chopper.png',
  NAKED: '/sprites/mc/reserv-naked.png',
  SPORT: '/sprites/mc/reserv-sport.png',
} as const satisfies Record<MotorcycleCard['fallbackShape'], string>

interface PixelBikeProps {
  bike: Pick<MotorcycleCard, 'sprite' | 'fallbackShape'>
  alt: string
  /** Ritas ovanpå, i pixelbildens egna 120x64 pixlar. */
  children?: ReactNode
}

/** Pixelbilden av hojen, eller reservhojen när den saknas. */
export default function PixelBike({ bike, alt, children }: PixelBikeProps) {
  return (
    <div className="bike-pixels">
      <img src={bike.sprite?.imageUrl ?? FALLBACK[bike.fallbackShape]} alt={alt} width={120} height={64} />
      {children && <svg aria-hidden="true" viewBox="0 0 120 64" shapeRendering="crispEdges">{children}</svg>}
    </div>
  )
}

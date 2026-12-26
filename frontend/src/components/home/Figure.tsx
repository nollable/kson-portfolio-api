import type { Ref } from 'react'
import arms from '../../assets/me-arms.png'
import armsBlink from '../../assets/me-arms-blink.png'
import thumbs from '../../assets/me-thumbs.png'
import thumbsBlink from '../../assets/me-thumbs-blink.png'
import { type Outfit, SLOTS } from '../../site/clothes'
import { clothesImage, type Pose } from '../../site/clothesImages'
import type { IdleMove } from '../../site/moves'
import './Figure.css'

const POSES: Record<Pose, { open: string; blink: string }> = {
  arms: { open: arms, blink: armsBlink },
  thumbs: { open: thumbs, blink: thumbsBlink },
}

interface FigureProps {
  pose: Pose
  blink?: boolean
  outfit: Outfit
  /** Hur figuren rör sig när inget händer. Utan den står den still. */
  idle?: IdleMove
  /** Elementet som playMove rör. */
  ref?: Ref<HTMLSpanElement>
  size: number
  alt: string
}

/**
 * Pixel-Andreas med kläder. Allt ligger i ett element, så att en rörelse på det tar med sig alla plagg.
 * Kläderna till båda poserna laddas direkt, så att de inte saknas en stund när posen byts.
 */
export default function Figure({ pose, blink = false, outfit, idle = 'still', ref, size, alt }: FigureProps) {
  return (
    <span ref={ref} className={`figure idle-${idle}`} style={{ width: size, height: size }}>
      <img src={POSES[pose][blink ? 'blink' : 'open']} alt={alt} width={size} height={size} />
      {(Object.keys(POSES) as Pose[]).map((name) => (
        <span key={name} className="figure-clothes" hidden={name !== pose}>
          {SLOTS.map((slot) => {
            const garment = outfit[slot]
            return garment && <img key={slot} src={clothesImage(slot, garment, name)} alt="" width={size} height={size} />
          })}
        </span>
      ))}
    </span>
  )
}

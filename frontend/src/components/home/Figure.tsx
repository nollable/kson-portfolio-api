import type { Ref } from 'react'
import arms from '../../assets/me-arms.png'
import armsBlink from '../../assets/me-arms-blink.png'
import armsBrow from '../../assets/me-arms-brow.png'
import armsSmile from '../../assets/me-arms-smile.png'
import armsWink from '../../assets/me-arms-wink.png'
import thumbs from '../../assets/me-thumbs.png'
import thumbsBlink from '../../assets/me-thumbs-blink.png'
import thumbsBrow from '../../assets/me-thumbs-brow.png'
import thumbsSmile from '../../assets/me-thumbs-smile.png'
import thumbsWink from '../../assets/me-thumbs-wink.png'
import flapArms from '../../assets/parrot/flap-arms.png'
import flapThumbs from '../../assets/parrot/flap-thumbs.png'
import { type Outfit, SLOTS } from '../../site/clothes'
import { clothesImage, type Pose, riseOf } from '../../site/clothesImages'
import type { IdleMove } from '../../site/moves'
import './Figure.css'

export type Face = 'open' | 'blink' | 'brow' | 'smile' | 'wink'

const POSES: Record<Pose, Record<Face, string>> = {
  arms: { open: arms, blink: armsBlink, brow: armsBrow, smile: armsSmile, wink: armsWink },
  thumbs: { open: thumbs, blink: thumbsBlink, brow: thumbsBrow, smile: thumbsSmile, wink: thumbsWink },
}

/** Papegojan med vingen uppe. */
const FLAP: Record<Pose, string> = { arms: flapArms, thumbs: flapThumbs }

interface FigureProps {
  pose: Pose
  face?: Face
  /** Papegojan lyfter vingen, om den är med. */
  flap?: boolean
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
export default function Figure({ pose, face = 'open', flap = false, outfit, idle = 'still', ref, size, alt }: FigureProps) {
  const rise = Math.round(riseOf(outfit.head) * size)
  return (
    <span ref={ref} className={`figure idle-${idle}`} style={{ width: size, height: size, marginTop: rise || undefined }}>
      <img src={POSES[pose][face]} alt={alt} width={size} height={size} />
      {(Object.keys(POSES) as Pose[]).map((name) => (
        <span key={name} className="figure-clothes" hidden={name !== pose}>
          {SLOTS.map((slot) => {
            const garment = outfit[slot]
            const src = garment && (flap && garment === 'parrot' ? FLAP[name] : clothesImage(slot, garment, name))
            const above = Math.round(riseOf(garment) * size)
            return src && <img key={slot} src={src} alt="" width={size} height={size + above} style={above ? { top: -above } : undefined} />
          })}
        </span>
      ))}
    </span>
  )
}

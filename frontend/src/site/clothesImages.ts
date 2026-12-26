import type { Slot } from './clothes'

export type Pose = 'arms' | 'thumbs'

// no-inline: annars bäddas de små bilderna in i koden, och då laddar alla ner hela garderoben.
const IMAGES = import.meta.glob<string>('../assets/clothes/*.png', { eager: true, import: 'default', query: '?no-inline' })

/** Bilden för ett plagg. Huvudplaggen passar båda poserna, de andra har en bild per pose. */
export function clothesImage(slot: Slot, garment: string, pose: Pose): string {
  const name = slot === 'head' ? `head-${garment}` : `${slot}-${garment}-${pose}`
  return IMAGES[`../assets/clothes/${name}.png`]
}

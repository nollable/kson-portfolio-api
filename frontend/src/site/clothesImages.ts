import type { Slot } from './clothes'

export type Pose = 'arms' | 'thumbs'

// no-inline: annars bäddas de små bilderna in i koden, och då laddar alla ner hela garderoben.
const IMAGES = import.meta.glob<string>('../assets/clothes/*.png', { eager: true, import: 'default', query: '?no-inline' })

/** Så många pixlar som plagget sticker upp ovanför figurens 64. Bilden är lika mycket högre än de andra. */
const RISE: Partial<Record<string, number>> = { 'party-hat': 10 }

/** Hur mycket plagget sticker upp, som en del av figurens höjd. */
export const riseOf = (garment: string | undefined): number => (RISE[garment ?? ''] ?? 0) / 64

/** Bilden för ett plagg. Huvudplaggen passar båda poserna, de andra har en bild per pose. */
export function clothesImage(slot: Slot, garment: string, pose: Pose): string {
  const name = slot === 'head' ? `head-${garment}` : `${slot}-${garment}-${pose}`
  return IMAGES[`../assets/clothes/${name}.png`]
}

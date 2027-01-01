import type { ImageVisibility, MotorcycleImage } from '../../../../api/types'
import { moveItem } from '../../projectOrder'

/** Grupperna i admin, i den ordning besökaren möter bilderna. */
export const VISIBILITIES = ['FEATURED', 'NORMAL', 'HIDDEN'] as const satisfies ImageVisibility[]

export const inGroup = (images: MotorcycleImage[], group: ImageVisibility) => images.filter(({ visibility }) => visibility === group)

const inOrder = (images: MotorcycleImage[]) => VISIBILITIES.flatMap((group) => inGroup(images, group))

/** Hela galleriet efter att en bild har flyttats inom sin grupp. */
export const movePhoto = (images: MotorcycleImage[], group: ImageVisibility, from: number, to: number): MotorcycleImage[] =>
  VISIBILITIES.flatMap((other) => (other === group ? moveItem(inGroup(images, other), from, to) : inGroup(images, other)))

/** Hela galleriet efter att bilderna har bytt läge. De hamnar sist i sin nya grupp. En dold bild kan inte vara visningsbild. */
export function changeVisibility(images: MotorcycleImage[], ids: ReadonlySet<string>, to: ImageVisibility): MotorcycleImage[] {
  const changes = (image: MotorcycleImage) => ids.has(image.id) && image.visibility !== to
  return inOrder([
    ...images.filter((image) => !changes(image)),
    ...images.filter(changes).map((image) => ({ ...image, visibility: to, cover: image.cover && to !== 'HIDDEN' })),
  ])
}

/** Visningsbilden, eller ingen. En dold bild som väljs blir synlig igen. */
export const changeCover = (images: MotorcycleImage[], id: string | null): MotorcycleImage[] =>
  images.map((image) => (image.id === id
    ? { ...image, cover: true, visibility: image.visibility === 'HIDDEN' ? 'NORMAL' : image.visibility }
    : { ...image, cover: false }))

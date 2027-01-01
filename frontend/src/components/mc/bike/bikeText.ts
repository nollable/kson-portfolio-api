import type { LogCategory, LogEntry, LogImage, MotorcycleCard, MotorcycleDetail, MotorcycleImage } from '../../../api/types'
import i18n from '../../../i18n'
import '../../../i18n/mc'
import { pick } from '../../../site/translated'

/** Texten på sidans språk. Saknas den engelska visas den svenska. */
export const local = (sv: string, en: string): string => pick({ sv, en }, i18n.language)

/** "Suzuki GS 550, 1978", eller bara namnet när årsmodellen är okänd. */
export const bikeTitle = ({ name, modelYear }: Pick<MotorcycleCard, 'name' | 'modelYear'>): string =>
  modelYear === null ? name : `${name}, ${modelYear}`

/** Åren en såld hoj ägdes, så långt de är kända. null när hojen inte är såld eller inget år är känt. */
export function ownedYears({ status, acquiredYear, soldYear }: Pick<MotorcycleCard, 'status' | 'acquiredYear' | 'soldYear'>): string | null {
  if (status !== 'SOLD') return null
  if (acquiredYear !== null && soldYear !== null) {
    return i18n.t('mc:bike.owned', { years: acquiredYear === soldYear ? soldYear : `${acquiredYear}\u2013${soldYear}` })
  }
  if (soldYear !== null) return i18n.t('mc:bike.soldIn', { year: soldYear })
  if (acquiredYear !== null) return i18n.t('mc:bike.boughtIn', { year: acquiredYear })
  return null
}

/** Den valda visningsbilden, annars den första i galleriet. undefined när hojen inte har några bilder. */
export const coverImage = ({ images }: Pick<MotorcycleDetail, 'images'>): MotorcycleImage | undefined =>
  images.find((image) => image.cover) ?? images[0]

/** Alt-texten på sidans språk. En bild utan alt-text får hojens namn. */
export const photoAlt = (image: MotorcycleImage, bike: Pick<MotorcycleCard, 'name' | 'modelYear'>): string =>
  local(image.alt, image.altEn) || i18n.t('mc:bike.photo', { name: bikeTitle(bike) })

/** Hojens bilder med alt-text på sidans språk. Visningsbilden ligger först, sedan de utvalda och resten, i galleriets ordning. */
export function bikePhotos(bike: MotorcycleDetail): MotorcycleImage[] {
  const cover = coverImage(bike)
  if (!cover) return []
  const others = bike.images.filter((image) => image !== cover)
  const featured = others.filter(({ visibility }) => visibility === 'FEATURED')
  return [cover, ...featured, ...others.filter((image) => !featured.includes(image))]
    .map((image) => ({ ...image, alt: photoAlt(image, bike) }))
}

/** Så många rutor får plats under Fler bilder. Två fulla rader på en bred skärm. */
export const MAX_TILES = 8

/** Bilderna under Fler bilder, ur bikePhotos: de utvalda, eller de första om ingen är vald. Visningsbilden syns redan överst. */
export function tilePhotos(photos: MotorcycleImage[]): MotorcycleImage[] {
  const others = photos.slice(1)
  const featured = others.filter(({ visibility }) => visibility === 'FEATURED')
  return (featured.length > 0 ? featured : others).slice(0, MAX_TILES)
}

/** Delarna i byggloggen som varje bild hör till, efter bildens id. */
export function photoCategories({ log }: Pick<MotorcycleDetail, 'log'>): Map<string, Set<LogCategory>> {
  const categories = new Map<string, Set<LogCategory>>()
  for (const { category, images } of log) {
    for (const { image } of images) categories.set(image.id, (categories.get(image.id) ?? new Set()).add(category))
  }
  return categories
}

/** "3 maj 2026" eller "3 May 2026". */
export const logDate = (date: string): string =>
  new Intl.DateTimeFormat(i18n.t('locale'), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))

/** Adressen till ett inlägg på hojens sida. Inlägget är utfällt när man kommer dit. */
export const logAnchor = (id: string): string => `log-${id}`

export interface LogPictures {
  normal: LogImage[]
  /** Första före med första efter, och så vidare. Den ena kan saknas. */
  pairs: { before?: LogImage; after?: LogImage }[]
}

export function logPictures({ images }: Pick<LogEntry, 'images'>): LogPictures {
  const having = (role: LogEntry['images'][number]['role']) => images.filter((i) => i.role === role)
  const before = having('BEFORE')
  const after = having('AFTER')
  return {
    normal: having('NORMAL'),
    pairs: Array.from({ length: Math.max(before.length, after.length) }, (_, i) => ({ before: before[i], after: after[i] })),
  }
}

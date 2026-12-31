import type { LogEntryInput, LogImageInput } from '../../../../api/adminMotorcycleMedia'
import type { LogCategory, LogEntry, LogImageRole, MotorcycleImage } from '../../../../api/types'

export const CATEGORIES = ['ENGINE', 'ELECTRICAL', 'CHASSIS', 'PAINT', 'OTHER'] as const satisfies LogCategory[]
/** Samma gräns som LogEntry.MAX_THUMBNAILS i backend. */
export const MAX_THUMBNAILS = 4

export const ROLES = ['NORMAL', 'BEFORE', 'AFTER'] as const satisfies LogImageRole[]

export interface LogForm {
  date: string
  category: LogCategory
  title: string
  titleEn: string
  body: string
  bodyEn: string
  /** I den ordning de visas. */
  images: LogImageInput[]
}

export const emptyLogForm = (today: string): LogForm =>
  ({ date: today, category: 'ENGINE', title: '', titleEn: '', body: '', bodyEn: '', images: [] })

export const toLogForm = ({ date, category, title, titleEn, body, bodyEn, images }: LogEntry): LogForm => ({
  date, category, title, titleEn, body, bodyEn,
  images: images.map(({ image, ...own }) => ({ imageId: image.id, ...own })),
})

export const countThumbnails = (images: LogImageInput[]): number => images.filter((used) => used.thumbnail).length

/** Lägger till bilderna sist. De första blir miniatyrer så länge det finns plats, så att man slipper välja själv. */
export function withImages(form: LogForm, imageIds: string[]): LogForm {
  const images = [...form.images]
  for (const imageId of imageIds) {
    if (images.some((used) => used.imageId === imageId)) continue
    images.push({ imageId, role: 'NORMAL', thumbnail: countThumbnails(images) < MAX_THUMBNAILS, caption: '', captionEn: '' })
  }
  return { ...form, images }
}

export const withoutImage = (form: LogForm, imageId: string): LogForm =>
  ({ ...form, images: form.images.filter((used) => used.imageId !== imageId) })

export const changeImage = (form: LogForm, imageId: string, own: Partial<LogImageInput>): LogForm =>
  ({ ...form, images: form.images.map((used) => (used.imageId === imageId ? { ...used, ...own } : used)) })

/** En bild som har tagits bort ur galleriet sedan den valdes skickas inte, för då nekas hela inlägget. */
export const toLogInput = (form: LogForm, gallery: MotorcycleImage[], version?: number): LogEntryInput => ({
  ...form,
  title: form.title.trim(),
  titleEn: form.titleEn.trim(),
  images: form.images
    .filter(({ imageId }) => gallery.some((image) => image.id === imageId))
    .map((used) => ({ ...used, caption: used.caption.trim(), captionEn: used.captionEn.trim() })),
  version,
})

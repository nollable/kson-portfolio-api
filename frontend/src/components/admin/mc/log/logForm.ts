import type { LogEntryInput } from '../../../../api/adminMotorcycleMedia'
import type { LogCategory, LogEntry, LogImageRole, MotorcycleImage } from '../../../../api/types'

export const CATEGORIES = ['ENGINE', 'ELECTRICAL', 'CHASSIS', 'PAINT', 'OTHER'] as const satisfies LogCategory[]
export const ROLES = ['NORMAL', 'BEFORE', 'AFTER'] as const satisfies LogImageRole[]

export interface LogForm {
  date: string
  category: LogCategory
  title: string
  titleEn: string
  body: string
  bodyEn: string
  /** I den ordning de valdes. */
  images: { imageId: string; role: LogImageRole }[]
}

export const emptyLogForm = (today: string): LogForm =>
  ({ date: today, category: 'ENGINE', title: '', titleEn: '', body: '', bodyEn: '', images: [] })

export const toLogForm = ({ date, category, title, titleEn, body, bodyEn, images }: LogEntry): LogForm => ({
  date, category, title, titleEn, body, bodyEn,
  images: images.map(({ image, role }) => ({ imageId: image.id, role })),
})

/** Väljer bilden med en roll, byter rollen, eller väljer bort den med null. */
export function withImage(form: LogForm, imageId: string, role: LogImageRole | null): LogForm {
  if (role === null) return { ...form, images: form.images.filter((used) => used.imageId !== imageId) }
  const chosen = form.images.some((used) => used.imageId === imageId)
  return {
    ...form,
    images: chosen
      ? form.images.map((used) => (used.imageId === imageId ? { imageId, role } : used))
      : [...form.images, { imageId, role }],
  }
}

/** En bild som har tagits bort ur galleriet sedan den valdes skickas inte, för då nekas hela inlägget. */
export const toLogInput = (form: LogForm, gallery: MotorcycleImage[], version?: number): LogEntryInput => ({
  ...form,
  title: form.title.trim(),
  titleEn: form.titleEn.trim(),
  images: form.images.filter(({ imageId }) => gallery.some((image) => image.id === imageId)),
  version,
})

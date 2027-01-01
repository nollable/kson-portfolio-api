import { adminRequest, json } from './admin'
import type { Lamp, LogEntry, LogImage, MotorcycleImage, Sprite, Wheels } from './types'

/** Det galleriet sparar om en bild. Bilderna skickas alltid allihop, i ordning. */
export type GalleryImageInput = Pick<MotorcycleImage, 'id' | 'alt' | 'altEn' | 'cover' | 'visibility'>

export type LogImageInput = Omit<LogImage, 'image'> & { imageId: string }

export type LogEntryInput = Omit<LogEntry, 'id' | 'images' | 'version'> & {
  images: LogImageInput[]
  /** Krävs när ett inlägg ändras: versionen du läste. */
  version?: number
}

const path = (slug: string, part: string) => `/api/admin/motorcycles/${encodeURIComponent(slug)}/${part}`

/** Fotot hamnar sist i galleriet. Bara WebP utan metadata, se toWebp. */
export function addPhoto(slug: string, photo: Blob): Promise<MotorcycleImage> {
  const form = new FormData()
  form.append('file', photo, 'photo.webp')
  return adminRequest<MotorcycleImage>(path(slug, 'images'), { method: 'POST', body: form })
}

/** Byter filen på ett foto som har redigerats. Texterna, ordningen och platsen i loggen är kvar. */
export function replacePhoto(slug: string, id: string, photo: Blob): Promise<MotorcycleImage> {
  const form = new FormData()
  form.append('file', photo, 'photo.webp')
  return adminRequest<MotorcycleImage>(path(slug, `images/${id}/file`), { method: 'PUT', body: form })
}

/** Varje bild exakt en gång, och högst en visningsbild. */
export const saveGallery = (slug: string, images: GalleryImageInput[]) =>
  adminRequest<void>(path(slug, 'images'), json('PUT', images))

/** Tar bort bilden även ur loggen. */
export const deletePhoto = (slug: string, id: string) =>
  adminRequest<void>(path(slug, `images/${id}`), { method: 'DELETE' })

/** En PNG på exakt 120x64. Den gamla sparas på servern men visas inte. */
export function replaceSprite(slug: string, file: File, lamp: Lamp | null): Promise<Sprite> {
  const form = new FormData()
  form.append('file', file)
  if (lamp) {
    form.append('lampX', String(lamp.x))
    form.append('lampY', String(lamp.y))
    form.append('lampW', String(lamp.w))
    form.append('lampH', String(lamp.h))
  }
  return adminRequest<Sprite>(path(slug, 'sprite'), { method: 'PUT', body: form })
}

/** null tar bort strålkastaren. */
export const saveLamp = (slug: string, lamp: Lamp | null) =>
  adminRequest<Lamp | null>(path(slug, 'sprite/lamp'), json('PUT', lamp))

/** null tar bort hjulen, och då rullar hojen utan att de snurrar. */
export const saveWheels = (slug: string, wheels: Wheels | null) =>
  adminRequest<Wheels | null>(path(slug, 'sprite/wheels'), json('PUT', wheels))

/** Reservhojen visas igen. */
export const deleteSprite = (slug: string) => adminRequest<void>(path(slug, 'sprite'), { method: 'DELETE' })

export const createLogEntry = (slug: string, input: LogEntryInput) =>
  adminRequest<LogEntry>(path(slug, 'log'), json('POST', input))

/** 409 om inlägget har ändrats sedan input.version. */
export const updateLogEntry = (slug: string, id: string, input: LogEntryInput) =>
  adminRequest<LogEntry>(path(slug, `log/${id}`), json('PUT', input))

/** Bilderna ligger kvar i galleriet. */
export const deleteLogEntry = (slug: string, id: string) =>
  adminRequest<void>(path(slug, `log/${id}`), { method: 'DELETE' })

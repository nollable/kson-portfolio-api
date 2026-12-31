export const MAX_SIDE = 2000
const QUALITY = 0.85

/** unreadable: webbläsaren kan inte öppna bilden. noWebp: den kan inte skapa WebP. */
export type PhotoProblem = 'unreadable' | 'noWebp'

export class PhotoError extends Error {
  readonly problem: PhotoProblem

  constructor(problem: PhotoProblem) {
    super(problem)
    this.problem = problem
  }
}

/** Högst 2000 px på längsta sidan. Små bilder förstoras aldrig. */
export function fit(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/**
 * Ritar om fotot som WebP. Bara pixlarna följer med, så platsen där det togs och all annan metadata försvinner.
 * Går det inte blir det ett PhotoError. Originalet får aldrig skickas i stället.
 */
export async function toWebp(file: Blob): Promise<Blob> {
  // from-image: mobilen sparar fotot liggande och skriver i metadata hur det ska roteras.
  const photo = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new PhotoError('unreadable')
  })
  try {
    const canvas = document.createElement('canvas')
    const { width, height } = fit(photo.width, photo.height)
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new PhotoError('noWebp')
    context.imageSmoothingQuality = 'high'
    context.drawImage(photo, 0, 0, width, height)
    const webp = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', QUALITY))
    // En webbläsare som inte kan skapa WebP ger en PNG i stället, utan att säga till.
    if (webp?.type !== 'image/webp') throw new PhotoError('noWebp')
    return webp
  } finally {
    photo.close()
  }
}

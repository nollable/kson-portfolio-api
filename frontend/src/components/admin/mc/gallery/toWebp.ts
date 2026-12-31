import { NO_EDIT, type PhotoEdit, toneTable, turnedSize } from '../photo/photoEdit'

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
 * Ritar om fotot som WebP, med ändringarna från redigeraren. Bara pixlarna följer med, så platsen där det togs och all
 * annan metadata försvinner. Går det inte blir det ett PhotoError. Originalet får aldrig skickas i stället.
 */
export async function toWebp(file: Blob, edit: PhotoEdit = NO_EDIT): Promise<Blob> {
  // from-image: mobilen sparar fotot liggande och skriver i metadata hur det ska roteras.
  const photo = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new PhotoError('unreadable')
  })
  try {
    const canvas = document.createElement('canvas')
    const turned = turnedSize(photo, edit.turns)
    const { crop } = edit
    const { width, height } = fit(turned.width * crop.w, turned.height * crop.h)
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new PhotoError('noWebp')
    context.imageSmoothingQuality = 'high'
    if (edit.turns === 0) {
      // Hela fotot ritas, och det som ligger utanför utsnittet hamnar utanför kanten.
      const whole = { width: width / crop.w, height: height / crop.h }
      context.drawImage(photo, 0 - crop.x * whole.width, 0 - crop.y * whole.height, whole.width, whole.height)
    } else {
      // Samma sak, men fotot vrids runt sin mitt.
      context.scale(width / (turned.width * crop.w), height / (turned.height * crop.h))
      context.translate((0.5 - crop.x) * turned.width, (0.5 - crop.y) * turned.height)
      context.rotate((edit.turns * Math.PI) / 2)
      context.drawImage(photo, -photo.width / 2, -photo.height / 2)
    }
    if (edit.brightness !== 100 || edit.contrast !== 100) changeTone(context, width, height, edit)
    const webp = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', QUALITY))
    // En webbläsare som inte kan skapa WebP ger en PNG i stället, utan att säga till.
    if (webp?.type !== 'image/webp') throw new PhotoError('noWebp')
    return webp
  } finally {
    photo.close()
  }
}

/** Pixel för pixel, eftersom äldre Safari inte har filter i en canvas. */
function changeTone(context: CanvasRenderingContext2D, width: number, height: number, edit: PhotoEdit) {
  const table = toneTable(edit)
  const pixels = context.getImageData(0, 0, width, height)
  const { data } = pixels
  for (let i = 0; i < data.length; i += 4) {
    data[i] = table[data[i]]
    data[i + 1] = table[data[i + 1]]
    data[i + 2] = table[data[i + 2]]
  }
  context.putImageData(pixels, 0, 0)
}

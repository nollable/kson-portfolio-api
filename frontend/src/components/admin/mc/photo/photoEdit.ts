/** Utsnittet, som andelar (0 till 1) av bilden efter att den har vridits. */
export interface Crop {
  x: number
  y: number
  w: number
  h: number
}

export interface PhotoEdit {
  /** Kvartsvarv medurs, 0 till 3. */
  turns: number
  crop: Crop
  /** I procent, 100 är oförändrat. */
  brightness: number
  contrast: number
}

export interface Size {
  width: number
  height: number
}

export const WHOLE: Crop = { x: 0, y: 0, w: 1, h: 1 }
export const NO_EDIT: PhotoEdit = { turns: 0, crop: WHOLE, brightness: 100, contrast: 100 }

/** Så litet får utsnittet bli. */
export const MIN_SIDE = 0.05

export const CORNERS = ['nw', 'ne', 'sw', 'se'] as const
export type CropPart = 'move' | (typeof CORNERS)[number]

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const turnedSize = ({ width, height }: Size, turns: number): Size =>
  turns % 2 === 0 ? { width, height } : { width: height, height: width }

/** Ett kvartsvarv medurs. Utsnittet följer med, så att samma del av motivet är kvar. */
export const turnRight = (edit: PhotoEdit): PhotoEdit => {
  const { x, y, w, h } = edit.crop
  return { ...edit, turns: (edit.turns + 1) % 4, crop: { x: 1 - y - h, y: x, w: h, h: w } }
}

/** Flyttar utsnittet eller drar i ett hörn. ratio är bredd genom höjd i andelar, eller null för fri form. */
export function changeCrop(crop: Crop, part: CropPart, dx: number, dy: number, ratio: number | null): Crop {
  const { x, y, w, h } = crop
  if (part === 'move') return { x: clamp(x + dx, 0, 1 - w), y: clamp(y + dy, 0, 1 - h), w, h }
  const left = part.endsWith('w')
  const top = part.startsWith('n')
  // Hörnet mitt emot ligger still.
  const fixedX = left ? x + w : x
  const fixedY = top ? y + h : y
  const maxW = left ? fixedX : 1 - fixedX
  const maxH = top ? fixedY : 1 - fixedY
  let width = clamp(left ? w - dx : w + dx, MIN_SIDE, maxW)
  let height = clamp(top ? h - dy : h + dy, MIN_SIDE, maxH)
  if (ratio !== null) {
    width = Math.min(Math.max(width, height * ratio), maxW, maxH * ratio)
    height = width / ratio
  }
  return { x: left ? fixedX - width : fixedX, y: top ? fixedY - height : fixedY, w: width, h: height }
}

/** Det största utsnittet med formen, mitt i bilden. */
export function centeredCrop(ratio: number): Crop {
  const w = Math.min(1, ratio)
  const h = w / ratio
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
}

/** Nytt värde för varje ljusstyrka 0 till 255. Samma räkning som brightness() och contrast() i CSS, som förhandsvisar. */
export function toneTable({ brightness, contrast }: Pick<PhotoEdit, 'brightness' | 'contrast'>): Uint8ClampedArray {
  return Uint8ClampedArray.from({ length: 256 }, (_, value) => {
    const bright = Math.min(255, (value * brightness) / 100)
    return Math.round(((bright - 127.5) * contrast) / 100 + 127.5)
  })
}

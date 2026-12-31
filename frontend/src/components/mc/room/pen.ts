import { ROOM } from './measures'

/** Skuggan under möblerna. */
export const SHADOW = 'rgba(8,10,20,.35)'

/** Bokstäverna på skyltarna, som rader av ettor och nollor. */
const LETTERS: Record<string, string[]> = {
  A: ['0110', '1001', '1111', '1001', '1001'],
  C: ['0111', '1000', '1000', '1000', '0111'],
  E: ['1111', '1000', '1110', '1000', '1111'],
  I: ['111', '010', '010', '010', '111'],
  K: ['1001', '1010', '1100', '1010', '1001'],
  M: ['10001', '11011', '10101', '10001', '10001'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  O: ['0110', '1001', '1001', '1001', '0110'],
  S: ['0111', '1000', '0110', '0001', '1110'],
  V: ['10001', '10001', '01010', '01010', '00100'],
  ' ': ['00', '00', '00', '00', '00'],
}

/** "#33415a" ljusare (över 1) eller mörkare (under 1). */
export function shade(hex: string, factor: number): string {
  const value = parseInt(hex.slice(1), 16)
  const part = (shift: number) => Math.min(255, Math.floor(((value >> shift) & 255) * factor))
  return `rgb(${part(16)},${part(8)},${part(0)})`
}

/** En egen canvas som inte syns. null när webbläsaren inte kan rita. */
export function createLayer(width: number, height: number, settings?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', settings)
}

/** Flyttar ritytan så att x stämmer med måtten i measures.ts. Går att göra om hur många gånger som helst. */
export const alignToRoom = (ctx: CanvasRenderingContext2D): void => ctx.setTransform(1, 0, 0, 1, -ROOM.left, 0)

/** Ett lager som täcker hela rummet. Utan genomskinlighet går det fortare att lägga dit. */
export function createRoomLayer(): CanvasRenderingContext2D | null {
  const layer = createLayer(ROOM.width, ROOM.height, { alpha: false })
  if (layer) alignToRoom(layer)
  return layer
}

/** Ritar hela pixlar i rummets egna koordinater. */
export class Pen {
  readonly ctx: CanvasRenderingContext2D

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx
  }

  rect(x: number, y: number, width: number, height: number, color: string): void {
    this.ctx.fillStyle = color
    this.ctx.fillRect(Math.round(x), Math.round(y), width, height)
  }

  /** En låda snett uppifrån: framsida, ovansida och högersida. x och y är framsidans nedre vänstra hörn. */
  box(x: number, y: number, width: number, height: number, depth: number, color: string): void {
    this.rect(x + 3, y - 1, width + depth, 3, SHADOW)
    for (let i = depth; i > 0; i--) {
      this.rect(x + i, y - height - i, width, 1, shade(color, 1.25))
      this.rect(x + width - 1 + i, y - height - i, 1, height, shade(color, 0.6))
    }
    this.rect(x, y - height, width, height, color)
  }

  ellipse(x: number, y: number, radiusX: number, radiusY: number, color: string): void {
    for (let row = Math.ceil(-radiusY); row <= radiusY; row++) {
      const half = Math.floor(Math.sqrt(1 - (row / radiusY) ** 2) * radiusX)
      this.rect(x - half, y + row, half * 2, 1, color)
    }
  }

  /** En låda rakt framifrån och uppifrån, som allt i mancaven. */
  frontBox(x: number, y: number, width: number, height: number, depth: number, color: string): void {
    this.rect(x + 2, y, width, 3, SHADOW)
    this.rect(x, y - height - depth, width, depth, shade(color, 1.25))
    this.rect(x, y - height, width, height, color)
    this.rect(x, y - height, width, 1, shade(color, 1.5))
    this.rect(x, y - 1, width, 1, shade(color, 0.6))
  }

  /** En ellips som är rund även när den bara är några pixlar stor. */
  disc(x: number, y: number, radiusX: number, radiusY: number, color: string): void {
    for (let row = -radiusY; row <= radiusY; row++) {
      const half = Math.floor(Math.sqrt(1 - (row / (radiusY + 0.5)) ** 2) * radiusX)
      this.rect(x - half, y + row, half * 2, 1, color)
    }
  }

  /** Inget i draw ritas utanför rutan. */
  inside(x: number, y: number, width: number, height: number, draw: () => void): void {
    this.ctx.save()
    this.ctx.beginPath()
    this.ctx.rect(x, y, width, height)
    this.ctx.clip()
    draw()
    this.ctx.restore()
  }

  word(text: string, x: number, y: number, size: number, color: string): void {
    for (const letter of text) {
      const rows = LETTERS[letter]
      rows.forEach((row, j) => [...row].forEach((bit, i) => {
        if (bit === '1') this.rect(x + i * size, y + j * size, size, size, color)
      }))
      x += (rows[0].length + 1) * size
    }
  }

  /** Allt som ritas i draw blir genomskinligt. */
  faded(alpha: number, draw: () => void): void {
    const before = this.ctx.globalAlpha
    this.ctx.globalAlpha = before * alpha
    draw()
    this.ctx.globalAlpha = before
  }
}

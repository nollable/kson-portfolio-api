import type { Pen } from '../pen'

/** En liten bild som text: en bokstav per pixel, och en färg per bokstav. Andra tecken är genomskinliga. */
export function drawArt(pen: Pen, rows: string[], colors: Readonly<Record<string, string>>, x: number, y: number, mirrored = false): void {
  rows.forEach((row, j) => [...row].forEach((letter, i) => {
    if (Object.hasOwn(colors, letter)) pen.rect(x + (mirrored ? row.length - 1 - i : i), y + j, 1, 1, colors[letter])
  }))
}

/** Bilderna ritas som text: ett tecken är en pixel, och punkt är genomskinligt. */
export interface PixelArt {
  width: number
  height: number
  /** En bana per färg, i ordning. */
  paths: { color: string; d: string }[]
}

export function pixelArt(rows: string[], colors: Record<string, string>): PixelArt {
  const width = rows[0].length
  const paths = Object.entries(colors).map(([char, color]) => {
    let d = ''
    rows.forEach((row, y) => {
      if (row.length !== width) throw new Error(`Row ${y} is ${row.length} wide, not ${width}`)
      // Pixlar i rad blir en enda ruta, så att banan håller sig kort.
      for (let x = 0; x < width; x++) {
        if (row[x] !== char) continue
        const from = x
        while (row[x + 1] === char) x++
        const length = x - from + 1
        d += `M${from} ${y}h${length}v1h-${length}z`
      }
    })
    return { color, d }
  })
  return { width, height: rows.length, paths: paths.filter(({ d }) => d) }
}

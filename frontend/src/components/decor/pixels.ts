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

/** En bild i en ruta som upprepas, med övre vänstra hörnet i (x, y). */
export interface Piece {
  art: PixelArt
  x: number
  y: number
}

export interface PixelTile {
  width: number
  height: number
  /** Värdet till background-image. */
  image: string
}

/** Flera bilder i en ruta som går att upprepa som bakgrund. scale är hur många px en pixel är om CSS inte säger något annat. */
export function pixelTile(width: number, height: number, pieces: Piece[], scale = 1): PixelTile {
  const content = pieces.map(({ art, x, y }) => {
    const paths = art.paths.map(({ color, d }) => `<path fill="${color}" d="${d}"/>`).join('')
    return `<g transform="translate(${x} ${y})">${paths}</g>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" `
    + `viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${content}</svg>`
  return { width, height, image: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` }
}

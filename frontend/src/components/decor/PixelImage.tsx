import type { PixelArt } from './pixels'

interface PixelImageProps {
  art: PixelArt
  x?: number
  y?: number
  className?: string
}

/** En pixelbild i en svg, med övre vänstra hörnet i (x, y). */
export default function PixelImage({ art, x = 0, y = 0, className }: PixelImageProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* Klassen ligger innanför, så att en transform i CSS inte tar bort platsen. */}
      <g className={className}>
        {art.paths.map(({ color, d }) => <path key={d} fill={color} d={d} />)}
      </g>
    </g>
  )
}

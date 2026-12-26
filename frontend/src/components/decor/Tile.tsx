import type { PixelTile } from './pixels'

interface TileProps {
  tile: PixelTile
  className?: string
}

const cells = (count: number) => `calc(${count} * var(--px))`

/** En rad pixelbilder som upprepas över hela remsan. Ligger längst ner om inte klassen säger något annat. */
export default function Tile({ tile, className }: TileProps) {
  return (
    <i
      className={className ? `tile ${className}` : 'tile'}
      style={{
        height: cells(tile.height),
        backgroundImage: tile.image,
        backgroundSize: `${cells(tile.width)} ${cells(tile.height)}`,
      }}
    />
  )
}

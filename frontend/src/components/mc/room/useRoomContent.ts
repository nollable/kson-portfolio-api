import { useMemo } from 'react'
import type { MotorcycleCard } from '../../../api/types'
import { useNow } from '../../../hooks/useNow'
import { useGarage } from '../../../site/garage'
import { useTheme } from '../../../site/theme'
import { useWeather } from '../../../site/weather'
import { spriteUrl } from '../garage/garageText'
import { decorFor } from './decor/decor'
import { GOLD_DEPTH } from './extras/gold'
import { skyAt } from './furniture/window'
import { SPOTS } from './measures'
import type { RoomContent } from './painter'
import { GOLD } from './panel/selection'
import { type Floor, placeBikes } from './spots'
import { PALETTES, useStyleName } from './styles'
import { depthUrl } from './thick'
import { type SpriteSource, useSprites } from './useSprites'
import { hangWall, type Wall } from './wall'

const BICYCLE: SpriteSource = {
  url: '/sprites/mc/el-mtb.png',
  wheels: { rearX: 27, rearY: 46, frontX: 87, frontY: 46, radius: 14 },
  lamp: null,
  depth: depthUrl('/sprites/mc/el-mtb.png'),
}

export interface Room {
  floor: Floor
  wall: Wall<MotorcycleCard>
  content: RoomContent
}

/** Ställer hojarna i rummet efter inställningarna i admin. rider är hojen i spelet på tv:n. */
export function useRoomContent(standing: MotorcycleCard[], sold: MotorcycleCard[], rider: MotorcycleCard | null): Room {
  const garage = useGarage()
  const style = useStyleName(garage.style)
  const sky = skyAt(useNow(60_000))
  const theme = useTheme()
  const weather = useWeather()?.type ?? null
  const floor = useMemo(() => placeBikes(standing), [standing])
  const wall = useMemo(() => hangWall(sold, garage.items.bike), [sold, garage])

  const sprites = useSprites(useMemo(() => [
    ...[...standing, ...sold].map((bike) => ({
      url: spriteUrl(bike), wheels: bike.sprite?.wheels ?? null, lamp: bike.sprite?.lamp ?? null,
      depth: bike.slug === GOLD ? GOLD_DEPTH : depthUrl(spriteUrl(bike)),
    })),
    BICYCLE,
  ], [standing, sold]))

  const content = useMemo((): RoomContent => ({
    look: {
      style,
      colors: PALETTES[style],
      sky,
      weather,
      decor: garage.decor ? decorFor(theme) : null,
      rider: rider && (sprites.get(spriteUrl(rider)) ?? null),
      has: (item) => garage.items[item],
      freeSpots: floor.free,
    },
    bikes: floor.placed.flatMap(({ bike, spot }) => {
      const sprite = sprites.get(spriteUrl(bike))
      return sprite ? [{ slug: bike.slug, sprite, lamp: bike.sprite?.lamp ?? null, wheels: bike.sprite?.wheels ?? null, place: SPOTS[spot] }] : []
    }),
    wall: { ...wall, places: wall.places.map((place) => place.map((bike) => sprites.get(spriteUrl(bike)) ?? null)) },
    bicycle: sprites.get(BICYCLE.url) ?? null,
  }), [style, sky, weather, theme, rider, garage, floor, wall, sprites])

  return { floor, wall, content }
}

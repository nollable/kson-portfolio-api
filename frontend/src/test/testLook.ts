import type { Look } from '../components/mc/room/furniture/group'
import { PALETTES } from '../components/mc/room/styles'

/** Ett rum där alla prylar är på, utan pynt och väder. */
export const testLook = (own: Partial<Look> = {}): Look => ({
  style: 'KSON',
  colors: PALETTES.KSON,
  sky: 'day',
  weather: null,
  decor: null,
  rider: null,
  has: () => true,
  freeSpots: [],
  ...own,
})

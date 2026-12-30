import type { FurnitureGroup } from '../furniture/group'
import { neonWord } from '../furniture/sign'
import { arcade } from './arcade'
import { computerDesk } from './computerDesk'
import { lounge } from './lounge'
import { plant } from './plant'
import { poolTable } from './poolTable'
import { rack } from './rack'
import { speakers } from './speakers'
import { television } from './television'

const mancaveSign: FurnitureGroup = {
  glow: ({ colors }) => (pen) => neonWord(pen, 'MANCAVE', 864, 18, colors.accent),
}

/** Allt till höger i rummet. */
export const MANCAVE: FurnitureGroup[] = [
  rack, speakers, television, lounge, plant, arcade, poolTable, computerDesk, mancaveSign,
]

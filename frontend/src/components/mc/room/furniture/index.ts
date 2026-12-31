import { decorations } from '../decor/decorations'
import { MANCAVE } from '../mancave'
import { air } from './air'
import { catBed } from './catBed'
import { clock } from './clock'
import { freeSpots } from './freeSpots'
import type { FurnitureGroup } from './group'
import { helmetGroup } from './helmet'
import { lamps } from './lamps'
import { lift } from './lift'
import { printer } from './printer'
import { shadePart } from './shade'
import { shell } from './shell'
import { sign } from './sign'
import { storage } from './storage'
import { toolBoard } from './toolBoard'
import { trolley } from './trolley'
import { tyres } from './tyres'
import { windowGroup } from './window'
import { workbench } from './workbench'

/** Allt i rummet utom hojarna och tavlorna. Skalet måste vara först, resten av bakgrunden ritas ovanpå det. */
export const FURNITURE: FurnitureGroup[] = [
  shell, shadePart, lamps, toolBoard, windowGroup, clock, workbench, storage, trolley, catBed, lift, helmetGroup, air, tyres, printer, freeSpots, sign,
  ...MANCAVE, decorations,
]

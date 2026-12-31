import type { CSSProperties } from 'react'
import { ROOM } from './measures'

/** En bredd i rummets pixlar. */
const wide = (width: number): string => `${(width / ROOM.width) * 100}%`
/** En plats i sidled. */
export const acrossRoom = (x: number): string => wide(x - ROOM.left)
export const downRoom = (y: number): string => `${(y / ROOM.height) * 100}%`

interface Area { x: number; y: number; width: number; height: number }

/** Lägger en yta i rummets pixlar ovanpå canvasen. */
export const spotStyle = ({ x, y, width, height }: Area): CSSProperties =>
  ({ left: acrossRoom(x), top: downRoom(y), width: wide(width), height: downRoom(height) })

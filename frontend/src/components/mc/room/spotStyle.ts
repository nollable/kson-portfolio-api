import type { CSSProperties } from 'react'
import { ROOM } from './measures'

export const acrossRoom = (x: number): string => `${(x / ROOM.width) * 100}%`
export const downRoom = (y: number): string => `${(y / ROOM.height) * 100}%`

interface Area { x: number; y: number; width: number; height: number }

/** Lägger en yta i rummets pixlar ovanpå canvasen. */
export const spotStyle = ({ x, y, width, height }: Area): CSSProperties =>
  ({ left: acrossRoom(x), top: downRoom(y), width: acrossRoom(width), height: downRoom(height) })

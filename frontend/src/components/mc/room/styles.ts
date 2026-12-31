import type { GarageSettings } from '../../../api/types'
import { useNow } from '../../../hooks/useNow'
import { isSunUp } from '../../../site/sun'

export type StyleName = Exclude<GarageSettings['style'], 'AUTO'>

export interface Palette {
  accent: string
  wall: string
  /** Skarvar och panel. */
  wallShade: string
  floor: string
  floorLine: string
  /** Linjerna runt platserna. */
  paint: string
  /** Ljuset som finns överallt när lampan är tänd. */
  ambient: string
  lamp: string
  wood: string
  cabinet: string
}

export const PALETTES: Record<StyleName, Palette> = {
  KSON: {
    accent: '#4ade80', wall: '#33415a', wallShade: '#2b374d', floor: '#66748d', floorLine: '#5a677f',
    paint: '#e8edf4', ambient: '#4d5a80', lamp: '#fff1cf', wood: '#8a5a36', cabinet: '#c93a32',
  },
  BRICK: {
    accent: '#f2c14a', wall: '#94503c', wallShade: '#7c4030', floor: '#8f8576', floorLine: '#82786a',
    paint: '#f2c14a', ambient: '#6b5148', lamp: '#ffe2a6', wood: '#9a6a3c', cabinet: '#2f6f73',
  },
  NEON: {
    accent: '#ff5fb0', wall: '#3a2f63', wallShade: '#322857', floor: '#5d568c', floorLine: '#6d62a8',
    paint: '#4fe0ff', ambient: '#4a3f88', lamp: '#d9d0ff', wood: '#6a4a78', cabinet: '#e0457f',
  },
}

/** Stilen som gäller. AUTO är KSON medan solen är uppe och NEON annars. */
export function styleAt(setting: GarageSettings['style'], now: number): StyleName {
  if (setting !== 'AUTO') return setting
  return isSunUp(now) ? 'KSON' : 'NEON'
}

/** Byter själv vid soluppgång och solnedgång, även om sidan står öppen. */
export const useStyleName = (setting: GarageSettings['style']): StyleName => styleAt(setting, useNow(60_000))

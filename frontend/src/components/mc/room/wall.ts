import { WALL_PLACES } from './measures'

export interface Wall<T> {
  /** En lista per plats, i samma ordning som WALL_PLACES. Tom: ingen tavla. Flera: tavlan bläddrar. */
  places: T[][]
  /** Om el-mountainbiken hänger på den sista platsen. */
  bicycle: boolean
}

/** Hänger upp de sålda. Får inte alla en egen tavla bläddrar den sista mellan resten. Cykeln får vika sig för en tavla. */
export function hangWall<T>(sold: T[], wantsBicycle: boolean): Wall<T> {
  const last = WALL_PLACES.length - 1
  return {
    places: WALL_PLACES.map((_, i) => (i < last ? sold.slice(i, i + 1) : sold.slice(last))),
    bicycle: wantsBicycle && sold.length <= last,
  }
}

/** Den som syns på en plats just nu. turn räknas upp varje gång tavlan bläddrar. */
export const shownAt = <T>(place: T[], turn: number): T | undefined => place[turn % place.length]

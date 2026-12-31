import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GarageItem } from '../../../../api/types'
import { type DrawnRect, recordingPen } from '../../../../test/recordingPen'
import { testLook, testMoment } from '../../../../test/testLook'
import type { FurnitureGroup, Look } from '../furniture/group'
import { arcade } from './arcade'
import { computerDesk } from './computerDesk'
import { MANCAVE } from './index'
import { lounge } from './lounge'
import { plant } from './plant'
import { poolTable } from './poolTable'
import { rack } from './rack'
import { speakers } from './speakers'
import { television } from './television'

function draw(group: FurnitureGroup, look: Look, y?: number): DrawnRect[] {
  const { pen, rects } = recordingPen()
  if (y === undefined) group.background?.(pen, look)
  for (const thing of group.things?.(look) ?? []) {
    if (y === undefined || thing.y === y) thing.draw(pen, testMoment())
  }
  return rects
}

/** Mitten i sidled av de största rutorna, alltså utan skuggor och smådelar. */
function centerOf(rects: DrawnRect[]): number {
  const widest = rects.reduce((widest, rect) => (rect.width > widest.width ? rect : widest))
  return widest.x + widest.width / 2
}

afterEach(() => vi.unstubAllGlobals())

describe('mancave', () => {
  it.each<[GarageItem, FurnitureGroup[]]>([
    ['sofa', [television, lounge]],
    ['speakers', [speakers]],
    ['arcade', [arcade]],
    ['pool', [poolTable]],
    ['desk', [computerDesk]],
    ['rack', [rack]],
  ])('leaves nothing behind when %s is turned off', (item, groups) => {
    const without = testLook({ has: (each) => each !== item })
    for (const group of groups) {
      expect(draw(group, testLook()).length).toBeGreaterThan(0)
      expect(draw(group, without)).toEqual([])
      expect(group.pools?.(without) ?? []).toEqual([])
    }
  })

  it('keeps only the plant when everything is turned off', () => {
    const empty = testLook({ has: () => false })
    expect(MANCAVE.filter((group) => draw(group, empty).length > 0)).toEqual([plant])
  })

  it('has the tv, the table and the sofa on the same centre line', () => {
    const look = testLook()
    expect(centerOf(draw(television, look, 151).filter(({ y }) => y < 60))).toBe(920)
    expect(centerOf(draw(lounge, look, 228).filter(({ color }) => color.startsWith('rgb(')))).toBe(920)
    expect(centerOf(draw(lounge, look, 308).filter(({ color }) => color.startsWith('rgb(')))).toBe(920)
  })
})

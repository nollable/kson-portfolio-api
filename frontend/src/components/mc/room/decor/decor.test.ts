import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEMES } from '../../../../site/theme'
import { recordingPen } from '../../../../test/recordingPen'
import { testLook, testMoment } from '../../../../test/testLook'
import { decorFor } from './decor'
import { decorations } from './decorations'

const NOW = testMoment(1)
const WARM = '#ffd98a'

/** Färgerna i slingan, för ett tema eller utan pynt. */
function garlandColors(theme: string | null): Set<string> {
  const { pen, rects } = recordingPen()
  decorations.glow?.(testLook({ decor: decorFor(theme) }))(pen, NOW)
  return new Set(rects.map(({ color }) => color))
}

afterEach(() => vi.unstubAllGlobals())

describe('decor', () => {
  it.each(THEMES)('has a garland and something on the floor for %s', (theme) => {
    const { pen, rects } = recordingPen()
    const decor = decorFor(theme)
    for (const thing of decorations.things?.(testLook({ decor })) ?? []) thing.draw(pen, NOW)
    expect(rects.length).toBeGreaterThan(0)
    expect(decor?.garland.every((color) => garlandColors(theme).has(color))).toBe(true)
  })

  it('has no file for a theme that does not exist', () => {
    const files = Object.keys(import.meta.glob('./themes/*.ts')).map((path) => path.slice('./themes/'.length, -3))
    expect(files.sort()).toEqual([...THEMES].sort())
  })

  it.each([null, 'a-future-theme'])('shows the room without decor when the theme is %s', (theme) => {
    const look = testLook({ decor: decorFor(theme) })
    expect(look.decor).toBeNull()
    expect(decorations.things?.(look)).toEqual([])
    expect(decorations.pools?.(look)).toEqual([])
  })

  it('hangs the warm lights in the mancave only when there is no decor', () => {
    expect(garlandColors(null)).toContain(WARM)
    expect(garlandColors('christmas')).not.toContain(WARM)
  })
})

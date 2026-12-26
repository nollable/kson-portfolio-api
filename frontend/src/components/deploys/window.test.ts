import { describe, expect, it } from 'vitest'
import { visibleRange } from './window'

describe('visibleRange', () => {
  it('shows every deploy when they all fit', () => {
    expect(visibleRange(900, 7, 8)).toEqual({ from: 0, to: 8 })
  })

  it('shows only as many columns as fit the width', () => {
    expect(visibleRange(152, 7, 8)).toEqual({ from: 5, to: 8 })
  })

  it('drops a column that is one pixel short', () => {
    expect(visibleRange(151, 7, 8)).toEqual({ from: 6, to: 8 })
  })

  it('centres the window on the selected deploy', () => {
    expect(visibleRange(152, 4, 8)).toEqual({ from: 3, to: 6 })
  })

  it('shows one deploy when not even one column fits', () => {
    expect(visibleRange(20, 2, 8)).toEqual({ from: 2, to: 3 })
  })
})

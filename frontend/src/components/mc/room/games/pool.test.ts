import { describe, expect, it } from 'vitest'
import { hitPool, isPoolRolling, rackedPool, rollPool, settledPool } from './pool'

describe('the pool table', () => {
  it('breaks the rack on the first click and sets it up again on the next', () => {
    const broken = settledPool(hitPool(rackedPool(), 0.4))
    const moved = broken.balls.filter(({ x, y }, i) => x !== rackedPool().balls[i].x || y !== rackedPool().balls[i].y)
    expect(moved.length).toBeGreaterThan(6)
    expect(hitPool(broken, 0)).toEqual(rackedPool())
  })

  it('ignores a click while the balls are rolling', () => {
    const rolling = rollPool(hitPool(rackedPool(), 0), 0.1)
    expect(isPoolRolling(rolling)).toBe(true)
    expect(hitPool(rolling, 0)).toBe(rolling)
  })

  it.each([-1, -0.3, 0, 0.7, 1])('keeps every ball on the table when the aim is %d', (aim) => {
    let pool = hitPool(rackedPool(), aim)
    let seconds = 0
    while (isPoolRolling(pool)) {
      pool = rollPool(pool, 1 / 30)
      seconds += 1 / 30
      expect(pool.balls.every(({ x, y }) => x >= 0 && x <= 126 && y >= 0 && y <= 43)).toBe(true)
    }
    expect(seconds).toBeLessThan(10)
  })
})

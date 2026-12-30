import { describe, expect, it } from 'vitest'
import { headlight } from './stage'

describe('the headlight', () => {
  const lamp = { x: 77, y: 17, w: 3, h: 4 }

  it('sits where the lamp is in the sprite, which stands on the floor', () => {
    expect(headlight(lamp, false)).toEqual({ lamp: 'M77 27h3v4h-3z', beam: 'M80 27L120 19V49L80 31z' })
  })

  it('follows the motorcycle up on the lift', () => {
    expect(headlight(lamp, true)).toEqual({ lamp: 'M77 18h3v4h-3z', beam: 'M80 18L120 10V40L80 22z' })
  })
})

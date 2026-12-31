import { describe, expect, it } from 'vitest'
import { isMoving, startAnimation, step, type Wanted, wantsHeadlight } from './animation'
import { lampInRoom, type RoomBike } from './bikes'
import { SOLD_SPOTS, SPOTS } from './measures'

const lamp = { x: 85, y: 17, w: 3, h: 5 }
// Bilden används inte här.
const sprite = { from: 0, to: 0 } as RoomBike['sprite']
const withLamp: RoomBike = { slug: 'with', sprite, lamp, wheels: null, place: SPOTS.LEFT_1 }
const withoutLamp: RoomBike = { slug: 'without', sprite, lamp: null, wheels: null, place: SPOTS.RIGHT_1 }
const bikes = [withLamp, withoutLamp]
const LIT: Wanted = { lampOn: true, highlighted: null, chosen: null, engineOn: false, musicOn: false, shots: 0 }
const DARK: Wanted = { ...LIT, lampOn: false }

/** Så som det är efter en sekund, i vanliga bildrutor. */
function afterASecond(wanted: Wanted, still = false) {
  let animation = startAnimation()
  for (let i = 0; i < 60; i++) animation = step(animation, wanted, bikes, 1 / 60, still)
  return animation
}

describe('the headlights', () => {
  it('are off while the lamp is on', () => {
    expect([...afterASecond(LIT).headlights]).toEqual([['with', 0], ['without', 0]])
  })

  it('are lit when the lamp is off, but a bike without a lamp stays dark', () => {
    expect([...afterASecond(DARK).headlights]).toEqual([['with', 1], ['without', 0]])
  })

  it('are lit on the bike you point at', () => {
    expect(wantsHeadlight(withLamp, { lampOn: true, highlighted: 'with', chosen: null })).toBe(true)
    expect(wantsHeadlight(withLamp, { lampOn: true, highlighted: 'without', chosen: null })).toBe(false)
    expect(wantsHeadlight(withoutLamp, { lampOn: true, highlighted: 'without', chosen: null })).toBe(false)
  })

  it('stay off on the sold ones when the lamp goes out, until you point at them', () => {
    const sold = { ...withLamp, place: SOLD_SPOTS[0] }
    expect(wantsHeadlight(sold, { lampOn: false, highlighted: null, chosen: null })).toBe(false)
    expect(wantsHeadlight(sold, { lampOn: false, highlighted: 'with', chosen: null })).toBe(true)
  })

  it('sit on the other side of a mirrored bike', () => {
    expect(lampInRoom(lamp, SPOTS.LEFT_1)).toEqual({ x: 115, y: 169, w: 3, h: 5 })
    expect(lampInRoom(lamp, SPOTS.RIGHT_1)).toEqual({ x: 598, y: 169, w: 3, h: 5 })
  })
})

describe('the bikes', () => {
  it('swap places at the same time when you choose another one', () => {
    const first = afterASecond({ ...LIT, chosen: 'with' })
    expect(first.rides.get('with')?.phase).toBe('out')
    const swapping = step(first, { ...LIT, chosen: 'without' }, bikes, 0.1, false)
    expect(swapping.rides.get('with')?.phase).toBe('returning')
    expect(swapping.rides.get('without')?.phase).toBe('leaving')
    expect(isMoving(swapping)).toBe(true)
  })

  it('have the light on while they are out, if they have one', () => {
    expect(wantsHeadlight(withLamp, { ...LIT, chosen: 'with' })).toBe(true)
    expect(wantsHeadlight(withoutLamp, { ...LIT, chosen: 'without' })).toBe(false)
  })
})

describe('the lamp', () => {
  it('fades in and out', () => {
    expect(afterASecond(LIT).power).toBe(1)
    expect(afterASecond(DARK).power).toBe(0)
    const fading = step(afterASecond(LIT), DARK, bikes, 0.05, false)
    expect(fading.power).toBeCloseTo(0.75)
    expect(isMoving(fading)).toBe(true)
  })

  it('flickers at most twice when the room opens', () => {
    let animation = startAnimation()
    let drops = 0
    for (let i = 0; i < 120; i++) {
      const next = step(animation, LIT, bikes, 1 / 60, false)
      if (next.power < animation.power) drops++
      animation = next
    }
    expect(drops).toBeLessThanOrEqual(2)
  })

  it('changes at once with prefers-reduced-motion, and time stands still', () => {
    const on = step(startAnimation(), LIT, bikes, 0, true)
    expect(on).toMatchObject({ power: 1, time: 0 })
    const off = step(on, DARK, bikes, 0, true)
    expect(off.power).toBe(0)
    expect(off.headlights.get('with')).toBe(1)
    expect(isMoving(off)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { CIRCUITS, fuseMessage, fuseReducer, hasPower, lightIsOn, START_STATE, type CircuitId, type FuseAction } from './fuses'

const key: FuseAction = { type: 'key' }
const start: FuseAction = { type: 'start' }
const fuse = (id: CircuitId): FuseAction => ({ type: 'fuse', id })
const after = (...actions: FuseAction[]) => actions.reduce(fuseReducer, START_STATE)
const powered = (state: typeof START_STATE) => CIRCUITS.filter(({ id }) => hasPower(state, id)).map(({ id }) => id)

describe('the key is off', () => {
  it('nothing happens on start', () => {
    const state = after(key, start)
    expect(state.running).toBe(false)
    expect(powered(state)).toEqual([])
    expect(lightIsOn(state)).toBe(false)
    expect(fuseMessage(state)).toBe('keyOff')
  })

  it('turning it off stops the engine', () => {
    const state = after(start, key)
    expect(state.running).toBe(false)
    expect(fuseMessage(state)).toBe('keyIsOff')
  })
})

describe('the ESP32 fuse is out', () => {
  it('every circuit is dead and the light is off', () => {
    const state = after(fuse('esp32'))
    expect(powered(state)).toEqual([])
    expect(lightIsOn(state)).toBe(false)
    expect(fuseMessage(state)).toBe('esp32Out')
  })

  it('a running engine dies', () => {
    const state = after(start, fuse('esp32'))
    expect(state.running).toBe(false)
    expect(fuseMessage(state)).toBe('died')
  })

  it('the engine does not start', () => {
    const state = after(fuse('esp32'), start)
    expect(state.running).toBe(false)
    expect(fuseMessage(state)).toBe('noEsp32')
  })
})

describe('the starter fuse is out', () => {
  it('start is completely silent', () => {
    const state = after(fuse('starter'), start)
    expect(state.running).toBe(false)
    expect(fuseMessage(state)).toBe('silent')
  })

  it('start is silent without the ignition fuse too', () => {
    expect(fuseMessage(after(fuse('ignition'), fuse('starter'), start))).toBe('silent')
  })

  it('a running engine keeps running', () => {
    expect(after(start, fuse('starter')).running).toBe(true)
  })
})

describe('the ignition fuse is out', () => {
  it('the engine turns over but does not start', () => {
    const state = after(fuse('ignition'), start)
    expect(state.running).toBe(false)
    expect(fuseMessage(state)).toBe('noSpark')
  })

  it('a running engine dies', () => {
    const state = after(start, fuse('ignition'))
    expect(state.running).toBe(false)
    expect(fuseMessage(state)).toBe('died')
  })
})

describe('the lights fuse is out', () => {
  it('the engine runs without light', () => {
    const state = after(fuse('lights'), start)
    expect(state.running).toBe(true)
    expect(lightIsOn(state)).toBe(false)
    expect(fuseMessage(state)).toBe('runningDark')
  })

  it('a running engine keeps running', () => {
    const state = after(start, fuse('lights'))
    expect(state.running).toBe(true)
    expect(lightIsOn(state)).toBe(false)
  })
})

describe('every fuse is in', () => {
  it('the engine runs and the light is on', () => {
    const state = after(start)
    expect(state.running).toBe(true)
    expect(lightIsOn(state)).toBe(true)
    expect(powered(state)).toEqual(CIRCUITS.map(({ id }) => id))
    expect(fuseMessage(state)).toBe('running')
  })

  it('a dead engine stays dead until it is started again', () => {
    const state = after(start, fuse('ignition'), fuse('ignition'))
    expect(state.running).toBe(false)
    expect(fuseMessage(state)).toBe('ready')
    expect(fuseReducer(state, start).running).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { newForm, problems, testedKey, toInput, withFound, withKind } from './machineFields'

const filled = { ...newForm(), address: '192.0.2.10', displayName: 'Testnod' }

describe('what is sent', () => {
  it('only needs an address and a name, the rest has standard values', () => {
    expect(problems(filled)).toEqual({})
    expect(toInput(filled)).toMatchObject({ port: 61208, kind: 'PI', tempWarn: 65, visible: true, roleEn: null, diskMount: null })
  })

  it('reads a comma from a Swedish number pad as a dot', () => {
    const form = { ...filled, address: ' 192,0,2,10 ' }
    expect(problems(form)).toEqual({})
    expect(toInput(form).address).toBe('192.0.2.10')
  })

  it('treats an empty port as the standard one', () => {
    expect(testedKey({ ...filled, port: '' })).toBe(testedKey(filled))
  })

  it('has the version only when a machine is updated', () => {
    expect(toInput(filled)).not.toHaveProperty('version')
    expect(toInput(filled, 3).version).toBe(3)
  })
})

describe('what is refused before it is sent', () => {
  it.each(['', 'pi.local', '192.0.2', '192.0.2.256', 'http://192.0.2.10', '192.0.2.010'])('the address "%s"', (address) => {
    expect(problems({ ...filled, address })).toEqual({ address: 'address' })
  })

  it.each(['80', '65536', 'abc', '2000.5'])('the port "%s"', (port) => {
    expect(problems({ ...filled, port })).toEqual({ port: 'port' })
  })

  it.each(['39', '101', 'warm'])('the temperature limit "%s"', (tempWarn) => {
    expect(problems({ ...filled, tempWarn })).toEqual({ tempWarn: 'tempWarn' })
  })

  it('a missing name', () => {
    expect(problems({ ...filled, displayName: '  ' })).toEqual({ displayName: 'displayName' })
  })
})

describe('choosing Laptop', () => {
  it('ticks "may sleep" and suggests 80 degrees for a new machine', () => {
    expect(withKind(filled, 'LAPTOP', true)).toMatchObject({ kind: 'LAPTOP', maySleep: true, tempWarn: '80' })
  })

  it('takes the suggestion back when another kind is chosen', () => {
    expect(withKind(withKind(filled, 'LAPTOP', true), 'SERVER', true)).toMatchObject({ maySleep: false, tempWarn: '65' })
  })

  it('keeps what was typed after the suggestion', () => {
    const typed = { ...withKind(filled, 'LAPTOP', true), tempWarn: '90' }
    expect(withKind(typed, 'PI', true).tempWarn).toBe('90')
  })

  it('changes only the kind of a saved machine', () => {
    expect(withKind(filled, 'LAPTOP', false)).toEqual({ ...filled, kind: 'LAPTOP' })
  })
})

describe('after a test', () => {
  const found = {
    error: null,
    metrics: { cpuPercent: 1, memPercent: 2, load1: 0, uptime: null, containersRunning: null },
    disks: [{ mount: '/data', sizeBytes: 1, usedPercent: 1 }, { mount: '/', sizeBytes: 1, usedPercent: 1 }],
    sensors: [{ label: 'cpu_thermal 0', tempC: 44 }],
  }

  it('picks the root disk and the first sensor when nothing is chosen', () => {
    expect(withFound(filled, found)).toMatchObject({ diskMount: '/', tempSensor: 'cpu_thermal 0' })
  })

  it('keeps what is already chosen', () => {
    expect(withFound({ ...filled, diskMount: '/data' }, found).diskMount).toBe('/data')
  })
})

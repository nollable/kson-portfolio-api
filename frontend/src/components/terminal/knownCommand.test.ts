import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installFakeDom } from '../../test/fakeDom'

let knownCommand: typeof import('./commands').knownCommand

beforeAll(async () => {
  installFakeDom()
  knownCommand = (await import('./commands')).knownCommand
})
afterAll(() => vi.unstubAllGlobals())

it('gives the name of a command, however it is typed', () => {
  expect(knownCommand(' WhoAmI ')).toBe('whoami')
})

it.each(['', 'my secret text', 'toString', 'ssh admin@kson.nu'])('gives nothing for anything else, so that it is never sent: %s', (input) => {
  expect(knownCommand(input)).toBeNull()
})

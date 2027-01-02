import { expect, it } from 'vitest'
import bikes from '../../../../tools/k-race/src/bikes.js?raw'
import tracks from '../../../../tools/k-race/src/tracks.js?raw'
import { raceBikeName, trackName } from './gameNames'

it.each([['tracks', tracks, trackName], ['bikes', bikes, raceBikeName]] as const)('has the same %s as the game', (_, source, nameOf) => {
  const inGame = [...source.matchAll(/\bid: '([^']+)', name: '([^']+)'/g)].map(([, id, name]) => [id, name])
  expect(inGame.length).toBeGreaterThan(5)
  expect(inGame.map(([id]) => [id, nameOf(id)])).toEqual(inGame)
})

it('shows the id of something the game no longer has', () => {
  expect(trackName('borttagen')).toBe('borttagen')
})

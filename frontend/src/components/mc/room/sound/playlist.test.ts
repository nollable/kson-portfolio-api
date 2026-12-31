import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SoundClip } from '../../../../api/types'
import { fakeAudio } from '../../../../test/fakeAudio'

const clip = (name: string): SoundClip => ({
  id: name, name, category: 'MUSIC', placement: 'SPEAKERS', audioUrl: `/${name}.mp3`, start: 0, startEnd: null, loopStart: 0, loopEnd: 8, volume: 1,
  rev: null, leave: null, credit: '', sourceUrl: '', version: 0,
})

describe('the playlist', () => {
  let audio: ReturnType<typeof fakeAudio>
  let missing: string[]
  let fetched: string[]
  let startPlaylist: typeof import('./playlist').startPlaylist

  beforeEach(async () => {
    vi.resetModules()
    vi.useFakeTimers()
    audio = fakeAudio()
    missing = []
    fetched = []
    vi.stubGlobal('fetch', async (url: string) => {
      fetched.push(url)
      return missing.includes(url) ? new Response(null, { status: 404 }) : new Response(new Uint8Array(4))
    })
    startPlaylist = (await import('./playlist')).startPlaylist
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)

  it('repeats a short loop for about a minute before the next one, and then begins again', async () => {
    const stop = startPlaylist([clip('a'), clip('b')])
    await wait(63_000)
    expect(fetched).toEqual(['/a.mp3'])
    await wait(2000)
    expect(fetched).toEqual(['/a.mp3', '/b.mp3'])
    expect(audio.playing()).toBe(1)
    await wait(64_000)
    expect(audio.started()).toBe(3)
    stop()
    await wait(200_000)
    expect([audio.started(), audio.playing()]).toEqual([3, 0])
  })

  it('never changes when there is only one', async () => {
    startPlaylist([clip('a')])
    await wait(300_000)
    expect(audio.started()).toBe(1)
  })

  it('skips a file that is missing', async () => {
    missing = ['/a.mp3']
    startPlaylist([clip('a'), clip('b')])
    await wait(10)
    expect(fetched).toEqual(['/a.mp3', '/b.mp3'])
    expect(audio.playing()).toBe(1)
  })

  it.each([[[]], [[clip('a'), clip('b')]]])('has the built in music when there is nothing else to play', async (clips) => {
    missing = ['/a.mp3', '/b.mp3']
    const stop = startPlaylist(clips)
    await wait(1000)
    const notes = audio.started()
    expect(notes).toBeGreaterThan(2)
    stop()
    await wait(1000)
    expect(audio.started()).toBe(notes)
  })
})

it('changes song where the loop begins again, and plays a long one once', async () => {
  const { turnSeconds } = await import('./playlist')
  expect(turnSeconds({ start: 0, loopStart: 4, loopEnd: 14 })).toBe(64)
  expect(turnSeconds({ start: 0, loopStart: 0, loopEnd: 180 })).toBe(180)
})

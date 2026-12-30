import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WeatherType } from '../../../../api/types'
import { recordingPen } from '../../../../test/recordingPen'
import { testLook, testMoment } from '../../../../test/testLook'
import type { Sky } from './window'
import { windowGroup } from './window'

/** Allt som ritas i fönstret, som en jämförbar text. */
function view(weather: WeatherType | null, sky: Sky = 'day', time = 3): string {
  const { pen, rects } = recordingPen()
  const look = testLook({ weather, sky })
  windowGroup.background?.(pen, look)
  for (const thing of windowGroup.things?.(look) ?? []) thing.draw(pen, testMoment(time))
  return JSON.stringify(rects)
}

afterEach(() => vi.unstubAllGlobals())

describe('the weather in the window', () => {
  it('looks different for every kind of weather', () => {
    const all: (WeatherType | null)[] = [null, 'CLEAR', 'CLOUDY', 'FOG', 'RAIN', 'THUNDER', 'SLEET', 'SNOW']
    expect(new Set(all.map((weather) => view(weather))).size).toBe(all.length)
  })

  it('shows only day or night when the weather is unknown', () => {
    expect(view(null, 'day', 3)).toBe(view(null, 'day', 9))
    expect(view(null, 'day')).not.toBe(view(null, 'night'))
  })

  it('has the sun by day and the moon by night when it is clear', () => {
    expect(view('CLEAR', 'day')).toContain('#ffe27a')
    expect(view('CLEAR', 'night')).not.toContain('#ffe27a')
    expect(view('CLEAR', 'night')).toContain('#eef2f8')
  })

  it.each<WeatherType>(['RAIN', 'SNOW'])('lets the %s fall', (weather) => {
    expect(view(weather, 'day', 1)).not.toBe(view(weather, 'day', 1.5))
  })
})

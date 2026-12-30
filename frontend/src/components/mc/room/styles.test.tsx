import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFakeDom, render } from '../../../test/fakeDom'
import { type StyleName, styleAt, useStyleName } from './styles'

// Solen går upp 08:47 och ner 14:55 i Stockholm den 1 januari 2026.
const BEFORE_SUNRISE = Date.parse('2026-01-01T07:40:00Z')
const AFTER_SUNRISE = Date.parse('2026-01-01T07:55:00Z')
const BEFORE_SUNSET = Date.parse('2026-01-01T13:45:00Z')
const AFTER_SUNSET = Date.parse('2026-01-01T14:05:00Z')

describe('styleAt', () => {
  it.each<[string, number, StyleName]>([
    ['before sunrise', BEFORE_SUNRISE, 'NEON'],
    ['after sunrise', AFTER_SUNRISE, 'KSON'],
    ['before sunset', BEFORE_SUNSET, 'KSON'],
    ['after sunset', AFTER_SUNSET, 'NEON'],
  ])('AUTO %s', (_, now, style) => {
    expect(styleAt('AUTO', now)).toBe(style)
  })

  it.each<StyleName>(['KSON', 'BRICK', 'NEON'])('%s is the same day and night', (style) => {
    expect(styleAt(style, BEFORE_SUNRISE)).toBe(style)
    expect(styleAt(style, AFTER_SUNRISE)).toBe(style)
  })
})

describe('useStyleName', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installFakeDom()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function Style() {
    return <p>{useStyleName('AUTO')}</p>
  }

  it.each([
    ['sunrise', BEFORE_SUNRISE, 'NEON', 'KSON'],
    ['sunset', BEFORE_SUNSET, 'KSON', 'NEON'],
  ])('changes by itself at %s while the page is open', async (_, start, before, after) => {
    vi.setSystemTime(start)
    // Fönstret skapades före de falska klockorna i installFakeDom, så hooken får dem här.
    Object.assign(window, { setInterval, clearInterval })
    const { page, unmount } = await render(<Style />)
    expect(page.textContent).toBe(before)
    await act(() => vi.advanceTimersByTimeAsync(20 * 60_000))
    expect(page.textContent).toBe(after)
    await unmount()
  })
})

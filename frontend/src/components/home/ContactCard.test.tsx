import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Translated } from '../../api/types'
import { click, installFakeDom, render } from '../../test/fakeDom'

vi.mock('./CvButton', () => ({ default: () => null }))
vi.mock('./ContactDialog', () => ({ default: () => null }))

const line = (sv: string): Translated => ({ sv, en: '' })

/** Kontaktkortet med de här replikerna. */
async function card(...lines: Translated[]) {
  const { setLists } = await import('../../site/lists')
  setLists({ lines })
  const ContactCard = (await import('./ContactCard')).default
  const { page, unmount } = await render(<ContactCard />)
  const byClass = (name: string) => page.find((element) => element.getAttribute('class') === name)
  return {
    unmount,
    bubble: () => byClass('contact-bubble').textContent,
    clickFigure: () => click(byClass('contact-avatar')),
    waitForText: () => act(() => vi.advanceTimersByTimeAsync(2000)),
  }
}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  installFakeDom()
  vi.stubGlobal('navigator', { userAgent: '', sendBeacon: () => true })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the speech bubble', () => {
  it.each([
    ['the only line', [line('Hej!')], 'Hej!'],
    ['the next line when it is the same', [line('Hej!'), line('Hej!')], 'Hej!'],
    ['the next line', [line('Hej!'), line('Hallå där!')], 'Hallå där!'],
  ])('writes %s after a click on the figure', async (_, lines, next) => {
    const { bubble, clickFigure, waitForText, unmount } = await card(...lines)
    await waitForText()
    expect(bubble()).toBe('Hej!')
    await clickFigure()
    expect(bubble()).toBe('')
    await waitForText()
    expect(bubble()).toBe(next)
    await unmount()
  })
})

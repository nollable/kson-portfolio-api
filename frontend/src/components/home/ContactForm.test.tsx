import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { IDLE_MOVES } from '../../site/moves'
import { installFakeDom, render, send } from '../../test/fakeDom'

// Fälten går inte att skriva i utan webbläsare. Här räknas ett tomt formulär som rätt ifyllt.
vi.mock('./contactValidation', async (original) => ({ ...(await original<object>()), validateContact: () => ({}) }))

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  vi.stubGlobal('navigator', { userAgent: '', sendBeacon: () => true })
  vi.stubGlobal('fetch', async (url: string) =>
    url.includes('/api/contact') ? new Response(null, { status: 202 }) : Response.json({ available: false }))
})

afterEach(() => vi.unstubAllGlobals())

it.each(IDLE_MOVES)('the figure that says thanks rests with %s when it is chosen', async (idle) => {
  const { setFigure } = await import('../../site/figure')
  setFigure({ idle })
  const ContactForm = (await import('./ContactForm')).default
  const { page, unmount } = await render(
    <QueryClientProvider client={new QueryClient()}><ContactForm directEmail="me@example.com" /></QueryClientProvider>,
  )
  const figures = () => page.all().map((element) => element.getAttribute('class')).filter((name) => name?.startsWith('figure '))
  expect(figures()).toEqual([])
  await send('submit', page.find((element) => element.tagName === 'FORM'))
  // Den vanliga och den som blinkar. De måste röra sig likadant.
  await vi.waitFor(() => expect(figures()).toEqual([`figure idle-${idle}`, `figure idle-${idle}`]))
  await unmount()
})

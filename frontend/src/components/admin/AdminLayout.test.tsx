import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { click, type FakeElement, installFakeDom, render, send } from '../../test/fakeDom'

// Sidornas kod hämtas i förväg. Här provas bara ramen.
for (const page of ['Home', 'Stats', 'Projects', 'Jobs', 'Job', 'Inbox', 'Site', 'Mc', 'McEdit', 'McSounds', 'Homelab', 'HomelabEdit']) {
  vi.doMock(`../../pages/Admin${page}Page`, () => ({ default: () => null }))
}

beforeEach(() => {
  installFakeDom()
  vi.stubGlobal('fetch', async () => Response.json([{ id: 1, read: false }, { id: 2, read: true }]))
})
afterEach(() => vi.unstubAllGlobals())

async function open(path: string) {
  await (await import('../../i18n')).default.changeLanguage('sv')
  const Layout = (await import('./AdminLayout')).default
  const router = createMemoryRouter([{ path: '/admin', element: <Layout />, children: [{ path: '*', element: <p>Sidan</p> }] }], { initialEntries: [path] })
  const { page } = await render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>)
  await act(() => new Promise((done) => setTimeout(done, 20)))
  const withClass = (name: string) => page.all().filter((element) => element.getAttribute('class')?.split(' ').includes(name))
  return { page, router, side: withClass('adm-side')[0], bottom: withClass('adm-bottom')[0], sheet: () => withClass('adm-sheet')[0] as FakeElement | undefined }
}

const links = (element: FakeElement) => element.all().filter((child) => child.tagName === 'A').map((child) => child.getAttribute('href'))
const more = (bottom: FakeElement) => bottom.find((element) => element.tagName === 'BUTTON' && element.textContent === 'Mer')

it('has every page in the side menu, and marks the one that is open', async () => {
  const { side, page } = await open('/admin/mc/sounds')
  expect(links(side)).toEqual(['/admin', '/admin/stats', '/admin/jobs', '/admin/inbox', '/admin/site', '/admin/projects', '/admin/mc', '/admin/homelab', '/'])
  expect(side.all().filter((element) => element.getAttribute('aria-current') === 'page').map((element) => element.getAttribute('href'))).toEqual(['/admin/mc'])
  expect(page.textContent).toContain('Sidan')
})

it('shows how many messages are unread', async () => {
  const { side } = await open('/admin/stats')
  expect(side.find((element) => element.getAttribute('aria-label') === '1 olästa').textContent).toBe('1')
})

it('has the rest of the pages under More on a phone', async () => {
  const { bottom, sheet } = await open('/admin/projects')
  expect(links(bottom)).toEqual(['/admin', '/admin/stats', '/admin/jobs', '/admin/inbox'])
  expect(more(bottom).getAttribute('class')).toContain('active')
  await click(more(bottom))
  expect(links(sheet()!)).toEqual(['/admin/site', '/admin/projects', '/admin/mc', '/admin/homelab', '/admin/homelab?tab=look', '/'])
  await send('keydown', more(bottom), { key: 'Escape' })
  expect(sheet()).toBeUndefined()
})

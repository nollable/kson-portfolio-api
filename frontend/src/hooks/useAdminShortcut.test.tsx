import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createWordListener } from './useAdminShortcut'

// i18n sätter språket på sidan när den laddas.
vi.hoisted(() => vi.stubGlobal('document', { documentElement: {}, querySelector: () => null }))

/** Vilka tangenter som gav träff. */
function hits(...keys: string[]): number[] {
  const listener = createWordListener('admin')
  return keys.flatMap((key, i) => (listener(key) ? [i] : []))
}

describe('the word', () => {
  it('is found when it is typed, also in capitals and after other letters', () => {
    expect(hits(...'admin')).toEqual([4])
    expect(hits('Shift', ...'ADMIN')).toEqual([5])
    expect(hits(...'aadmin')).toEqual([5])
  })

  it('must be typed in one go', () => {
    expect(hits(...'adm', 'Enter', ...'in')).toEqual([])
    expect(hits(...'ad min')).toEqual([])
  })

  it('has to be typed again for the next hit', () => {
    expect(hits(...'adminn')).toEqual([4])
    expect(hits(...'adminadmin')).toEqual([4, 9])
  })
})

describe('the dot in the title', () => {
  afterEach(() => vi.unstubAllGlobals())

  async function title(sv: string): Promise<string | undefined> {
    vi.resetModules()
    vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
    const { applySite } = await import('../site/site')
    applySite({ texts: { 'hero.title': { sv, en: '' } } })
    const Hero = (await import('../components/home/Hero')).default
    return /<h1>(.*)<\/h1>/.exec(renderToStaticMarkup(<Hero />))?.[1]
  }

  it('is a way to admin, without a role or a style of its own', async () => {
    expect(await title('Hej. Välkommen.')).toBe('Hej. Välkommen<span data-admin-dot="">.</span>')
  })

  it('is only there when the title ends with one', async () => {
    expect(await title('Hej. Välkommen!')).toBe('Hej. Välkommen!')
  })
})

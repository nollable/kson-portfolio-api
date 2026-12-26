import { describe, expect, it } from 'vitest'
import page from '../index.html?raw'
import css from './index.css?raw'

/** Kör skriptet i index.html som om sidan låg på adressen, och säger om admin är på väg in. */
function arrivesAt(pathname: string): boolean {
  const script = /<script>([\s\S]*?)<\/script>/.exec(page)?.[1] ?? ''
  const attributes = new Set<string>()
  const document = { documentElement: { setAttribute: (name: string) => attributes.add(name) } }
  new Function('location', 'document', script)({ pathname }, document)
  return attributes.has('data-arriving')
}

describe('the static page in index.html', () => {
  it('is marked as hidden in admin before it is drawn, and only there', () => {
    expect(['/admin', '/admin/site'].map(arrivesAt)).toEqual([true, true])
    expect(['/', '/projects/admin', '/administration'].map(arrivesAt)).toEqual([false, false, false])
    expect(page.indexOf('<script>')).toBeLessThan(page.indexOf('<div id="root">'))
  })

  it('is what the mark hides', () => {
    expect(page).toMatch(/<div id="root">[\s\S]*<main\s+class="static-page"/)
    expect(css).toMatch(/\[data-arriving\] \.static-page \{\s*display: none;/)
  })
})

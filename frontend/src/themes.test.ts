import { describe, expect, it } from 'vitest'
import { gaugeColor } from './components/homelab/gaugeMath'
import indexCss from './index.css?raw'
import main from './main.tsx?raw'
import { THEMES } from './site/theme'
import themesCss from './themes.css?raw'

type Variables = Record<string, string>

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/** Reglerna i en fil utan nästling: väljaren och det som står i den. */
const rules = (css: string) =>
  [...withoutComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selector: selector.trim(),
    declarations: body.split(';').map((line) => line.trim()).filter(Boolean).map((line) => {
      const [name, ...value] = line.split(':')
      return [name.trim(), value.join(':').trim()] as const
    }),
  }))

const root = rules(indexCss).find(({ selector }) => selector === ':root')?.declarations ?? []
const themes = rules(themesCss)
const variables = (theme: string): Variables => ({
  ...Object.fromEntries(root),
  ...Object.fromEntries(themes.find(({ selector }) => selector === `[data-theme='${theme}']`)?.declarations ?? []),
})

/** Luminans och kontrast enligt WCAG 2. */
function luminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Not a colour: ${hex}`)
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

const TEXTS = ['--text', '--text-2', '--text-3', '--muted', '--accent', '--accent-hover', '--ok', '--warn', '--danger', '--lan']
const TERMINAL = '#050805'

/** Texterna på varje bakgrund som sidan använder. */
const ON: Record<string, string[]> = {
  '--bg': TEXTS,
  '--surface': TEXTS,
  '--surface-2': TEXTS,
  '--surface-3': ['--text', '--text-2', '--text-3', '--muted', '--accent', '--accent-hover'],
  '--accent-bg': TEXTS,
  '--tag-bg': ['--text', '--text-3'],
  '--accent-dark': ['--accent'],
  '--accent': ['--bg', '--on-accent'],
  '--accent-hover': ['--bg', '--on-accent'],
  '--text': ['--bg'],
  '--warn': ['--bg'],
  '--danger': ['--bg'],
  '--lan': ['--bg'],
  [TERMINAL]: ['--text', '--muted', '--accent', '--accent-hover'],
}

describe('themes.css', () => {
  it('has every theme once', () => {
    const names = themes.map(({ selector }) => selector).filter((selector) => selector !== '[data-theme]')
    expect(names.sort()).toEqual(THEMES.map((name) => `[data-theme='${name}']`).sort())
  })

  it('only changes variables that the neutral theme has', () => {
    const known = root.map(([name]) => name).filter((name) => name.startsWith('--'))
    for (const { declarations } of themes) {
      for (const [name] of declarations) expect(known).toContain(name)
    }
  })

  it('leaves the colours that mean something alone', () => {
    const changed = themes.flatMap(({ declarations }) => declarations.map(([name]) => name))
    for (const name of ['--ok', '--warn', '--danger', '--lan']) expect(changed).not.toContain(name)
  })
})

describe('the green for what is up', () => {
  it('is a colour of its own', () => {
    expect(Object.fromEntries(root)['--ok']).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it.each(['.badge.live', '.st', '.pulse', '.uptime-bar.ok'])('is used by %s, not the accent of the theme', (name) => {
    const values = rules(indexCss).filter(({ selector }) => selector === name)
      .flatMap(({ declarations }) => declarations.map(([, value]) => value)).join(' ')
    expect(values).toContain('var(--ok)')
    expect(values).not.toContain('--accent')
  })

  it('is used by the gauges', () => {
    expect(gaugeColor(0)).toBe('var(--ok)')
  })
})

it('themes.css is loaded, after the standard colours', () => {
  const standard = main.indexOf("import './index.css'")
  expect(standard).toBeGreaterThan(-1)
  expect(main.indexOf("import './themes.css'")).toBeGreaterThan(standard)
})

describe('the contrast between text and background', () => {
  it.each(['neutral', ...THEMES])('is at least 4.5:1 in %s', (theme) => {
    const colours = variables(theme)
    const tooLow = Object.entries(ON).flatMap(([background, texts]) => texts
      .map((text) => ({ pair: `${text} on ${background}`, ratio: contrast(colours[text], colours[background] ?? background) }))
      .filter(({ ratio }) => ratio < 4.5))
    expect(tooLow).toEqual([])
  })

  // En färg som står direkt i regeln följer inte temat och syns inte i testet ovan.
  it('has no text colour outside the variables', () => {
    const fixed = rules(indexCss).flatMap(({ declarations }) => declarations)
      .filter(([name, value]) => name === 'color' && !/^(var\(--[a-z0-9-]+\)|inherit|currentColor)$/.test(value))
    expect(fixed).toEqual([])
  })
})

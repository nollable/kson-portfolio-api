import { describe, expect, it } from 'vitest'
import indexCss from '../../index.css?raw'
import decorCss from './Decor.css?raw'
import { BATS } from './halloweenArt'
import { FLAMES_LEFT, FLAMES_RIGHT } from './luciaArt'
import themesCss from './Themes.css?raw'

const css = `${decorCss}\n${themesCss}`.replace(/\/\*[\s\S]*?\*\//g, '')
const still = themesCss.slice(themesCss.lastIndexOf('@media (prefers-reduced-motion: reduce)'))

/** Det som står i regeln med precis den väljaren. */
function rule(file: string, selector: string): string {
  const found = file.split(`\n${selector} {`)[1]
  if (!found) throw new Error(`No rule for ${selector}`)
  return found.slice(0, found.indexOf('}'))
}

describe('the layers', () => {
  // Hur det ser ut kontrolleras i en riktig webbläsare. Här fångas att någon tar bort lagret eller lyfter pyntet.
  it('have the bubble of the robot in front of the decorations', () => {
    expect(rule(indexCss, '.kbot')).toContain('z-index: 1;')
    expect([...css.matchAll(/z-index: ([^;]+);/g)].map(([, layer]) => layer)).toEqual(['-1'])
  })

  it.each(['.decor-lane', '.snow', '.snow-side', '.decor-snow'])('never let anything stick out of %s', (box) => {
    expect(rule(decorCss, box)).toContain('overflow: hidden;')
  })
})

describe('the bats', () => {
  it('hang apart, inside the lane, with reduced motion', () => {
    expect(still).toContain('.bat { left: var(--rest); }')
    const places = BATS.map(({ rest }) => parseFloat(rest))
    // 15 pixlar i skala 2 är 30 px, alltså knappt 10 % av en skärm på 320 px.
    expect(Math.min(...places)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...places)).toBeLessThanOrEqual(75)
    for (let i = 1; i < places.length; i++) expect(places[i] - places[i - 1]).toBeGreaterThan(10)
  })
})

describe('the candles', () => {
  it('always have exactly one of the two flames lit', () => {
    expect(FLAMES_LEFT.image).not.toBe(FLAMES_RIGHT.image)
    expect(rule(css, '.frame-a,\n.frame-b')).toContain('animation: frames var(--beat, 1s) steps(1) infinite;')
    expect(css).toMatch(/\}\s*\.frame-b \{\s*animation-delay: calc\(var\(--beat, 1s\) \/ -2\);/)
    expect(css).toMatch(/@keyframes frames \{\s*50% \{ opacity: 0; \}\s*\}/)
    expect(still).toMatch(/\.frame-b,[^{}]*\{\s*display: none;/)
  })
})

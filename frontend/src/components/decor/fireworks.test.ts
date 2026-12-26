import { expect, it } from 'vitest'
import { BIG_FIREWORKS, CYCLE_S, FIREWORKS } from './fireworks'
import css from './Themes.css?raw'

it('never flashes more than three times in a second, also where the cycle starts again', () => {
  const starts = [...FIREWORKS, ...BIG_FIREWORKS].map(({ start }) => start)
  const twoCycles = [...starts, ...starts.map((start) => start + CYCLE_S)]
  for (const from of twoCycles) {
    expect(twoCycles.filter((at) => at >= from && at <= from + 1).length).toBeLessThanOrEqual(3)
  }
})

it('every rocket goes off once per cycle, and fades out instead of blinking', () => {
  expect(css).toMatch(/\.firework \* \{\s*animation: var\(--cycle\) steps\(1\) calc\(var\(--start\) - var\(--cycle\)\) infinite;/)
  const large = /@keyframes firework-large \{([\s\S]*?)\n\}/.exec(css)![1]
  const steps = [...large.matchAll(/(\d+)%[^{]*\{ opacity: ([\d.]+); \}/g)].map(([, at, opacity]) => [Number(at), Number(opacity)])
  const shown = steps.filter(([, opacity]) => opacity > 0).sort(([a], [b]) => a - b).map(([, opacity]) => opacity)
  expect(shown).toEqual([1, 0.6, 0.25])
})

it('only shows the finished burst with reduced motion', () => {
  const still = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'))
  for (const name of ['frame-b', 'firework-rocket', 'firework-small', 'firework-middle']) expect(still).toContain(`.${name}`)
  expect(still).not.toContain('.firework-large')
})

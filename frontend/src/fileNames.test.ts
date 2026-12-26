import { expect, it } from 'vitest'

// Windows skiljer inte på stora och små bokstäver. Där hämtar './Pixels' filen pixels.ts när Pixels.tsx ligger bredvid,
// och då startar inte sidan. På Linux, alltså i CI, märks det inte.
it('no two modules have names that are the same on Windows', () => {
  const files = Object.keys(import.meta.glob('./**/*.{ts,tsx}'))
  const names = files.map((file) => file.replace(/\.tsx?$/, '').toLowerCase())
  expect(files.length).toBeGreaterThan(100)
  expect(files.filter((_, i) => names.indexOf(names[i]) !== names.lastIndexOf(names[i]))).toEqual([])
})

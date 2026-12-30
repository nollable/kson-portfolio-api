import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fit, PhotoError, toWebp } from './toWebp'

const original = new Blob(['GPS'], { type: 'image/jpeg' })
const close = vi.fn()
const drawImage = vi.fn()
const canvas = { width: 0, height: 0, getContext: () => ({ drawImage }), toBlob: vi.fn() }

/** Webbläsarens svar när canvasen ska bli en fil. */
const canvasGives = (blob: Blob | null) => canvas.toBlob.mockImplementation((done: (blob: Blob | null) => void) => done(blob))
const problemOf = (work: Promise<unknown>) =>
  work.then(() => 'none', (e: unknown) => (e instanceof PhotoError ? e.problem : 'other'))

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('document', { createElement: () => canvas })
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 4000, height: 3000, close })))
})

afterEach(() => vi.unstubAllGlobals())

describe('fit', () => {
  it('makes the longest side at most 2000 pixels, whichever it is', () => {
    expect(fit(4000, 3000)).toEqual({ width: 2000, height: 1500 })
    expect(fit(3000, 4000)).toEqual({ width: 1500, height: 2000 })
  })

  it('never enlarges a small photo', () => {
    expect(fit(800, 600)).toEqual({ width: 800, height: 600 })
  })

  it('never makes a side disappear', () => {
    expect(fit(10000, 2)).toEqual({ width: 2000, height: 1 })
  })
})

describe('toWebp', () => {
  it('draws the photo again as WebP, smaller, turned the right way and with quality 0.85', async () => {
    const webp = new Blob(['pixels'], { type: 'image/webp' })
    canvasGives(webp)
    expect(await toWebp(original)).toBe(webp)
    expect(createImageBitmap).toHaveBeenCalledWith(original, { imageOrientation: 'from-image' })
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2000, 1500)
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.anything(), 'image/webp', 0.85)
    expect(close).toHaveBeenCalled()
  })

  it('refuses the PNG that a browser without WebP gives instead', async () => {
    canvasGives(new Blob(['png'], { type: 'image/png' }))
    expect(await problemOf(toWebp(original))).toBe('noWebp')
  })

  it('refuses when the browser gives no file at all', async () => {
    canvasGives(null)
    expect(await problemOf(toWebp(original))).toBe('noWebp')
  })

  it('says when the browser cannot open the image', async () => {
    vi.stubGlobal('createImageBitmap', async () => { throw new Error('decode') })
    expect(await problemOf(toWebp(original))).toBe('unreadable')
  })
})

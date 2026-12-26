import { describe, expect, it } from 'vitest'
import { pixelArt, pixelTile } from './pixels'

describe('pixelArt', () => {
  it('draws pixels in a row as one box, with one path per colour', () => {
    expect(pixelArt(['.rr', 'g.r'], { r: '#f00', g: '#0f0' })).toEqual({
      width: 3,
      height: 2,
      paths: [{ color: '#f00', d: 'M1 0h2v1h-2zM2 1h1v1h-1z' }, { color: '#0f0', d: 'M0 1h1v1h-1z' }],
    })
  })

  it('leaves out colours that are not used', () => {
    expect(pixelArt(['r'], { r: '#f00', g: '#0f0' }).paths).toHaveLength(1)
  })

  it('says which row has the wrong length', () => {
    expect(() => pixelArt(['rr', 'r'], { r: '#f00' })).toThrow('Row 1 is 1 wide, not 2')
  })
})

describe('pixelTile', () => {
  it('is an image that can be repeated, with every piece in its place', () => {
    const dot = pixelArt(['r'], { r: '#f00' })
    const { width, height, image } = pixelTile(8, 4, [{ art: dot, x: 1, y: 2 }, { art: dot, x: 5, y: 0 }], 3)
    expect([width, height]).toEqual([8, 4])
    const svg = decodeURIComponent(/^url\("data:image\/svg\+xml,([^"]*)"\)$/.exec(image)![1])
    expect(svg).toContain('width="24" height="12" viewBox="0 0 8 4"')
    expect(svg).toContain('<g transform="translate(1 2)"><path fill="#f00" d="M0 0h1v1h-1z"/></g>')
    expect(svg).toContain('translate(5 0)')
  })
})

import { describe, expect, it } from 'vitest'
import { pixelArt } from './pixels'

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

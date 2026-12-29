import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CLOTHES, type Outfit, type Slot, SLOTS } from '../../site/clothes'
import { clothesImage, type Pose } from '../../site/clothesImages'
import { IDLE_MOVES } from '../../site/moves'
import Figure from './Figure'
import css from './Figure.css?raw'

const POSES: Pose[] = ['arms', 'thumbs']
const garments = SLOTS.flatMap((slot) => CLOTHES[slot].map((garment): [Slot, string] => [slot, garment]))

const images = (outfit: Outfit, pose: Pose = 'arms') =>
  [...renderToStaticMarkup(<Figure pose={pose} outfit={outfit} size={192} alt="Andreas" />).matchAll(/src="[^"]*\/([^"/]+)\.png/g)].map((m) => m[1])

describe('the figure', () => {
  it.each(garments)('has an image for %s %s in both poses', (slot, garment) => {
    for (const pose of POSES) expect(clothesImage(slot, garment, pose)).toContain(`${slot}-${garment}`)
  })

  it('has no image that cannot be chosen', () => {
    const all = Object.values(import.meta.glob<string>('../../assets/clothes/*.png', { eager: true, import: 'default', query: '?no-inline' }))
    const used = new Set(garments.flatMap(([slot, garment]) => POSES.map((pose) => clothesImage(slot, garment, pose))))
    expect(all).toHaveLength(75)
    expect(all.filter((image) => !used.has(image))).toEqual([])
  })

  it('draws the body first and the extra last', () => {
    const outfit: Outfit = { extra: 'parrot', head: 'beanie', eyes: 'sunglasses', neck: 'scarf', body: 'raincoat' }
    expect(images(outfit).slice(0, 6)).toEqual([
      'me-arms', 'body-raincoat-arms', 'neck-scarf-arms', 'eyes-sunglasses-arms', 'head-beanie', 'extra-parrot-arms',
    ])
  })

  it('only loads the clothes that are worn', () => {
    expect(images({ head: 'cap' })).toEqual(['me-arms', 'head-cap', 'head-cap'])
    expect(images({}, 'thumbs')).toEqual(['me-thumbs'])
  })
})

describe('a hat that is taller than the figure', () => {
  const html = (outfit: Outfit) => renderToStaticMarkup(<Figure pose="arms" outfit={outfit} size={192} alt="" />)

  it('sticks up above the figure, which makes room for it', () => {
    expect(html({ head: 'party-hat' })).toMatch(/margin-top:30px.*head-party-hat[^>]*height="222"[^>]*top:-30px/)
  })

  it('is the only thing that takes extra room', () => {
    expect(html({ head: 'cap' })).not.toMatch(/margin-top|top:/)
  })
})

describe('the movements at rest', () => {
  it.each(IDLE_MOVES)('%s has a rule in the CSS', (move) => {
    const animation = new RegExp(`\\.idle-${move} \\{\\s*--idle: ([\\w-]+)`).exec(css)?.[1]
    expect(animation).toBe(move === 'still' ? 'none' : `figure-${move}`)
    if (move !== 'still') expect(css).toContain(`@keyframes ${animation} {`)
  })

  it('are turned off for those who prefer reduced motion', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.figure \{\s*animation: none !important;/)
  })
})

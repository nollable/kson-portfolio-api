import { useEffect, useState } from 'react'
import type { Lamp, Wheels } from '../../../api/types'
import { type BikeSprite, createBikeSprite } from './thick'

export interface SpriteSource {
  url: string
  wheels: Wheels | null
  lamp: Lamp | null
  /** Bilden med djupet för varje del. null: det gissas. */
  depth: string | null
}

/** Bilderna på urlen. En som inte gick att hämta saknas. */
export type Sprites = ReadonlyMap<string, BikeSprite>

async function fetchImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

async function load({ url, wheels, lamp, depth }: SpriteSource): Promise<[string, BikeSprite] | null> {
  try {
    const [image, drawn] = await Promise.all([fetchImage(url), depth === null ? null : fetchImage(depth).catch(() => null)])
    const sprite = createBikeSprite(image, { wheels, lamp, depth: drawn })
    return sprite && [url, sprite]
  } catch {
    // Hojen finns ändå kvar som länk i rummet och i listan.
    return null
  }
}

/** Hämtar pixelbilderna och ger dem djup. Tom tills alla är klara, så att hojarna dyker upp samtidigt. */
export function useSprites(sources: SpriteSource[]): Sprites {
  const [sprites, setSprites] = useState<Sprites>(new Map())
  useEffect(() => {
    let stale = false
    void Promise.all(sources.map(load)).then((loaded) => {
      if (!stale) setSprites(new Map(loaded.filter((entry) => entry !== null)))
    })
    return () => { stale = true }
  }, [sources])
  return sprites
}

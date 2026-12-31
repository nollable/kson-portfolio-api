import { useEffect, useMemo, useState } from 'react'
import type { GarageSpot, MotorcycleCard, Sprite } from '../../../../api/types'
import { SPRITE } from '../../garage/stage'
import { createLayer } from '../pen'
import { GOLD } from '../panel/selection'
import { depthUrl } from '../thick'

/** GS 550:an från 1978, så som den ligger bland de färdiga pixelbilderna. */
const SOURCE: Sprite = {
  imageUrl: '/sprites/mc/suzuki-gs-550-1978.png',
  lamp: { x: 82, y: 16, w: 3, h: 6 },
  wheels: { rearX: 22, rearY: 50, frontX: 90, frontY: 50, radius: 9 },
}

export const GOLD_DEPTH = depthUrl(SOURCE.imageUrl)

/** Färgar pixlarna i guld efter hur ljusa de är. Det genomskinliga förblir genomskinligt. */
export function gild(pixels: Uint8ClampedArray): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const light = Math.min(1, ((pixels[i] * 0.4 + pixels[i + 1] * 0.4 + pixels[i + 2] * 0.2) / 255) * 1.5 + 0.12)
    pixels[i] = 255 * Math.min(1, light * 1.25)
    pixels[i + 1] = 215 * light
    pixels[i + 2] = 90 * light * light
  }
}

async function goldenImage(): Promise<string | null> {
  try {
    const image = new Image()
    image.src = SOURCE.imageUrl
    await image.decode()
    const layer = createLayer(SPRITE.width, SPRITE.height)
    if (!layer) return null
    layer.drawImage(image, 0, 0)
    const data = layer.getImageData(0, 0, SPRITE.width, SPRITE.height)
    gild(data.data)
    layer.putImageData(data, 0, 0)
    return layer.canvas.toDataURL()
  } catch {
    return null
  }
}

/** Hojen som bara finns i den här webbläsaren. null tills den är vunnen och målad. */
export function useGoldenBike(won: boolean, spot: GarageSpot | null, name: string): MotorcycleCard | null {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!won) return
    let stale = false
    void goldenImage().then((url) => { if (!stale) setImageUrl(url) })
    return () => { stale = true }
  }, [won])
  return useMemo(() => (won && imageUrl ? {
    slug: GOLD, name, modelYear: null, summary: '', summaryEn: '', status: 'DONE', acquiredYear: null, soldYear: null,
    garageSpot: spot, engineSound: 'FOUR', engineRecording: null, fallbackShape: 'NAKED', sprite: { ...SOURCE, imageUrl },
  } : null), [won, imageUrl, spot, name])
}

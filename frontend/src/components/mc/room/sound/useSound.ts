import { useEffect, useState } from 'react'
import type { MotorcycleCard } from '../../../../api/types'
import { startEngine } from './engine'
import { startMusic } from './music'

/** Kör stop när fliken göms, så att inget låter när man har gått därifrån. */
function useStopWhenHidden(playing: boolean, stop: () => void): void {
  useEffect(() => {
    if (!playing) return
    const update = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [playing, stop])
}

export interface Sound {
  playing: boolean
  toggle: () => void
}

/** Musiken i mancaven. Den tystnar när man lämnar sidan. */
export function useMusic(): Sound {
  const [playing, setPlaying] = useState(false)
  useEffect(() => (playing ? startMusic() : undefined), [playing])
  const [stop] = useState(() => () => setPlaying(false))
  useStopWhenHidden(playing, stop)
  return { playing, toggle: () => setPlaying(!playing) }
}

/** Motorn i hojen som är vald. Den stannar när man stänger eller väljer något annat. */
export function useEngine(bike: MotorcycleCard | null): Sound {
  const [started, setStarted] = useState<string | null>(null)
  const slug = bike?.slug ?? null
  // Annars skulle motorn gå igång av sig själv nästa gång hojen väljs.
  if (started !== null && started !== slug) setStarted(null)
  const sound = bike?.engineSound ?? 'NONE'
  const playing = started !== null && started === slug && sound !== 'NONE'
  useEffect(() => (playing ? startEngine(sound) : undefined), [playing, sound])
  const [stop] = useState(() => () => setStarted(null))
  useStopWhenHidden(playing, stop)
  return { playing, toggle: () => setStarted(playing ? null : slug) }
}

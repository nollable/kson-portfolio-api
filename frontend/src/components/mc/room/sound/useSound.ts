import { useEffect, useRef, useState } from 'react'
import type { MotorcycleCard, SoundClip } from '../../../../api/types'
import { startClip } from './clip'
import type { RunningEngine } from './engine'
import { startPlaylist } from './playlist'
import { canStart, startBike } from './startBike'

/** Kör stop när fliken göms, så att inget låter när man har gått därifrån. */
export function useStopWhenHidden(playing: boolean, stop: () => void): void {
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

/** Något som går att sätta på och stänga av. Det tystnar när man lämnar sidan. start ger det som stänger av. */
function useSwitch(clips: SoundClip[], start: (clips: SoundClip[]) => () => void): Sound {
  const [playing, setPlaying] = useState(false)
  useEffect(() => (playing ? start(clips) : undefined), [playing, clips, start])
  const [stop] = useState(() => () => setPlaying(false))
  useStopWhenHidden(playing, stop)
  return { playing, toggle: () => setPlaying(!playing) }
}

/** Musiken i mancaven. */
export const useMusic = (clips: SoundClip[]): Sound => useSwitch(clips, startPlaylist)

function startAll(clips: SoundClip[]): () => void {
  const running = clips.map((clip) => startClip(clip, { onError: () => {} }))
  return () => running.forEach(({ stop }) => stop())
}

/** Miljöljuden, alla på en gång. */
export const useAmbience = (clips: SoundClip[]): Sound => useSwitch(clips, startAll)

export interface Engine extends Sound {
  /** Ett gaspådrag. Är motorn av händer inget. */
  rev: () => void
}

/** Motorn i hojen som är vald. Den stannar när man stänger eller väljer något annat. */
export function useEngine(bike: MotorcycleCard | null): Engine {
  const [started, setStarted] = useState<string | null>(null)
  const slug = bike?.slug ?? null
  // Annars skulle motorn gå igång av sig själv nästa gång hojen väljs.
  if (started !== null && started !== slug) setStarted(null)
  const engineSound = bike?.engineSound ?? 'NONE'
  const engineRecording = bike?.engineRecording ?? null
  const playing = started !== null && started === slug && canStart({ engineSound, engineRecording })
  const running = useRef<RunningEngine | null>(null)
  useEffect(() => {
    if (!playing) return
    const engine = startBike({ engineSound, engineRecording })
    running.current = engine
    return () => {
      running.current = null
      engine.stop()
    }
  }, [playing, engineSound, engineRecording])
  const [stop] = useState(() => () => setStarted(null))
  useStopWhenHidden(playing, stop)
  return { playing, toggle: () => setStarted(playing ? null : slug), rev: () => running.current?.rev() }
}

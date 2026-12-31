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

/**
 * Motorn i hojen som är vald. Stänger man panelen med motorn igång åker hojen iväg, om det finns ett ljud för det.
 * Stänger man av den, eller lämnar sidan, tystnar den direkt.
 */
export function useEngine(bike: MotorcycleCard | null): Engine {
  const [started, setStarted] = useState<string | null>(null)
  const slug = bike?.slug ?? null
  // Annars skulle motorn gå igång av sig själv nästa gång hojen väljs.
  if (started !== null && started !== slug) setStarted(null)
  const engineSound = bike?.engineSound ?? 'NONE'
  const engineRecording = bike?.engineRecording ?? null
  const playing = started !== null && started === slug && canStart({ engineSound, engineRecording })
  const running = useRef<RunningEngine | null>(null)
  /** Den som åker iväg låter en stund efter att panelen har stängts. */
  const leaving = useRef<RunningEngine | null>(null)
  const quiet = useRef(false)
  // Före motorns egen effekt, för den som städas först får bestämma hur det slutar.
  useEffect(() => {
    quiet.current = false
    const hush = () => { if (document.hidden) leaving.current?.stop() }
    document.addEventListener('visibilitychange', hush)
    return () => {
      quiet.current = true
      leaving.current?.stop()
      document.removeEventListener('visibilitychange', hush)
    }
  }, [])
  useEffect(() => {
    if (!playing) return
    leaving.current?.stop()
    const engine = startBike({ engineSound, engineRecording })
    running.current = engine
    return () => {
      running.current = null
      if (quiet.current) {
        engine.stop()
      } else {
        leaving.current = engine
        engine.leave()
      }
      quiet.current = false
    }
  }, [playing, engineSound, engineRecording])
  // Inspelningen kan vara stor, så den hämtas redan medan hojen rullar ut.
  const audioUrl = engineRecording?.audioUrl
  useEffect(() => {
    if (audioUrl) void fetch(audioUrl).catch(() => {})
  }, [audioUrl])
  const [stop] = useState(() => () => {
    if (running.current) quiet.current = true
    setStarted(null)
  })
  useStopWhenHidden(playing, stop)
  return { playing, toggle: () => (playing ? stop() : setStarted(slug)), rev: () => running.current?.rev() }
}

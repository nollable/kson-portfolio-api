import { useEffect, useRef, useState } from 'react'
import type { SoundClip } from '../../../../api/types'
import { type RunningClip, startClip, startSeconds } from '../../../mc/room/sound/clip'
import { useStopWhenHidden } from '../../../mc/room/sound/useSound'
import type { PartName } from './parts'

type Options = Pick<NonNullable<Parameters<typeof startClip>[1]>, 'from' | 'file' | 'once'> & {
  /** Namn på det som låter, när det finns flera knappar. */
  what?: string
}

/** Så länge väntar en omstart medan man drar, så att den inte sker för varje pixel. */
const REFRESH_MS = 250
/** Så länge hörs tomgången mellan delarna när man provkör. */
const IDLE_S = 2.5

/** Spelar ett ljud precis som det låter i garaget. Det tystnar när man lämnar sidan. */
export function useListen() {
  const running = useRef<RunningClip | null>(null)
  const waiting = useRef<number | undefined>(undefined)
  const steps = useRef<number[]>([])
  /** Det som låter, eller null. */
  const [what, setWhat] = useState<string | null>(null)
  /** Delen som hörs när man provkör. */
  const [stage, setStage] = useState<PartName | null>(null)
  const [actions] = useState(() => {
    const quiet = () => {
      window.clearTimeout(waiting.current)
      steps.current.forEach((step) => window.clearTimeout(step))
      steps.current = []
      running.current?.stop()
      running.current = null
    }
    const stop = () => {
      quiet()
      setWhat(null)
      setStage(null)
    }
    return {
      stop,
      play: (clip: SoundClip, { what: name = 'all', ...options }: Options = {}) => {
        quiet()
        setStage(null)
        running.current = startClip(clip, { ...options, onEnd: stop, onError: stop })
        setWhat(name)
      },
      /** Hela motorn: start, tomgång, varva och åk iväg, med de delar som finns. */
      drive: (clip: SoundClip, file?: AudioBuffer) => {
        quiet()
        const begin = () => {
          let at = Math.max(0, startSeconds(clip))
          const then = (seconds: number, step: () => void) => steps.current.push(window.setTimeout(step, seconds * 1000))
          setStage(at > 0 ? 'START' : 'IDLE')
          if (at > 0) then(at, () => setStage('IDLE'))
          at += IDLE_S
          if (clip.rev) {
            then(at, () => { running.current?.rev(); setStage('REV') })
            at += clip.rev.end - clip.rev.start
            then(at, () => setStage('IDLE'))
            at += IDLE_S
          }
          if (clip.leave) then(at, () => { running.current?.leave(); setStage('LEAVE') })
          else then(at, stop)
        }
        running.current = startClip(clip, { file, onStart: begin, onEnd: stop, onError: stop })
        setWhat('drive')
      },
      /** Börjar om med det som är ändrat, om något låter. Annars händer inget. */
      refresh: (again: () => void) => {
        if (!running.current) return
        window.clearTimeout(waiting.current)
        waiting.current = window.setTimeout(again, REFRESH_MS)
      },
      setVolume: (volume: number) => running.current?.setVolume(volume),
      position: () => running.current?.position() ?? null,
    }
  })
  const playing = what !== null
  useStopWhenHidden(playing, actions.stop)
  useEffect(() => () => {
    window.clearTimeout(waiting.current)
    steps.current.forEach((step) => window.clearTimeout(step))
    running.current?.stop()
  }, [])
  return { ...actions, playing, what, stage }
}

export type Listen = ReturnType<typeof useListen>

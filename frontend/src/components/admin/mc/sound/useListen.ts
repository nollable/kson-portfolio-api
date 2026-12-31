import { useEffect, useRef, useState } from 'react'
import type { SoundClip } from '../../../../api/types'
import { type RunningClip, startClip } from '../../../mc/room/sound/clip'
import { useStopWhenHidden } from '../../../mc/room/sound/useSound'

type Options = Pick<NonNullable<Parameters<typeof startClip>[1]>, 'from' | 'file' | 'once'>

/** Spelar ett ljud precis som det låter i garaget. Det tystnar när man lämnar sidan. */
export function useListen() {
  const running = useRef<RunningClip | null>(null)
  const [playing, setPlaying] = useState(false)
  const [actions] = useState(() => {
    const stop = () => {
      running.current?.stop()
      running.current = null
      setPlaying(false)
    }
    return {
      stop,
      play: (clip: SoundClip, options: Options = {}) => {
        stop()
        running.current = startClip(clip, { ...options, onEnd: stop, onError: stop })
        setPlaying(true)
      },
      rev: () => running.current?.rev(),
      setVolume: (volume: number) => running.current?.setVolume(volume),
      position: () => running.current?.position() ?? null,
    }
  })
  useStopWhenHidden(playing, actions.stop)
  useEffect(() => () => running.current?.stop(), [])
  return { ...actions, playing }
}

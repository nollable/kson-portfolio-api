import { useEffect, useRef, useState } from 'react'
import type { EngineRecording } from '../../../../api/types'
import { type RunningRecording, startRecording } from '../../../mc/room/sound/recording'
import { useStopWhenHidden } from '../../../mc/room/sound/useSound'

/** Spelar ett ljud precis som det låter i garaget. Det tystnar när man lämnar sidan. */
export function useListen() {
  const running = useRef<RunningRecording | null>(null)
  const [playing, setPlaying] = useState(false)
  const [actions] = useState(() => {
    const stop = () => {
      running.current?.stop()
      running.current = null
      setPlaying(false)
    }
    return {
      stop,
      play: (recording: EngineRecording, from?: number) => {
        stop()
        running.current = startRecording(recording, { from })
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

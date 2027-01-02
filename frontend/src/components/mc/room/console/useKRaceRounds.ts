import { type RefObject, useEffect } from 'react'
import { useRoundLog } from '../../../../hooks/useRoundLog'

/** Det K-race berättar för sidan, se report i tools/k-race/src/game.js. seconds är hela loppets tid hittills. */
export type KRaceReport =
  | { game: 'k-race'; event: 'start'; track: string; bike: string }
  | { game: 'k-race'; event: 'time' | 'finish' | 'quit'; seconds: number }

const isReport = (data: unknown): data is KRaceReport =>
  typeof data === 'object' && data !== null && 'game' in data && data.game === 'k-race' && 'event' in data

/** Räknar loppen i K-race. Spelet ligger i en egen ram och skickar meddelanden hit. */
export function useKRaceRounds(frame: RefObject<HTMLIFrameElement | null>, open: boolean): void {
  const log = useRoundLog('k-race')
  useEffect(() => {
    if (!open) return
    let played = 0
    const onMessage = ({ source, data }: MessageEvent<unknown>) => {
      if (!source || source !== frame.current?.contentWindow || !isReport(data)) return
      if (data.event === 'start') {
        played = 0
        log.start({ track: data.track, bike: data.bike })
        return
      }
      log.play(data.seconds - played)
      played = data.seconds
      if (data.event !== 'time') log.end(data.event === 'finish')
    }
    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
      log.end(false)
    }
  }, [frame, log, open])
}

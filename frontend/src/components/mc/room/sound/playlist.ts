import type { SoundClip } from '../../../../api/types'
import { type RunningClip, startClip } from './clip'
import { startMusic } from './music'

/** Så länge upprepas en kort slinga innan nästa låt. En låt som är längre än så spelas en gång. */
const TURN_S = 60

/** Sekunder tills det är nästa låts tur: hela varv, så att bytet kommer där slingan ändå börjar om. */
export function turnSeconds({ start, loopStart, loopEnd }: Pick<SoundClip, 'start' | 'loopStart' | 'loopEnd'>): number {
  const loop = loopEnd - loopStart
  const intro = loopStart - start
  return intro + loop * Math.max(1, Math.ceil((TURN_S - intro) / loop))
}

/** Musiken i högtalarna, i tur och ordning. Utan egna låtar, eller om ingen går att hämta, spelas den inbyggda. */
export function startPlaylist(clips: SoundClip[]): () => void {
  let stopped = false
  let current: RunningClip | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let builtIn: (() => void) | null = null
  let failed = 0

  const play = (at: number) => {
    if (stopped) return
    if (failed >= clips.length) {
      builtIn = startMusic()
      return
    }
    const next = () => play((at + 1) % clips.length)
    current = startClip(clips[at], {
      onStart: () => {
        failed = 0
        if (clips.length === 1) return
        timer = setTimeout(() => { current?.stop(); next() }, turnSeconds(clips[at]) * 1000)
      },
      onError: () => { failed++; next() },
    })
  }
  play(0)
  return () => {
    stopped = true
    clearTimeout(timer)
    current?.stop()
    builtIn?.()
  }
}

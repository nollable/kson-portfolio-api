// Given fil (fas 2): överklocknings-påskägget. Ändra inte i tasks.
import { useEffect, useRef, useState } from 'react'
import type { HomelabSummary } from '../api/types'

export type OverclockPhase = 'idle' | 'hot' | 'cool'

/** Maskinen som överklockas (samma id som i API:t). */
export const OVERCLOCK_TARGET = 'homelab-pi5'

const HOT_MS = 3500
const COOL_MS = 1800

/** 'idle' -> 'hot' i 3,5 s -> 'cool' i 1,8 s -> 'idle'. start() gör inget om den redan är igång. */
export function useOverclock(): { phase: OverclockPhase; start: () => void; stop: () => void } {
  const [phase, setPhase] = useState<OverclockPhase>('idle')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const start = () => {
    if (phase !== 'idle') return
    setPhase('hot')
    timer.current = window.setTimeout(() => {
      setPhase('cool')
      timer.current = window.setTimeout(() => setPhase('idle'), COOL_MS)
    }, HOT_MS)
  }

  /** Avbryter direkt, t.ex. när Pi 5:an dras ur. Ingen nedkylning: maskinen är ju av. */
  const stop = () => {
    window.clearTimeout(timer.current)
    setPhase('idle')
  }

  return { phase, start, stop }
}

/**
 * Byter ut Pi 5:ans siffror medan den är överklockad, så att kartan (pulsfart),
 * hover-rutan och maskinkortet (mätarna) följer med utan egen logik.
 */
export function applyOverclock(summary: HomelabSummary | undefined, phase: OverclockPhase): HomelabSummary | undefined {
  if (!summary || phase === 'idle') return summary
  const hot = phase === 'hot'
  return {
    ...summary,
    nodes: summary.nodes.map((n) =>
      n.id !== OVERCLOCK_TARGET || !n.online
        ? n
        : { ...n, cpuPercent: hot ? 100 : 34, tempC: hot ? 84 : 61, memPercent: hot ? 78 : n.memPercent },
    ),
  }
}

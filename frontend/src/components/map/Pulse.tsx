// Given fil: en puls på en kabel. Ändra inte i tasks.
// Farten ändras med playbackRate i stället för animation-duration. Ändras duration mitt i en animation
// räknar webbläsaren om läget från början och pulsen hoppar (syntes var 30:e sekund när CPU:n uppdaterades).
import { useEffect, useRef } from 'react'

/** Samma längd som `animation: flow 2.2s` på .pulse i index.css. */
const BASE_SECONDS = 2.2

interface PulseProps {
  d: string
  className: string
  /** Önskad tid för ett varv, t.ex. '2.71s' (LinkState.pulseStyle.animationDuration). */
  duration: string
}

export function Pulse({ d, className, duration }: PulseProps) {
  const ref = useRef<SVGPathElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const seconds = parseFloat(duration)
    if (!seconds) return
    const rate = BASE_SECONDS / seconds
    for (const anim of el.getAnimations()) {
      // Bara flödet: regnbågens färgskiftning (hue) vid överklockning har sin egen fart.
      if (anim instanceof CSSAnimation && anim.animationName === 'flow') anim.updatePlaybackRate(rate)
    }
  }, [duration, className])

  return <path ref={ref} className={className} d={d} />
}

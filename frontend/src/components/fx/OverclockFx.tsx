import type { OverclockPhase } from '../../fx/overclock'
import type { CSSProperties } from 'react'
import { useMapLayout } from '../map/layout'

interface OverclockFxProps {
  phase: OverclockPhase
}

// Rökpuffar: olika storlek, start, fördröjning och drift i sidled så att det ser ut som en plym.
const PUFFS = [
  { dx: -10, size: 14, delay: 0, drift: -18 },
  { dx: 6, size: 18, delay: 0.25, drift: 14 },
  { dx: -2, size: 12, delay: 0.5, drift: -6 },
  { dx: 12, size: 16, delay: 0.8, drift: 22 },
  { dx: -14, size: 20, delay: 1.05, drift: -26 },
  { dx: 2, size: 14, delay: 1.3, drift: 8 },
]

export default function OverclockFx({ phase }: OverclockFxProps) {
  const L = useMapLayout()
  if (phase === 'idle') return null
  if (phase === 'cool') {
    return <div className="fx-banner cool px">COOLING DOWN...</div>
  }
  const smoke = L.smokeAt
  return (
    <>
      {smoke && PUFFS.map((p, i) => (
        <div
          key={i}
          className="smoke"
          style={{
            left: `calc(${smoke.left}% + ${p.dx}px)`,
            top: `${smoke.top}%`,
            width: p.size,
            height: p.size,
            animationDelay: `${p.delay}s`,
            '--drift': `${p.drift}px`,
          } as CSSProperties}
        />
      ))}
      <div className="fx-banner danger px">THERMAL THROTTLING!</div>
    </>
  )
}

import type { OverclockPhase } from '../../fx/overclock'

interface OverclockFxProps {
  phase: OverclockPhase
}

export default function OverclockFx({ phase }: OverclockFxProps) {
  if (phase === 'idle') return null
  if (phase === 'cool') {
    return <div className="fx-banner cool px">COOLING DOWN...</div>
  }
  return (
    <>
      <div className="smoke" style={{ left: '80%', top: '14%' }} />
      <div className="smoke" style={{ left: '82%', top: '12%', animationDelay: '.35s' }} />
      <div className="smoke" style={{ left: '83.5%', top: '15%', animationDelay: '.7s' }} />
      <div className="fx-banner danger px">THERMAL THROTTLING!</div>
    </>
  )
}

import { simulationTargets, type Simulation } from './topology'

interface MapControlsProps {
  sim: Simulation
  onToggle: (id: string) => void
  overclocking: boolean
  overclockDisabled: boolean
  onOverclock: () => void
  playing: boolean
  playDisabled: boolean
  onPlay: () => void
}

export default function MapControls({ sim, onToggle, overclocking, overclockDisabled, onOverclock, playing, playDisabled, onPlay }: MapControlsProps) {
  const targets = simulationTargets()

  return (
    <div className="map-controls">
      <span className="label">Testa avbrott:</span>
      {targets.map((t) => (
        <button key={t.id} type="button" className="tog" aria-pressed={!!sim[t.id]} onClick={() => onToggle(t.id)}>
          {sim[t.id] ? 'Koppla in ' : 'Dra ur '}{t.label}
        </button>
      ))}
      <button type="button" className="tog" aria-pressed={overclocking} disabled={overclockDisabled} onClick={onOverclock}>
        Överklocka Pi 5
      </button>
      <button type="button" className="tog" aria-pressed={playing} disabled={playDisabled} onClick={onPlay}>
        Spela: Skydda routern
      </button>
    </div>
  )
}

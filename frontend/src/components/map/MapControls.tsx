import { simulationTargets, type Simulation } from './topology'

interface MapControlsProps {
  sim: Simulation
  onToggle: (id: string) => void
}

export default function MapControls({ sim, onToggle }: MapControlsProps) {
  const targets = simulationTargets()

  return (
    <div className="map-controls">
      <span className="label">Testa avbrott:</span>
      {targets.map((t) => (
        <button key={t.id} type="button" className="tog" aria-pressed={!!sim[t.id]} onClick={() => onToggle(t.id)}>
          {sim[t.id] ? 'Koppla in ' : 'Dra ur '}{t.label}
        </button>
      ))}
    </div>
  )
}

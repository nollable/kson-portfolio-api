import { packetStyle } from '../../fx/game'
import type { GameState } from '../../fx/game'

interface DefendGameProps {
  game: GameState
  onHit: (id: number) => void
  onRestart: () => void
  onClose: () => void
}

export default function DefendGame({ game, onHit, onRestart, onClose }: DefendGameProps) {
  return (
    <>
      {game.on && (
        <>
          {game.packets.map((p) => (
            <button key={p.id} type="button" className="pkt" style={packetStyle(p.x)} onClick={() => onHit(p.id)} aria-label="Stoppa paketet">
              <span />
            </button>
          ))}
          <div className="game-hud px">POÄNG {game.score}  LIV {game.lives}</div>
        </>
      )}
      {game.over && (
        <div className="game-over" role="dialog" aria-label="Game over">
          <div className="game-over-title px">GAME OVER</div>
          <div className="game-over-score px">{game.score} paket stoppade</div>
          <div className="game-over-actions">
            <button type="button" className="tog" onClick={onRestart}>Spela igen</button>
            <button type="button" className="tog" onClick={onClose}>Stäng</button>
          </div>
        </div>
      )}
    </>
  )
}

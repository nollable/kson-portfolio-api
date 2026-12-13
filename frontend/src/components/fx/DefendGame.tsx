import { useMapLayout } from '../map/layout'
import { useEffect } from 'react'
import { trackClick } from '../../api/stats'
import type { GameState } from '../../fx/game'

interface DefendGameProps {
  game: GameState
  onHit: (id: number) => void
  onRestart: () => void
  onClose: () => void
}

// Spelets egna gränser (game.ts): paketen startar på 13 % och når routern på 54 %.
const START_X = 13
const ROUTER_X = 54

export default function DefendGame({ game, onHit, onRestart, onClose }: DefendGameProps) {
  const L = useMapLayout()
  // Räknas när någon spelat klart en omgång, inte bara startat.
  useEffect(() => {
    if (game.over) trackClick('fun:game:over')
  }, [game.over])
  return (
    <>
      {game.on && (
        <>
          {game.packets.map((p) => (
            <button key={p.id} type="button" className="pkt" style={L.packetAt((p.x - START_X) / (ROUTER_X - START_X))} onClick={() => onHit(p.id)} aria-label="Stoppa paketet">
              <span />
            </button>
          ))}
          <div className="fx-banner danger game-banner px">DDOS-ATTACK! KLICKA PÅ PAKETEN</div>
          <div className="game-hud px">POÄNG {game.score}  LIV {game.lives}</div>
        </>
      )}
      {game.over && (
        <div className="game-over" role="dialog" aria-label="Game over">
          <div className="game-over-title px">GAME OVER</div>
          <div className="game-over-score px">{game.score} paket stoppade</div>
          <div className="game-over-actions">
            <button type="button" className="tog" onClick={() => { trackClick('fun:game:again'); onRestart() }}>Spela igen</button>
            <button type="button" className="tog" onClick={onClose}>Stäng</button>
          </div>
        </div>
      )}
    </>
  )
}

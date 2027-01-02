import { useMapLayout } from '../map/layout'
import { useEffect } from 'react'
import { trackClick } from '../../api/stats'
import type { GameState } from '../../fx/game'
import { useRoundLog } from '../../hooks/useRoundLog'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
  const L = useMapLayout()
  // Räknas när någon spelat klart en omgång, inte bara startat.
  useEffect(() => {
    if (game.over) trackClick('fun:game:over')
  }, [game.over])
  const rounds = useRoundLog('router')
  useEffect(() => {
    if (!game.on) {
      rounds.end(game.over)
      return
    }
    rounds.start()
    const second = window.setInterval(() => rounds.play(1), 1000)
    return () => window.clearInterval(second)
  }, [game.on, game.over, rounds])
  return (
    <>
      {game.on && (
        <>
          {game.packets.map((p) => (
            <button key={p.id} type="button" className="pkt" style={L.packetAt((p.x - START_X) / (ROUTER_X - START_X))} onClick={() => onHit(p.id)} aria-label={t('game.stop')}>
              <span />
            </button>
          ))}
          <div className="fx-banner danger game-banner px">{t('game.banner')}</div>
          <div className="game-hud px">{t('game.hud', { score: game.score, lives: game.lives })}</div>
        </>
      )}
      {game.over && (
        <div className="game-over" role="dialog" aria-label="Game over">
          <div className="game-over-title px">GAME OVER</div>
          <div className="game-over-score px">{t('game.stopped', { score: game.score })}</div>
          <div className="game-over-actions">
            <button type="button" className="tog" onClick={() => { trackClick('fun:game:again'); onRestart() }}>{t('game.again')}</button>
            <button type="button" className="tog" onClick={onClose}>{t('common.close')}</button>
          </div>
        </div>
      )}
    </>
  )
}

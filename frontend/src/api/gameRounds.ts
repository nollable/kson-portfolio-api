import { sendStats } from './beacon'
import { randomId, sessionId } from './session'
import type { GameId } from './types'

/** Utan crypto.randomUUID saknar id:t bindestreck, och backend vill ha dem. */
const uuid = (id: string) => id.replace(/^(\w{8})(\w{4})(\w{4})(\w{4})(\w{12})$/, '$1-$2-$3-$4-$5')

interface Choice {
  track?: string
  bike?: string
}

/** Räknar rundorna i ett spel: hur många som startas, hur länge de spelas och om de spelas klart. */
export interface RoundLog {
  /** En ny runda. Pågår det redan en avslutas den som avbruten. */
  start: (choice?: Choice) => void
  /** Lägger till speltid. Pauser ska inte vara med. */
  play: (seconds: number) => void
  /** Gör inget när ingen runda pågår. */
  end: (finished: boolean) => void
}

/**
 * Rundan skickas när den startar och igen med samma id när den slutar. Däremellan skickas den när fliken göms,
 * för då kan den vara på väg att stängas.
 */
export function roundLog(game: GameId): RoundLog {
  let round: (Choice & { id: string; seconds: number }) | null = null
  const send = (finished: boolean) => {
    if (!round) return
    const { id, track, bike, seconds } = round
    sendStats('/api/game-rounds', { round: id, game, track, bike, seconds: Math.round(seconds), finished, session: sessionId() })
  }
  const onHide = () => { if (document.hidden) send(false) }
  const end = (finished: boolean) => {
    if (!round) return
    send(finished)
    round = null
    document.removeEventListener('visibilitychange', onHide)
  }
  return {
    start: (choice = {}) => {
      end(false)
      round = { ...choice, id: uuid(randomId()), seconds: 0 }
      send(false)
      document.addEventListener('visibilitychange', onHide)
    },
    play: (seconds) => { if (round) round.seconds += seconds },
    end,
  }
}

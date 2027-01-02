import { useEffect, useState } from 'react'
import { roundLog, type RoundLog } from '../api/gameRounds'
import type { GameId } from '../api/types'

/** Samma logg så länge spelet finns på sidan. Försvinner det mitt i en runda räknas rundan som avbruten. */
export function useRoundLog(game: GameId): RoundLog {
  const [log] = useState(() => roundLog(game))
  useEffect(() => () => log.end(false), [log])
  return log
}

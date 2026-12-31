import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../../../api/stats'
import type { GarageSpot, MotorcycleCard } from '../../../../api/types'
import { useGarage } from '../../../../site/garage'
import { useTheme } from '../../../../site/theme'
import type { ActionSpot } from '../hotspots'
import { SPOTS } from '../measures'
import { BED, CAT, nextWalk, type Walk } from './cat'
import { KNOCKS } from './cone'
import type { Extras } from './extras'
import { savedProgress, saveProgress, type Secret, totalOf, withFound } from './found'
import { useGoldenBike } from './gold'
import { isUp, type Wheelie } from './wheelie'

const NOTE_MS = 4000

interface ExtrasState {
  /** Till canvasen. */
  view: Extras
  gold: MotorcycleCard | null
  /** Det som står i den lilla rutan just nu. */
  note: string | null
  spots: (free: GarageSpot | undefined) => ActionSpot[]
  touchCat: () => void
  touchCone: () => void
  /** Svarar om hojen gjorde det, alltså inte redan höll på. */
  liftFront: (slug: string) => boolean
}

/** Småsakerna i rummet. free är de lediga platserna innan något härifrån har flyttat in. */
export function useExtras(free: GarageSpot[], still: boolean): ExtrasState {
  const { t } = useTranslation('mc')
  const { decor } = useGarage()
  const hat = useTheme() === 'christmas' && decor
  const [walk, setWalk] = useState<Walk | null>(null)
  const [knocks, setKnocks] = useState(0)
  const [wheelie, setWheelie] = useState<Wheelie | null>(null)
  const [confetti, setConfetti] = useState<number | null>(null)
  const [progress, setProgress] = useState(savedProgress)
  const [note, setNote] = useState<string | null>(null)

  const hasFreeSpot = free.length > 0
  // Helst den andra lediga platsen, så att det som står på den första får stå kvar.
  const gold = useGoldenBike(progress.done, free[1] ?? free[0] ?? null, t('extras.gold.name'))

  useEffect(() => {
    if (!note) return
    const timer = window.setTimeout(() => setNote(null), NOTE_MS)
    return () => window.clearTimeout(timer)
  }, [note])

  const find = (secret: Secret) => {
    const next = withFound(progress, secret, hasFreeSpot)
    if (next === progress) return
    trackClick(`fun:secret-${secret}`)
    setProgress(next)
    saveProgress(next)
    if (next.done && !progress.done) {
      setNote(t(hasFreeSpot ? 'extras.allInGarage' : 'extras.allInGame', { total: totalOf(next, hasFreeSpot) }))
      if (!still) setConfetti(performance.now())
    } else {
      setNote(t('extras.found', { found: next.found.length, total: totalOf(next, hasFreeSpot) }))
    }
  }

  const view = useMemo((): Extras => ({ walk, knocks, wheelie, confetti, hat }), [walk, knocks, wheelie, confetti, hat])

  const spots = useCallback((first: GarageSpot | undefined): ActionSpot[] => {
    const { x, y } = walk?.to ?? BED
    const cat: ActionSpot = { key: 'cat', action: 'cat', name: 'extras.cat', x: x - 3, y: y - CAT.height - 1, width: CAT.width + 6, height: CAT.height + 4, seconds: walk?.seconds }
    if (!first) return [cat]
    return [{ key: 'free', action: 'cone', name: 'garage.free.status', x: SPOTS[first].x + 50, y: SPOTS[first].y - 30, width: 34, height: 36 }, cat]
  }, [walk])

  return {
    view, gold, note, spots,
    touchCat: () => {
      setWalk(nextWalk(walk, performance.now(), still))
      find(1)
    },
    touchCone: () => {
      if (knocks >= KNOCKS) return
      setKnocks(knocks + 1)
      if (knocks + 1 === KNOCKS) find(2)
    },
    liftFront: (slug) => {
      const now = performance.now()
      if (isUp(wheelie, now)) return false
      if (!still) setWheelie({ slug, since: now })
      find(3)
      return true
    },
  }
}

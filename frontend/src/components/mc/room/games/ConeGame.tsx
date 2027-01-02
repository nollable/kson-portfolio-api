import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../../../api/stats'
import type { MotorcycleCard } from '../../../../api/types'
import { useRoundLog } from '../../../../hooks/useRoundLog'
import { nameWithYear, spriteUrl } from '../../garage/garageText'
import type { Pen } from '../pen'
import { type ConeRun, hop, NEW_RUN, SCREEN, stepCones } from './cones'
import { drawCones } from './drawCones'
import { feelOf } from './feel'
import './Game.css'
import GameScreen from './GameScreen'
import { savedRecords, saveRecords } from './memory'
import { useGameKeys } from './useGameKeys'

interface ConeGameProps {
  /** Alla hojar, även sålda. */
  bikes: MotorcycleCard[]
  rider: MotorcycleCard
  onRider: (slug: string) => void
  open: boolean
}

function useImage(url: string): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (typeof Image === 'undefined') return
    const image = new Image()
    image.onload = () => setLoaded(image)
    image.src = url
    return () => { image.onload = null }
  }, [url])
  return loaded
}

/** KONtrollförlust: hoppa över konerna. */
export default function ConeGame({ bikes, rider, onRider, open }: ConeGameProps) {
  const { t } = useTranslation('mc')
  const feel = feelOf(rider.slug)
  const image = useImage(spriteUrl(rider))
  const run = useRef(NEW_RUN)
  const rounds = useRoundLog('cones')
  /** Det av omgången som syns i texten. */
  const [{ phase, score }, setShown] = useState(NEW_RUN)
  const [records, setRecords] = useState(savedRecords)
  const [isRecord, setIsRecord] = useState(false)
  const record = Object.hasOwn(records, rider.slug) ? records[rider.slug] : 0

  const change = useCallback((next: ConeRun) => {
    const before = run.current
    run.current = next
    if (next.phase === 'running' && before.phase !== 'running') {
      trackClick('fun:garage-cones')
      rounds.start({ bike: rider.slug })
    }
    if (next.phase !== 'running') rounds.end(next.phase === 'over')
    if (next.phase !== before.phase || next.score !== before.score) setShown(next)
  }, [rider.slug, rounds])

  const press = useCallback(() => {
    change(hop(run.current, feel))
  }, [change, feel])

  const frame = useCallback((pen: Pen, seconds: number) => {
    const before = run.current
    const next = stepCones(before, seconds, feel)
    rounds.play(seconds)
    change(next)
    if (before.phase === 'running' && next.phase === 'over') {
      const best = next.score > record
      setIsRecord(best)
      if (best) {
        const all = { ...records, [rider.slug]: next.score }
        setRecords(all)
        saveRecords(all)
      }
    }
    drawCones(pen, next, image)
  }, [change, feel, image, record, records, rider.slug, rounds])

  useGameKeys(open, useCallback((key, inGame) => {
    const running = run.current.phase === 'running'
    if (!running && !inGame) return false
    if (key === ' ' || key === 'Enter' || (running && key === 'ArrowUp')) {
      press()
      return true
    }
    return running && key.startsWith('Arrow')
  }, [press]))

  const cones = t('game.cones.score', { count: score })
  return (
    <>
      <h2>{t('game.cones.title')}</h2>
      <p>{t('game.cones.text')}</p>
      <GameScreen {...SCREEN} label={t('game.cones.screen')} open={open} subject={rider.slug} frame={frame} onPress={press} />
      <p className="game-score" aria-live={phase === 'running' ? 'off' : 'polite'}>
        {phase === 'ready' && t('game.cones.start')}
        {phase === 'running' && cones}
        {phase === 'over' && t(isRecord ? 'game.cones.record' : 'game.cones.over', { cones })}
      </p>
      <h3 id="game-riders">{t('game.cones.choose')}</h3>
      <div className="game-riders" role="group" aria-labelledby="game-riders">
        {bikes.map((bike) => (
          <button key={bike.slug} type="button" aria-label={nameWithYear(bike)} title={nameWithYear(bike)} aria-pressed={bike.slug === rider.slug}
            onClick={() => {
              change(NEW_RUN)
              onRider(bike.slug)
            }}>
            <img src={spriteUrl(bike)} alt="" width={120} height={64} />
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {nameWithYear(rider)}. {feel.text && t(`game.cones.feel.${feel.text}`)} {t('game.cones.best', { cones: t('game.cones.score', { count: record }) })}
      </p>
    </>
  )
}

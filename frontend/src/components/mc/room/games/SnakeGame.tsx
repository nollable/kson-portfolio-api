import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../../../api/stats'
import { useRoundLog } from '../../../../hooks/useRoundLog'
import type { Pen } from '../pen'
import './Game.css'
import GameScreen from './GameScreen'
import { type Direction, GRID, newSnake, type SnakeRun, stepSnake, turnSnake } from './snake'
import { useGameKeys } from './useGameKeys'

interface SnakeGameProps {
  open: boolean
}

const CELL = 16
const DIRECTIONS = ['left', 'up', 'down', 'right'] as const satisfies Direction[]
const ARROWS: Readonly<Record<string, Direction>> = { ArrowLeft: 'left', ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'right' }

function drawSnake(pen: Pen, { body, nut }: SnakeRun) {
  for (let y = 0; y < GRID.height; y++) {
    for (let x = 0; x < GRID.width; x++) pen.rect(x * CELL, y * CELL, CELL, CELL, (x + y) % 2 ? '#26324a' : '#2b3853')
  }
  if (nut) {
    pen.rect(nut.x * CELL + 3, nut.y * CELL + 3, 10, 10, '#aab6c6')
    pen.rect(nut.x * CELL + 6, nut.y * CELL + 6, 4, 4, '#26324a')
  }
  body.forEach(({ x, y }, i) => {
    pen.rect(x * CELL + 1, y * CELL + 1, 14, 14, i ? '#c93a32' : '#f0644a')
    pen.rect(x * CELL + 4, y * CELL + 4, 8, 3, i ? '#e8685a' : '#ffd2c8')
  })
}

/** Luftslangen: plocka muttrar utan att köra in i sig själv. */
export default function SnakeGame({ open }: SnakeGameProps) {
  const { t } = useTranslation('mc')
  const [first] = useState(() => newSnake())
  const run = useRef(first)
  const rounds = useRoundLog('snake')
  /** Det av omgången som syns i texten. */
  const [{ phase, score }, setShown] = useState(first)
  const [best, setBest] = useState(0)

  const change = useCallback((next: SnakeRun) => {
    const before = run.current
    run.current = next
    if (next.phase === 'running' && before.phase !== 'running') {
      trackClick('fun:garage-snake')
      rounds.start()
    }
    if (next.phase !== 'running') rounds.end(next.phase === 'over')
    if (next.phase === before.phase && next.score === before.score) return
    setShown(next)
    setBest((most) => Math.max(most, next.score))
  }, [rounds])
  const turn = useCallback((direction: Direction) => change(turnSnake(run.current, direction)), [change])
  const frame = useCallback((pen: Pen, seconds: number) => {
    rounds.play(seconds)
    change(stepSnake(run.current, seconds))
    drawSnake(pen, run.current)
  }, [change, rounds])

  useGameKeys(open, useCallback((key, inGame) => {
    const running = run.current.phase === 'running'
    if (!running && !inGame) return false
    if (Object.hasOwn(ARROWS, key)) {
      turn(ARROWS[key])
      return true
    }
    return running && key === ' '
  }, [turn]))

  const nuts = t('game.snake.score', { count: score })
  return (
    <>
      <h2>{t('game.snake.title')}</h2>
      <p>{t('game.snake.text')}</p>
      <GameScreen width={GRID.width * CELL} height={GRID.height * CELL} label={t('game.snake.screen')} open={open} frame={frame} />
      <p className="game-score" aria-live={phase === 'running' ? 'off' : 'polite'}>
        {phase === 'ready' && t('game.snake.start')}
        {phase === 'running' && nuts}
        {phase === 'over' && t('game.snake.over', { nuts, best })}
      </p>
      <div className="game-directions" data-game="">
        {DIRECTIONS.map((direction) => (
          <button key={direction} type="button" onClick={() => turn(direction)}>{t(`game.snake.direction.${direction}`)}</button>
        ))}
      </div>
    </>
  )
}

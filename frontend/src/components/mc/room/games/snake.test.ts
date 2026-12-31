import { describe, expect, it } from 'vitest'
import { type Direction, GRID, newSnake, type SnakeRun, stepSnake, turnSnake } from './snake'

const first = () => 0
const start = (...turns: Direction[]) => turns.reduce((run, turn) => turnSnake(run, turn, first), newSnake(first))
/** Går ett antal rutor. */
function walk(run: SnakeRun, cells: number): SnakeRun {
  let walked = run
  for (let i = 0; i < cells; i++) walked = stepSnake(walked, 1, first)
  return walked
}

describe('the air hose', () => {
  it('waits for a direction', () => {
    const run = newSnake(first)
    expect(stepSnake(run, 1, first)).toBe(run)
    expect(start('up').phase).toBe('running')
  })

  it('goes where you steer, one turn at a time', () => {
    expect(walk(start('up', 'left'), 1).body[0]).toEqual({ x: 8, y: 5 })
    expect(walk(start('up', 'left'), 2).body[0]).toEqual({ x: 7, y: 5 })
  })

  it('cannot turn straight back', () => {
    expect(walk(start('left'), 1).body[0]).toEqual({ x: 9, y: 6 })
  })

  it('comes in on the other side at the edge', () => {
    expect(walk(start('right'), GRID.width - 8).body[0]).toEqual({ x: 0, y: 6 })
  })

  it('grows and scores for a nut', () => {
    const run = walk({ ...start('right'), nut: { x: 9, y: 6 } }, 1)
    expect(run.score).toBe(1)
    expect(run.body).toHaveLength(4)
    expect(run.nut).toEqual({ x: 0, y: 0 })
  })

  it('ends when it runs into itself, and starts over from the beginning', () => {
    const body = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }, { x: 6, y: 4 }]
    const over = walk({ ...start('right'), body, direction: 'up', turns: ['right'] }, 1)
    expect(over.phase).toBe('over')
    expect(turnSnake(over, 'up', first)).toEqual(start('up'))
  })

  it('may follow its own tail', () => {
    const body = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }]
    expect(walk({ ...start('right'), body, direction: 'up', turns: ['right'] }, 1).phase).toBe('running')
  })
})

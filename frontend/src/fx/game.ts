// Given fil (fas 2): minispelet "Skydda routern". Ändra inte i tasks.
// Paketen rör sig i procent av kartans bredd, längs kabeln från Du (13 %) mot routern (54 %).
import { useEffect, useRef, useState } from 'react'

export interface Packet {
  id: number
  /** Vänsterkant i procent av kartans bredd. */
  x: number
}

export interface GameState {
  on: boolean
  over: boolean
  score: number
  lives: number
  packets: Packet[]
}

const IDLE: GameState = { on: false, over: false, score: 0, lives: 0, packets: [] }
const START_X = 13
const ROUTER_X = 54
const TICK_MS = 80
const LIVES = 3

/** Inline-stil för ett paket (kabeln ligger på kartans mittlinje). */
export function packetStyle(x: number): { left: string; top: string } {
  return { left: `${x}%`, top: '50%' }
}

export function useDefendGame(): {
  game: GameState
  start: () => void
  hit: (id: number) => void
  close: () => void
} {
  const [game, setGame] = useState<GameState>(IDLE)
  const timer = useRef<number | undefined>(undefined)
  const ticks = useRef(0)
  const nextId = useRef(0)

  useEffect(() => () => window.clearInterval(timer.current), [])

  // Stoppa klockan när spelet tar slut.
  useEffect(() => {
    if (game.over) window.clearInterval(timer.current)
  }, [game.over])

  const start = () => {
    window.clearInterval(timer.current)
    ticks.current = 0
    setGame({ on: true, over: false, score: 0, lives: LIVES, packets: [] })
    timer.current = window.setInterval(() => {
      ticks.current++
      const tick = ticks.current
      setGame((g) => {
        if (!g.on) return g
        // Fortare och tätare ju fler paket man har stoppat.
        const speed = 0.4 + g.score * 0.03
        let lives = g.lives
        const packets: Packet[] = []
        for (const p of g.packets) {
          const x = p.x + speed
          if (x >= ROUTER_X) lives--
          else packets.push({ id: p.id, x })
        }
        if (tick % Math.max(6, 14 - g.score) === 0) packets.push({ id: ++nextId.current, x: START_X })
        if (lives <= 0) return { on: false, over: true, score: g.score, lives: 0, packets: [] }
        return { ...g, lives, packets }
      })
    }, TICK_MS)
  }

  const hit = (id: number) =>
    setGame((g) => (g.on ? { ...g, score: g.score + 1, packets: g.packets.filter((p) => p.id !== id) } : g))

  const close = () => {
    window.clearInterval(timer.current)
    setGame(IDLE)
  }

  return { game, start, hit, close }
}

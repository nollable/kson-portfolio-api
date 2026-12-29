import { type RefObject, useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import type { Outfit } from '../../site/clothes'
import { type ClickMove, playMove } from '../../site/moves'
import type { Face } from './Figure'

const BLINK_MS = 140
const BROW_MS = 1100
const SMILE_MS = 1600
const WINK_MS = 700
const FLAP_MS = 130

/** Ungefär var femte blinkning blir ett höjt ögonbryn. */
const BROW_CHANCE = 0.2

export interface FigureControl {
  /** Elementet som rör sig. */
  ref: RefObject<HTMLSpanElement | null>
  face: Face
  flap: boolean
  /** Spelar rörelsen, och ler eller flörtblinkar. */
  play: (move: ClickMove) => void
}

/**
 * Det som gör figuren levande: den blinkar, höjer ett ögonbryn ibland och ler när man klickar, och papegojan flaxar.
 * Den som har bett om mindre rörelse får bara den vanliga blinkningen.
 */
export function useFigure(outfit: Outfit): FigureControl {
  const ref = useRef<HTMLSpanElement>(null)
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [idle, setIdle] = useState<Face>('open')
  const [answer, setAnswer] = useState<Face | null>(null)
  const [flap, setFlap] = useState(false)
  const answerTimer = useRef(0)

  // Slumpat intervall, som en riktig människa.
  useEffect(() => {
    let timer: number
    const rest = () => {
      timer = window.setTimeout(() => {
        const brow = !calm && Math.random() < BROW_CHANCE
        setIdle(brow ? 'brow' : 'blink')
        timer = window.setTimeout(() => {
          setIdle('open')
          rest()
        }, brow ? BROW_MS : BLINK_MS)
      }, 2200 + Math.random() * 3000)
    }
    rest()
    return () => window.clearTimeout(timer)
  }, [calm])

  // Två eller tre vingslag och sedan en längre paus.
  const parrot = outfit.extra === 'parrot' && !calm
  useEffect(() => {
    if (!parrot) return
    let timer: number
    const beat = (left: number) => {
      setFlap(left % 2 === 1)
      timer = window.setTimeout(() => (left > 0 ? beat(left - 1) : rest()), FLAP_MS)
    }
    const rest = () => {
      timer = window.setTimeout(() => beat(Math.random() < 0.5 ? 3 : 5), 4000 + Math.random() * 5000)
    }
    rest()
    return () => {
      window.clearTimeout(timer)
      setFlap(false)
    }
  }, [parrot])

  useEffect(() => () => window.clearTimeout(answerTimer.current), [])

  const play = (move: ClickMove) => {
    playMove(ref.current, move)
    if (calm) return
    window.clearTimeout(answerTimer.current)
    setAnswer(move === 'wink' ? 'wink' : 'smile')
    answerTimer.current = window.setTimeout(() => setAnswer(null), move === 'wink' ? WINK_MS : SMILE_MS)
  }

  return { ref, face: answer ?? idle, flap, play }
}

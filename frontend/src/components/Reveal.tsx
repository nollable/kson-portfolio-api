import { type ReactNode, useState } from 'react'

interface RevealProps {
  open: boolean
  className?: string
  children: ReactNode
}

/**
 * Fäller ut och ihop det som ligger i flödet, så att resten av sidan glider i stället för att hoppa.
 * Innehållet tas bort först när det har fällts ihop. Animationen finns i index.css (.reveal).
 */
export default function Reveal({ open, className, children }: RevealProps) {
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)
  if (!open && !mounted) return null
  return (
    <div
      className={['reveal', !open && 'is-closing', className].filter(Boolean).join(' ')}
      inert={!open}
      onAnimationEnd={(e) => {
        // Animationer inuti innehållet bubblar också hit.
        if (e.target === e.currentTarget && !open) setMounted(false)
      }}
    >
      <div>{children}</div>
    </div>
  )
}

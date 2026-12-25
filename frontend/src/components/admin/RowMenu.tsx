import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import './RowMenu.css'

interface RowMenuProps {
  /** Namnet på knappen för skärmläsare, t.ex. "Fler val för kson rental". */
  label: string
  disabled?: boolean
  /** Knappar och länkar. Menyn stängs när man väljer något. */
  children: ReactNode
}

/** ⋯-knappen med mindre vanliga val. Stängs med Escape, ett klick utanför eller när fokus lämnar den. */
export default function RowMenu({ label, disabled = false, children }: RowMenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return
    setOpen(false)
    button.current?.focus()
  }

  return (
    <div
      className="row-menu"
      ref={root}
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        // relatedTarget är null när man klickar på något utan fokus. Det sköter pointerdown ovan.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <button
        type="button"
        ref={button}
        className="ap-btn row-menu-btn"
        aria-label={label}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {open && <div className="row-menu-list" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  )
}

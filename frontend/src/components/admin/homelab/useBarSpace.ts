import { useCallback } from 'react'

/**
 * Sätts som ref på raden längst ner. Raden blir olika hög beroende på skärmen och texten, så platsen som webbläsaren
 * lämnar under ett fält mäts i stället för att gissas, och fältet med fokus flyttas upp om raden hamnar över det.
 */
export function useBarSpace() {
  return useCallback((bar: HTMLDivElement | null) => {
    const area = bar?.parentElement
    if (!bar || !area) return
    const root = document.documentElement
    const keep = () => {
      const active = document.activeElement
      if (!active || !area.contains(active) || bar.contains(active)) return
      // För en kryssruta eller ett val är det hela etiketten som ska synas.
      const target = active.closest('label') ?? active
      const { top, bottom } = target.getBoundingClientRect()
      if (top < 0 || bottom > bar.getBoundingClientRect().top) target.scrollIntoView({ block: 'nearest' })
    }
    const measure = () => {
      const below = parseFloat(getComputedStyle(bar).bottom) || 0
      root.style.scrollPaddingBottom = `${Math.ceil(bar.offsetHeight + below) + 8}px`
      keep()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    // När tangentbordet kommer upp krymper fönstret utan att raden ändras.
    window.addEventListener('resize', measure)
    area.addEventListener('focusin', keep)
    // När man skriver i ett fält som har hamnat bakom raden.
    area.addEventListener('input', keep)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      area.removeEventListener('focusin', keep)
      area.removeEventListener('input', keep)
      root.style.scrollPaddingBottom = ''
    }
  }, [])
}

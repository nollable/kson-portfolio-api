import { useEffect } from 'react'
import { trackPageView, trackSection } from '../api/stats'

/** Räknar en sidvisning när target finns. null väntar, t.ex. tills projektet har laddats. */
export function usePageView(target: string | null): void {
  useEffect(() => {
    if (target) trackPageView(target)
  }, [target])
}

/**
 * Räknar varje sektion första gången den scrollas in i bild. En sektion räknas när dess överkant når
 * övre 60 % av fönstret, så även sektioner som är högre än skärmen räknas.
 */
export function useSectionViews(ids: readonly string[]): void {
  const key = ids.join(',')
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          trackSection(entry.target.id)
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -40% 0px' },
    )
    for (const id of key.split(',')) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [key])
}

import { type RefObject, useEffect, useState } from 'react'

/** Om elementet går att se just nu: det är i bild och fliken är framme. */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [onScreen, setOnScreen] = useState(true)
  const [tabHidden, setTabHidden] = useState(() => typeof document !== 'undefined' && document.hidden)
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return
    // Flera händelser kan komma samtidigt, den sista gäller.
    const observer = new IntersectionObserver((entries) => setOnScreen(entries[entries.length - 1].isIntersecting))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  useEffect(() => {
    const update = () => setTabHidden(document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return onScreen && !tabHidden
}

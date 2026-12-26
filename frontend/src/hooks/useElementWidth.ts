import { useLayoutEffect, useState } from 'react'

/** Elementets bredd i px, uppdaterad när den ändras. 0 innan elementet finns. Sätt setElement som ref. */
export function useElementWidth() {
  const [element, setElement] = useState<HTMLElement | null>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!element) return
    const measure = () => setWidth(element.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [setElement, width] as const
}

// Given fil (fas 3): hur lång tid sidan tog att ladda. Ändra inte i tasks.
import { useEffect, useState } from 'react'

/** Från att webbläsaren började hämta sidan tills load-eventet var klart. null innan dess. */
function readLoadMs(): number | null {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (!nav || nav.loadEventEnd <= 0) return null
  return Math.round(nav.loadEventEnd - nav.startTime)
}

/** Millisekunder som sidan tog att ladda (Navigation Timing), eller null tills load-eventet har kört klart. */
export function usePageLoadMs(): number | null {
  const [ms, setMs] = useState<number | null>(readLoadMs)

  useEffect(() => {
    if (ms !== null) return
    let timer: number | undefined
    // loadEventEnd sätts först när load-hanterarna har kört klart, därför en timeout efter load.
    const onLoad = () => {
      timer = window.setTimeout(() => setMs(readLoadMs()), 0)
    }
    if (document.readyState === 'complete') onLoad()
    else window.addEventListener('load', onLoad, { once: true })
    return () => {
      window.removeEventListener('load', onLoad)
      window.clearTimeout(timer)
    }
  }, [ms])

  return ms
}

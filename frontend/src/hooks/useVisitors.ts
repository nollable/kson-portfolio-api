// Given fil (fas 3): besöksräknaren. Ändra inte i tasks.
import { useQuery } from '@tanstack/react-query'
import { getVisitors, registerVisit } from '../api/client'
import type { VisitorStats } from '../api/client'
import { ignoresOwnVisits } from '../api/ownVisits'
import { readRefCode } from '../api/refCode'
import { useFeatures } from '../site/features'
import { isPreview } from '../site/site'

const SESSION_KEY = 'kson:visit-counted'

/** Dagens datum lokalt, YYYY-MM-DD. Flaggan gäller bara samma dag, så en gammal flik som öppnas igen räknas. */
function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Om besöket ska räknas: en gång per flik och dag (sessionStorage). En omladdning eller en ny sida i samma flik samma dag
 * räknas inte. Flaggan sätts direkt, före anropet, så två anrop samtidigt (React StrictMode i dev) räknar ändå bara en gång.
 */
function claimVisit(): boolean {
  // Bara riktiga sidor räknar besök. Adminsidorna och 404-sidan läser bara totalen.
  const path = window.location.pathname
  if (path !== '/' && !path.startsWith('/projects/')) return false
  if (isPreview()) return false
  // Avstängt i admin för den här webbläsaren. Då räknas inte heller egna test av spårbara länkar.
  if (ignoresOwnVisits()) return false
  let counted = false
  try {
    counted = sessionStorage.getItem(SESSION_KEY) === today()
    if (!counted) sessionStorage.setItem(SESSION_KEY, today())
  } catch {
    // sessionStorage kan saknas (vissa privata lägen). Då räknas varje sidladdning.
  }
  // Kom besökaren via en spårbar länk skickas besöket alltid, så koden kommer fram även om fliken redan räknats.
  return !counted || readRefCode() !== null
}

/** Räknar besöket om det ska räknas, och ger totalen. */
export const countOnce = (): Promise<VisitorStats> => (claimVisit() ? registerVisit() : getVisitors())

/** Räknaren är av: besöket skickas till statistiken och de spårbara länkarna, men totalen hämtas aldrig. */
export const sendOnly = async (): Promise<null> => {
  if (claimVisit()) await registerVisit()
  return null
}

/** data: { count, serverMs }. Hämtas en gång per sidladdning, aldrig igen. */
export function useVisitors() {
  return useQuery({ queryKey: ['visitors'], queryFn: countOnce, staleTime: Infinity, retry: false })
}

/** Skickar besöket, med eller utan räknare på sidan. Ger true när det är klart eller har misslyckats. */
export function useVisit(): boolean {
  const { visitors: shown } = useFeatures()
  const { isSuccess, isError } = useQuery<VisitorStats | null>({
    queryKey: [shown ? 'visitors' : 'visit'],
    queryFn: shown ? countOnce : sendOnly,
    staleTime: Infinity,
    retry: false,
  })
  return isSuccess || isError
}

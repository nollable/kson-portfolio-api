// Given fil (fas 3): besöksräknaren. Ändra inte i tasks.
import { useQuery } from '@tanstack/react-query'
import { getVisitors, registerVisit } from '../api/client'
import type { VisitorStats } from '../api/client'

const SESSION_KEY = 'kson:visit-counted'

/**
 * Räknar besöket en gång per flik (sessionStorage). En omladdning eller en ny sida i samma flik läser bara.
 * Flaggan sätts före anropet, så två anrop samtidigt (React StrictMode i dev) räknar ändå bara en gång.
 */
function countOnce(): Promise<VisitorStats> {
  let counted = false
  try {
    counted = sessionStorage.getItem(SESSION_KEY) === '1'
    if (!counted) sessionStorage.setItem(SESSION_KEY, '1')
  } catch {
    // sessionStorage kan saknas (vissa privata lägen). Då räknas varje sidladdning.
  }
  return counted ? getVisitors() : registerVisit()
}

/** data: { count, serverMs }. Hämtas en gång per sidladdning, aldrig igen. */
export function useVisitors() {
  return useQuery({ queryKey: ['visitors'], queryFn: countOnce, staleTime: Infinity, retry: false })
}

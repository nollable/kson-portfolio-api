import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useVisitors } from './useVisitors'
import { searchWithoutRefCode } from '../api/refCode'

/**
 * Tar bort ?r= ur adressfältet när besöket har skickats (eller misslyckats), så att koden inte följer med
 * när adressen kopieras eller sidan laddas om.
 */
export function useRefCodeCleanup(): void {
  const visitors = useVisitors()
  const location = useLocation()
  const navigate = useNavigate()
  const settled = visitors.isSuccess || visitors.isError

  useEffect(() => {
    if (!settled) return
    const search = searchWithoutRefCode(location.search)
    if (search === null) return
    navigate({ pathname: location.pathname, search, hash: location.hash }, { replace: true, state: location.state, preventScrollReset: true })
  }, [settled, location, navigate])
}

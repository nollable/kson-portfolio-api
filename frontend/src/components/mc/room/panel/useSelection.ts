import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { MotorcycleCard } from '../../../../api/types'
import { bikeQuery } from './bikeQuery'
import { GOLD, type Selection, selectionFrom } from './selection'

/** Så många millisekunder väntar panelen för varje sekund hojen rullar. Den börjar öppnas när hojen nästan är framme. */
const PANEL_DELAY_MS = 700

interface SelectionState {
  /** Det som är valt just nu. */
  selection: Selection | null
  /** Det som står i panelen. Ligger kvar medan panelen stängs. */
  shown: Selection | null
  /** Om panelen är öppen. */
  open: boolean
  choose: (key: string) => void
  close: () => void
}

/** Adressen bestämmer vad som är valt, så att bakåt, framåt och länkar fungerar. rideTime är hur många sekunder hojen rullar innan den är framme, 0 om den inte rullar. */
export function useSelection(bikes: MotorcycleCard[], rideTime: (slug: string) => number, still: boolean): SelectionState {
  const { hash, search } = useLocation()
  const navigate = useNavigate()
  const selection = useMemo(() => selectionFrom(hash, bikes), [hash, bikes])
  const [shown, setShown] = useState<Selection | null>(null)
  const delay = selection?.kind === 'bike' && !still ? rideTime(selection.key) * PANEL_DELAY_MS : 0

  useEffect(() => {
    if (!selection) return
    const timer = window.setTimeout(() => setShown(selection), delay)
    return () => window.clearTimeout(timer)
  }, [selection, delay])

  // Hämtas medan hojen rullar, så att panelen är ifylld när den öppnas.
  const queryClient = useQueryClient()
  const slug = selection?.kind === 'bike' ? selection.key : null
  useEffect(() => {
    if (slug && slug !== GOLD) void queryClient.prefetchQuery(bikeQuery(slug))
  }, [queryClient, slug])

  const go = useCallback((key: string) => {
    // Sidan ska stå kvar där den är. search följer med, så att förhandsvisningen fungerar.
    void navigate({ search, hash: key }, { preventScrollReset: true })
  }, [navigate, search])
  const close = useCallback(() => go(''), [go])

  const chosen = selection !== null
  useEffect(() => {
    if (!chosen) return
    const onKeyDown = (event: KeyboardEvent) => {
      // Terminalen och rutorna stänger sig själva med samma tangent.
      const inDialog = event.target instanceof Element && event.target.closest('dialog, [role="dialog"]')
      if (event.key === 'Escape' && !event.defaultPrevented && !inDialog) close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [chosen, close])

  return { selection, shown, open: chosen && shown?.key === selection.key, choose: go, close }
}

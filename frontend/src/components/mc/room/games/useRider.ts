import { useCallback, useState } from 'react'
import type { MotorcycleCard } from '../../../../api/types'
import { EASIEST } from './feel'
import { savedRider, saveRider } from './memory'

/** Hojen i spelet: den valda om den finns kvar, annars en snäll att börja med. */
export function riderAmong(bikes: MotorcycleCard[], chosen: string | null): MotorcycleCard | null {
  const find = (slug: string | null) => bikes.find((bike) => bike.slug === slug)
  return find(chosen) ?? find(EASIEST) ?? bikes[0] ?? null
}

/** Hojen man kör i KONtrollförlust. Den syns även på tv:n i rummet. */
export function useRider(bikes: MotorcycleCard[]): [MotorcycleCard | null, (slug: string) => void] {
  const [chosen, setChosen] = useState(savedRider)
  const choose = useCallback((slug: string) => {
    setChosen(slug)
    saveRider(slug)
  }, [])
  return [riderAmong(bikes, chosen), choose]
}

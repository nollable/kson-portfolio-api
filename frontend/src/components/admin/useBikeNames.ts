import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listAdminMotorcycles } from '../../api/adminMotorcycles'
import { nameWithYear, spriteUrl } from '../mc/garage/garageText'

/** Hojarnas namn och pixelbilder efter slug. Innan de har hämtats, eller om hojen är borttagen, visas sluggen utan bild. */
export function useBikeNames() {
  // Samma nyckel som AdminMcPage.
  const { data } = useQuery({ queryKey: ['admin-motorcycles'], queryFn: listAdminMotorcycles, retry: false })
  return useMemo(() => {
    const bikes = new Map((data ?? []).map((bike) => [bike.slug, bike]))
    return {
      bikeOf: (slug: string) => {
        const bike = bikes.get(slug)
        return bike ? nameWithYear(bike) : slug
      },
      spriteOf: (slug: string) => {
        const bike = bikes.get(slug)
        return bike ? spriteUrl(bike) : null
      },
    }
  }, [data])
}

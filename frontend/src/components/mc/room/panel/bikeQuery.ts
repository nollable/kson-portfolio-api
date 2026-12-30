import { queryOptions } from '@tanstack/react-query'
import { getMotorcycle } from '../../../../api/motorcycles'

/** Samma nyckel som på hojsidan, så att den sedan visas direkt. */
export const bikeQuery = (slug: string) => queryOptions({ queryKey: ['motorcycle', slug], queryFn: () => getMotorcycle(slug) })

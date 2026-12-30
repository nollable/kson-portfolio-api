import { Outlet } from 'react-router'
import { NotFound } from '../pages/RouteStates'
import { type Feature, useFeatures } from './features'

interface FeatureRouteProps {
  feature: Feature
}

/** Sidorna härunder finns bara när delen är på i admin. Annars hämtas och räknas inget. */
export default function FeatureRoute({ feature }: FeatureRouteProps) {
  return useFeatures()[feature] ? <Outlet /> : <NotFound />
}

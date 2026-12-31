import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import '../i18n/mc'
import { getMotorcycles } from '../api/motorcycles'
import Garage from '../components/mc/garage/Garage'
import { headingText } from '../components/mc/garage/garageText'
import LatestLog from '../components/mc/garage/LatestLog'
import { usePageTitle } from '../hooks/usePageTitle'
import { usePageView } from '../hooks/useTracking'
import { useGarage } from '../site/garage'
import './McPage.css'

const Room = lazy(() => import('../components/mc/room/Room'))

/** Garaget: hojarna på golvet, de sålda på väggen och det senaste ur byggloggen. Admin väljer om det är rummet eller raden. */
export default function McPage() {
  const { t } = useTranslation('mc')
  const { view } = useGarage()
  const { data, isPending, error } = useQuery({ queryKey: ['motorcycles'], queryFn: getMotorcycles })
  usePageTitle(t('garage.title'))
  usePageView('page:mc')
  const floor = data?.filter(({ status }) => status !== 'SOLD')
  // Utan svar vet vi inte hur många de är.
  const heading = <h1>{headingText(floor?.length)}</h1>

  if (view === 'ROOM' && !error) {
    const loading = <div className="mc-room-loading">{heading}<p className="muted">{t('garage.loading')}</p></div>
    return (
      <div className="mc-room-page">
        {data ? <Suspense fallback={loading}><Room bikes={data} heading={heading} /></Suspense> : loading}
        <div className="container">
          <p className="mc-room-lead">{t('garage.lead')}</p>
          {data && <LatestLog />}
        </div>
      </div>
    )
  }

  let content
  if (isPending) {
    content = <p className="muted">{t('garage.loading')}</p>
  } else if (error) {
    content = <p className="error">{t('garage.error', { message: error.message })}</p>
  } else {
    content = (
      <>
        <Garage floor={floor ?? []} sold={data.filter(({ status }) => status === 'SOLD')} />
        <LatestLog />
      </>
    )
  }

  return (
    <div className="container">
      <div className="mc-page">
        <div className="mc-head">
          <span className="eyebrow">{t('garage.eyebrow')}</span>
          {heading}
          <p>{t('garage.lead')}</p>
        </div>
        {content}
      </div>
    </div>
  )
}

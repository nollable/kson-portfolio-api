import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import '../i18n/mc'
import { getMotorcycles } from '../api/motorcycles'
import Garage from '../components/mc/garage/Garage'
import { headingText } from '../components/mc/garage/garageText'
import LatestLog from '../components/mc/garage/LatestLog'
import { usePageTitle } from '../hooks/usePageTitle'
import { usePageView } from '../hooks/useTracking'
import './McPage.css'

/** Garaget: hojarna på golvet, de sålda på väggen och det senaste ur byggloggen. */
export default function McPage() {
  const { t } = useTranslation('mc')
  const { data, isPending, error } = useQuery({ queryKey: ['motorcycles'], queryFn: getMotorcycles })
  usePageTitle(t('garage.title'))
  usePageView('page:mc')
  const floor = data?.filter(({ status }) => status !== 'SOLD')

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
          {/* Utan svar vet vi inte hur många de är. */}
          <h1>{floor ? headingText(floor.length) : t('garage.title')}</h1>
          <p>{t('garage.lead')}</p>
        </div>
        {content}
      </div>
    </div>
  )
}

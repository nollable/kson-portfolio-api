import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import '../i18n/mc'
import { ApiError } from '../api/client'
import { getMotorcycle } from '../api/motorcycles'
import BikeDetail from '../components/mc/bike/BikeDetail'

const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404

/** En hojs egen sida, /mc/:slug. */
export default function McBikePage() {
  const { t } = useTranslation('mc')
  const { slug = '' } = useParams()
  const { data, error } = useQuery({
    queryKey: ['motorcycle', slug],
    queryFn: () => getMotorcycle(slug),
    // 404 betyder att hojen inte finns, ingen idé att försöka igen.
    retry: (count, err) => !isNotFound(err) && count < 2,
  })

  if (data && !isNotFound(error)) return <div className="container"><BikeDetail key={data.slug} bike={data} /></div>

  let content
  if (isNotFound(error)) {
    content = <h1>{t('bike.notFound')}</h1>
  } else if (error) {
    content = <p className="error">{t('bike.error', { message: error.message })}</p>
  } else {
    content = <p className="muted">{t('bike.loading')}</p>
  }

  return (
    <div className="container">
      <div className="project-state">
        {content}
        <Link viewTransition to="/mc" className="btn ghost">{'\u2190'} {t('bike.back')}</Link>
      </div>
    </div>
  )
}

import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import '../i18n/mc'
import { getMotorcycles } from '../api/motorcycles'

/** Garaget. Än så länge en enkel lista, den ersätts i M1 (docs/PLAN-mc.md). */
export default function McPage() {
  const { t } = useTranslation('mc')
  const { data, isPending, error } = useQuery({ queryKey: ['motorcycles'], queryFn: getMotorcycles })

  let content
  if (isPending) {
    content = <p className="muted">{t('garage.loading')}</p>
  } else if (error) {
    content = <p className="error">{t('garage.error', { message: error.message })}</p>
  } else if (data.length === 0) {
    content = <p className="muted">{t('garage.empty')}</p>
  } else {
    content = <ul>{data.map((m) => <li key={m.slug}><Link viewTransition to={`/mc/${m.slug}`}>{m.name}</Link></li>)}</ul>
  }

  return (
    <div className="container section">
      <h1>{t('garage.title')}</h1>
      {content}
    </div>
  )
}

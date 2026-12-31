import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { getLatestLog } from '../../../../api/motorcycles'
import { logDate, logTitle } from '../../garage/garageText'

/** Samma antal som under garaget, så att svaret räcker till båda. */
const COUNT = 3

/** Mekbänken: det senaste ur alla hojars byggloggar. */
export default function BenchPanel() {
  const { t } = useTranslation('mc')
  const { data, error } = useQuery({ queryKey: ['motorcycle-log', COUNT], queryFn: () => getLatestLog(COUNT) })
  return (
    <>
      <p className="panel-status ok">{t('garage.log.heading')}</p>
      <h2>{t('panel.bench')}</h2>
      <p>{t('panel.benchText')}</p>
      {error && <p className="error">{t('panel.benchError', { message: error.message })}</p>}
      {data?.length === 0 && <p className="muted">{t('panel.benchEmpty')}</p>}
      {data && data.length > 0 && (
        <ul className="panel-log">
          {data.map((entry) => (
            <li key={entry.id}>
              <Link viewTransition to={`/mc/${entry.motorcycleSlug}`}>
                <time dateTime={entry.date}>{logDate(entry.date)}</time>
                <strong>{logTitle(entry)}</strong>
                <span>{entry.motorcycleName}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

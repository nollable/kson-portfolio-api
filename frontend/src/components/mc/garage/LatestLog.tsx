import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { getLatestLog } from '../../../api/motorcycles'
import { trackClick } from '../../../api/stats'
import '../../../i18n/mc'
import { logAnchor } from '../bike/bikeText'
import { logDate, logTitle } from './garageText'
import './LatestLog.css'

const COUNT = 3

/** Det senaste ur alla hojars byggloggar. Syns bara när det finns något att visa. */
export default function LatestLog() {
  const { t } = useTranslation('mc')
  const { data } = useQuery({ queryKey: ['motorcycle-log', COUNT], queryFn: () => getLatestLog(COUNT) })
  if (!data?.length) return null
  return (
    <section className="latest-log" aria-labelledby="latest-log">
      <div>
        <span className="eyebrow">{t('garage.log.eyebrow')}</span>
        <h2 id="latest-log">{t('garage.log.heading')}</h2>
      </div>
      <ul>
        {data.map((entry) => (
          <li key={entry.id}>
            <Link viewTransition to={`/mc/${entry.motorcycleSlug}#${logAnchor(entry.id)}`} onClick={() => trackClick('fun:garage-log')}>
              <time dateTime={entry.date}>{logDate(entry.date)}</time>
              <strong>{logTitle(entry)}</strong>
              <span>{entry.motorcycleName}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

import { useVisitors } from '../../hooks/useVisitors'
import { usePageLoadMs } from '../../hooks/usePageLoadMs'
import { useFeatures } from '../../site/features'
import { loadText, counterDigits, counterLabel } from './footerText'
import { useTranslation } from 'react-i18next'

export default function FooterStats() {
  return useFeatures().visitors ? <CountedStats /> : <LoadTime serverMs={null} />
}

/** API-tiden kommer med räknarens svar, så utan räknare visas bara sidans egen laddtid. */
function LoadTime({ serverMs }: { serverMs: number | null }) {
  const pageMs = usePageLoadMs()
  return (
    <span className="px footer-stat">
      <span className="footer-dot" aria-hidden="true">{'\u25CF'}</span>
      {loadText(pageMs, serverMs)}
    </span>
  )
}

function CountedStats() {
  const { t } = useTranslation()
  const visitors = useVisitors()
  const count = visitors.data?.count
  const digits = counterDigits(count)
  /** Nollorna i början är bara utfyllnad och visas svagare. */
  const lead = digits.findIndex((d) => d !== '0')

  return (
    <>
      <LoadTime serverMs={visitors.data?.serverMs ?? null} />
      <span className="px footer-stat">
        {t('footer.visitors')}
        <span className="digits" aria-hidden="true">
          {digits.map((d, i) => (
            <span key={i} className={i < lead ? 'digit lead' : 'digit'}>{d}</span>
          ))}
        </span>
        <span className="sr-only">{counterLabel(count)}</span>
      </span>
    </>
  )
}

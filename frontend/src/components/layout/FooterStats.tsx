import { useVisitors } from '../../hooks/useVisitors'
import { usePageLoadMs } from '../../hooks/usePageLoadMs'
import { loadText, counterDigits, counterLabel } from './footerText'
import { useTranslation } from 'react-i18next'

export default function FooterStats() {
  const { t } = useTranslation()
  const visitors = useVisitors()
  const pageMs = usePageLoadMs()
  const count = visitors.data?.count

  return (
    <>
      <span className="px footer-stat">
        <span className="footer-dot" aria-hidden="true">{'\u25CF'}</span>
        {loadText(pageMs, visitors.data?.serverMs ?? null)}
      </span>
      <span className="px footer-stat">
        {t('footer.visitors')}
        <span className="digits" aria-hidden="true">
          {counterDigits(count).map((d, i) => (
            <span key={i} className="digit">{d}</span>
          ))}
        </span>
        <span className="sr-only">{counterLabel(count)}</span>
      </span>
    </>
  )
}

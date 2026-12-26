import { trackClick } from '../../api/stats'
import { triggerKonami } from '../../fx/konami'
import FooterStats from './FooterStats'
import { useTranslation } from 'react-i18next'
import { useFeatures } from '../../site/features'

export default function Footer() {
  const { t } = useTranslation()
  const features = useFeatures()
  return (
    <footer className="site-footer">
      <div className="container">
        <span>kson.nu · React + Spring Boot</span>
        <FooterStats />
        {features.robots && (
          <button type="button" className="konami" onClick={() => { trackClick('fun:robot:footer'); triggerKonami() }} aria-label={t('footer.konami')}>{'\u2191\u2191\u2193\u2193\u2190\u2192\u2190\u2192BA'}</button>
        )}
      </div>
    </footer>
  )
}

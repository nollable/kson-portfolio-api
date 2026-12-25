import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import { ignoresOwnVisits, setIgnoreOwnVisits } from '../../api/ownVisits'
import './OwnVisits.css'

/** Reglaget som gör att den här webbläsaren inte räknas i statistiken. */
export default function OwnVisits() {
  const { t } = useTranslation('admin')
  const [ignored, setIgnored] = useState(ignoresOwnVisits)
  return (
    <div className="own-visits">
      <button
        type="button"
        role="switch"
        className="own-switch"
        aria-checked={ignored}
        aria-labelledby="own-visits-label"
        onClick={() => setIgnored(setIgnoreOwnVisits(!ignored))}
      >
        <i aria-hidden="true" />
      </button>
      <p>
        <strong id="own-visits-label">{t('home.own.title')}</strong>
        <span className="muted">{ignored ? t('home.own.on') : t('home.own.off')}</span>
      </p>
    </div>
  )
}

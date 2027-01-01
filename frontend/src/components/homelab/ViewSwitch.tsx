import { useTranslation } from 'react-i18next'

interface ViewSwitchProps {
  /** Synlig text. */
  text: string
  /** Läses upp: vad knappen byter och vilken vy som visas nu. */
  label: string
  onNext: () => void
}

export default function ViewSwitch({ text, label, onNext }: ViewSwitchProps) {
  const { t } = useTranslation()
  return (
    <button type="button" className="btn ghost hl-switch" onClick={onNext} aria-label={label} title={t('homelab.switchHint')}>
      {text}
    </button>
  )
}

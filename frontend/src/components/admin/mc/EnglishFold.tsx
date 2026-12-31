import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface EnglishFoldProps {
  /** Om något av fälten är ifyllt. */
  filled: boolean
  /** Ett fel i ett av fälten. Då är de alltid utfällda. */
  hasError: boolean
  children: ReactNode
}

/** De engelska fälten. De är frivilliga, så de ligger hopfällda för att formuläret ska vara kort. */
export default function EnglishFold({ filled, hasError, children }: EnglishFoldProps) {
  const { t } = useTranslation('adminMc')
  const [open, setOpen] = useState(false)
  return (
    <details className="mc-fold" open={open || hasError} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {t('english.title')} <span className="af-hint">{t(filled ? 'english.filled' : 'english.empty')}</span>
      </summary>
      <div className="af">{children}</div>
    </details>
  )
}

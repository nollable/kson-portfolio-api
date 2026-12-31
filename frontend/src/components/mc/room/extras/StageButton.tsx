import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { spotStyle } from '../spotStyle'

interface StageButtonProps {
  onTrick: () => void
}

/** Runt hojen på vridplattan. */
const AREA = { x: 300, y: 290, width: 130, height: 90 }
const PRESSES = 5
const WORD = 'wheelie'

/** Hojen på vridplattan. Finns bara medan en är ute, så räkningen börjar om för varje hoj. */
export default function StageButton({ onTrick }: StageButtonProps) {
  const { t } = useTranslation('mc')
  const presses = useRef(0)
  const typed = useRef('')
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const elsewhere = event.target instanceof Element && event.target.closest('input, textarea, select, dialog, [role="dialog"]')
      if (elsewhere || event.ctrlKey || event.metaKey || event.altKey) return
      typed.current = (typed.current + event.key.toLowerCase()).slice(-WORD.length)
      if (typed.current !== WORD) return
      typed.current = ''
      onTrick()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onTrick])
  const press = () => {
    presses.current = (presses.current + 1) % PRESSES
    if (presses.current === 0) onTrick()
  }
  return <button type="button" className="room-hotspot" style={spotStyle(AREA)} aria-label={t('extras.stage')} onClick={press} />
}

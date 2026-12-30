import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import BenchPanel from './BenchPanel'
import BikePanel from './BikePanel'
import './Panel.css'
import type { Selection } from './selection'

interface PanelProps {
  /** null innan något har valts. */
  shown: Selection | null
  open: boolean
  onClose: () => void
}

/** Rutan bredvid rummet, eller under det på mobil. Stängd går den inte att nå med tangentbord eller skärmläsare. */
export default function Panel({ shown, open, onClose }: PanelProps) {
  const { t } = useTranslation('mc')
  const close = useRef<HTMLButtonElement>(null)
  const key = open ? shown?.key : undefined
  useEffect(() => {
    if (key) close.current?.focus({ preventScroll: true })
  }, [key])
  return (
    <aside className={open ? 'room-panel is-open' : 'room-panel'} aria-label={t('panel.label')} inert={!open}>
      {shown && (
        <>
          <button type="button" ref={close} onClick={onClose}>
            <span aria-hidden="true">{'\u2190'}</span> {t('panel.close')}
          </button>
          {shown.kind === 'bike' ? <BikePanel key={shown.key} bike={shown.bike} /> : <BenchPanel />}
        </>
      )}
    </aside>
  )
}

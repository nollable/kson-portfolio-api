import { useEffect, useRef } from 'react'
import ContactForm from './ContactForm'
import { useTranslation } from 'react-i18next'

interface ContactDialogProps {
  open: boolean
  onClose: () => void
  directEmail: string
}

/**
 * Formuläret i en modal ruta (<dialog>): webbläsaren sköter fokus, Esc och att resten av sidan inte går att nå.
 * Rutan är alltid monterad, så det som skrivits finns kvar om den stängs och öppnas igen.
 */
export default function ContactDialog({ open, onClose, directEmail }: ContactDialogProps) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.querySelector<HTMLElement>('#cf-name')?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      className="cf-dialog"
      aria-labelledby="cf-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        // Klick på bakgrunden (utanför rutan) stänger.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="cf-dialog-bar">
        <span id="cf-dialog-title" className="cf-dialog-title">
          {t('contactForm.dialogTitle')}
        </span>
        <button type="button" className="cf-dialog-close" aria-label={t('common.close')} onClick={onClose}>
          {'✕'}
        </button>
      </div>
      <ContactForm directEmail={directEmail} onClose={onClose} />
    </dialog>
  )
}

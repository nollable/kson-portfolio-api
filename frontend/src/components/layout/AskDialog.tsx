import { useEffect, useRef } from 'react'
import { answer, useAsked } from '../../hooks/ask'
import './AskDialog.css'

/** Rutan för alla frågor på sidan (hooks/ask.ts). Används en gång, i App. */
export default function AskDialog() {
  const { open, question } = useAsked()
  const ref = useRef<HTMLDialogElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
      // Den ofarliga knappen, så att ett Enter i farten inte kastar något.
      first.current?.focus()
      field.current?.select()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, question])

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      className="cf-dialog ask"
      aria-labelledby="ask-message"
      onClose={() => {
        // Esc. Händelsen kommer lite efteråt, och då kan nästa fråga redan vara öppen.
        if (!ref.current?.open) answer(false)
      }}
      onClick={(e) => {
        // Klick på bakgrunden (utanför rutan) är ett nej.
        if (e.target === e.currentTarget) answer(false)
      }}
      // Sidans genvägar, som Esc i terminalen, ska inte höra tangenterna.
      onKeyDown={(e) => e.stopPropagation()}
    >
      {question && (
        <div className="ask-body">
          <p id="ask-message">{question.message}</p>
          {question.value !== undefined && (
            <input ref={field} className="cf-input" readOnly value={question.value} aria-labelledby="ask-message" />
          )}
          <div className="ask-buttons">
            {question.no !== undefined && (
              <button ref={first} type="button" className="btn ghost" onClick={() => answer(false)}>{question.no}</button>
            )}
            <button type="button" className={`btn primary${question.danger ? ' danger' : ''}`} onClick={() => answer(true)}>
              {question.yes}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}

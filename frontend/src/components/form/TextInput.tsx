import { type ComponentProps, type MouseEvent, type ReactNode, useRef } from 'react'
import './TextInput.css'

type TextElement = HTMLInputElement | HTMLTextAreaElement

/**
 * Tömmer fältet som om användaren hade markerat allt och tryckt Delete. Då körs onChange som vanligt
 * och Ctrl+Z får tillbaka texten.
 */
function clear(field: TextElement) {
  field.focus()
  field.select()
  // execCommand är gammalt men det enda som sparar ångra-historiken. Annars sätts värdet direkt.
  if (document.execCommand('delete') && field.value === '') return
  const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(field, '')
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

function Clearable({ show, field, children }: { show: boolean; field: () => TextElement | null; children: ReactNode }) {
  return (
    <span className={show ? 'clearable has-clear' : 'clearable'}>
      {children}
      {show && (
        // Bara en genväg för mus och finger. Med tangentbord tömmer man fältet direkt, så den hoppas över där.
        <button
          type="button"
          className="clear-btn"
          tabIndex={-1}
          aria-hidden="true"
          onMouseDown={(e: MouseEvent) => e.preventDefault()}
          onClick={() => {
            const element = field()
            if (element) clear(element)
          }}
        >
          ×
        </button>
      )}
    </span>
  )
}

const canClear = (props: { value?: unknown; readOnly?: boolean; disabled?: boolean }) =>
  Boolean(props.value) && !props.readOnly && !props.disabled

/** Ett vanligt textfält med ett kryss som tömmer det. Tar samma props som input. */
export function TextInput(props: Omit<ComponentProps<'input'>, 'ref'>) {
  const ref = useRef<HTMLInputElement>(null)
  return <Clearable show={canClear(props)} field={() => ref.current}><input {...props} ref={ref} /></Clearable>
}

/** Samma sak för textarea. */
export function TextArea(props: Omit<ComponentProps<'textarea'>, 'ref'>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  return <Clearable show={canClear(props)} field={() => ref.current}><textarea {...props} ref={ref} /></Clearable>
}

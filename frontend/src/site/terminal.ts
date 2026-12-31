import { createStore } from './store'

const store = createStore(false)

/** Det som hade fokus när terminalen öppnades. */
let opener: Element | null = null

/** Terminalen öppnas från headern och från datorn i mc-garaget. App visar den, om den är på i admin. */
export function openTerminal(): void {
  opener = document.activeElement
  store.set(true)
}

/** Fokus går tillbaka dit det var, så att man kan fortsätta med tangentbordet. */
export function closeTerminal(): void {
  store.set(false)
  if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
  opener = null
}

export const useTerminal = store.useValue

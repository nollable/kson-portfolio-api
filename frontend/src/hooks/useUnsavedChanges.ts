import { useEffect, useState } from 'react'
import { useBlocker } from 'react-router'
import i18n from '../i18n'
import { ask } from './ask'

interface Place {
  pathname: string
  search: string
}

/** Om formuläret försvinner när man går från en adress till en annan. */
type Leaves = (from: Place, to: Place) => boolean

/** Ankare och filter i adressen byter inte sida, så där ligger formuläret kvar. */
const leavesPage: Leaves = (from, to) => from.pathname !== to.pathname

/** För formulär på en flik som står i adressen (?tab=). */
export const leavesTab: Leaves = (from, to) => leavesPage(from, to) || from.search !== to.search

/**
 * Alla ändrade formulär som är öppna. En sida kan ha flera, men routern klarar bara en spärr åt gången.
 * Därför ligger de här, och den enda spärren sitter i App (useLeaveGuard).
 */
const changed = new Map<symbol, Leaves>()

const askOnUnload = (e: BeforeUnloadEvent) => e.preventDefault()

/** Lyssnar bara när något är ändrat. Annars kan webbläsaren inte spara sidan för bakåtknappen. */
function listen() {
  if (changed.size > 0) window.addEventListener('beforeunload', askOnUnload)
  else window.removeEventListener('beforeunload', askOnUnload)
}

/** Anmäler ett ändrat formulär. Svaret tar bort det igen. */
export function addUnsavedChanges(leaves: Leaves = leavesPage): () => void {
  const id = Symbol('form')
  changed.set(id, leaves)
  listen()
  return () => {
    changed.delete(id)
    listen()
  }
}

/** För mailto-länkar: webbläsaren tror att man lämnar sidan, men den ligger kvar. */
export function openMailWithoutAsking(): void {
  window.removeEventListener('beforeunload', askOnUnload)
  setTimeout(listen, 500)
}

/** Glömmer allt som är ändrat. Anropas när koden själv byter sida efter att ha sparat eller tagit bort. */
export function forgetUnsavedChanges(): void {
  changed.clear()
  listen()
}

/** Om webbläsaren frågar innan sidan lämnas. */
export const hasUnsavedChanges = (): boolean => changed.size > 0

export const losesChanges: Leaves = (from, to) => [...changed.values()].some((leaves) => leaves(from, to))

/**
 * Frågar innan man lämnar formuläret. Länkar inom sidan får vår egen ruta. När fliken stängs eller laddas om
 * är det webbläsarens, för den går inte att byta ut.
 */
export function useUnsavedChanges(dirty: boolean, leaves: Leaves = leavesPage): void {
  useEffect(() => (dirty ? addUnsavedChanges(leaves) : undefined), [dirty, leaves])
}

/** Spärren för länkar inom sidan och bakåtknappen. Används en gång, i App. */
export function useLeaveGuard(): void {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => losesChanges(currentLocation, nextLocation))
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    let current = true
    void ask({ message: i18n.t('common.unsaved'), yes: i18n.t('common.leave'), no: i18n.t('common.stay'), danger: true }).then((yes) => {
      // Backar man medan rutan är öppen kommer en ny fråga, och då gäller inte svaret på den gamla.
      if (!current) return
      if (yes) blocker.proceed()
      else blocker.reset()
    })
    return () => {
      current = false
    }
  }, [blocker])
}

/**
 * För formulär som fälls ihop på samma sida, där routern inget märker. Formuläret får onChanged och berättar med
 * useReportChanges om något är ändrat. mayClose frågar bara då.
 */
export function useCloseGuard() {
  const [changed, setChanged] = useState(false)
  const mayClose = async () => !changed || ask({
    message: i18n.t('common.unsavedClose'), yes: i18n.t('common.closeAnyway'), no: i18n.t('common.keepWriting'), danger: true,
  })
  return { onChanged: setChanged, mayClose }
}

/** Berättar för useCloseGuard om formuläret är ändrat. Ett formulär som har försvunnit är det inte. */
export function useReportChanges(changed: boolean, onChanged: (changed: boolean) => void): void {
  useEffect(() => {
    onChanged(changed)
    return () => onChanged(false)
  }, [changed, onChanged])
}

const asText = (value: unknown) => JSON.stringify(value, (_, part: unknown) => (part === '' ? null : part))

/** Om fälten skiljer sig. Ett tömt fält är samma sak som ett som aldrig har fyllts i. */
export const isChanged = <T>(saved: T, form: T): boolean => asText(saved) !== asText(form)

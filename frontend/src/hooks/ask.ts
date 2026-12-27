import { useSyncExternalStore } from 'react'

export interface Question {
  message: string
  /** Knappen som gör det man frågar om. */
  yes: string
  /** Knappen som låter allt vara. Utan den finns bara en knapp. */
  no?: string
  /** Röd ja-knapp, för sådant som inte går att ångra. */
  danger?: boolean
  /** En text att kopiera för hand, i ett markerat fält. */
  value?: string
}

interface Asked {
  open: boolean
  /** Ligger kvar när rutan stängs, så att texten inte försvinner medan den tonar ut. */
  question: Question | null
}

let asked: Asked = { open: false, question: null }
let resolve: (yes: boolean) => void = () => {}
const listeners = new Set<() => void>()

function show(next: Asked) {
  asked = next
  listeners.forEach((listener) => listener())
}

/** Sidans egen window.confirm. Rutan är AskDialog i App. En ny fråga medan en annan är öppen betyder nej på den gamla. */
export function ask(question: Question): Promise<boolean> {
  resolve(false)
  return new Promise((done) => {
    resolve = done
    show({ open: true, question })
  })
}

/** Svaret från rutan. Bara det första räknas. */
export function answer(yes: boolean): void {
  if (!asked.open) return
  show({ ...asked, open: false })
  resolve(yes)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useAsked = (): Asked => useSyncExternalStore(subscribe, () => asked)

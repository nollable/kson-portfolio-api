import { useSyncExternalStore } from 'react'

/** Ett värde som finns utanför React, så att det kan sättas innan sidan ritas. useValue ritar om när det ändras. */
export function createStore<T>(initial: T) {
  let current = initial
  const listeners = new Set<() => void>()
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  const snapshot = () => current
  return {
    set: (next: T) => {
      current = next
      listeners.forEach((listener) => listener())
    },
    useValue: () => useSyncExternalStore(subscribe, snapshot, snapshot),
  }
}

/**
 * Ett slumpat id per flik (sessionStorage) som skickas med besök och händelser. Det skiljer två personer
 * bakom samma IP åt (t.ex. hemma) och ett inkognitofönster från ett vanligt. Det säger inget om vem någon är
 * och försvinner när fliken stängs.
 */
const KEY = 'kson:session'

export function randomId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Flikens id, skapas första gången. null om sessionStorage saknas (då skiljer backend bara på IP). */
export function sessionId(): string | null {
  try {
    let id = sessionStorage.getItem(KEY)
    if (!id) {
      id = randomId()
      sessionStorage.setItem(KEY, id)
    }
    return id
  } catch {
    return null
  }
}

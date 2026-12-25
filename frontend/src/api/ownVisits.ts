/**
 * Dina egna besök. När flaggan är satt i en webbläsare skickar den varken besök, klick eller sidvisningar.
 * Den ligger i localStorage, så den gäller bara den webbläsaren och måste slås på en gång per enhet.
 */
const KEY = 'kson:own-visits'

export function ignoresOwnVisits(): boolean {
  try {
    return localStorage.getItem(KEY) === 'ignore'
  } catch {
    return false
  }
}

/** Ger tillbaka vad som faktiskt gäller efteråt, om webbläsaren inte tillåter lagring. */
export function setIgnoreOwnVisits(ignore: boolean): boolean {
  try {
    if (ignore) localStorage.setItem(KEY, 'ignore')
    else localStorage.removeItem(KEY)
  } catch {
    // Se ovan.
  }
  return ignoresOwnVisits()
}

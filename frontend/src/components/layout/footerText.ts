// Given fil (fas 3): texterna i footern. Ändra inte i tasks.

import i18n from '../../i18n'

/** Antal siffror i räknaren, som i mockupen (000427). */
const DIGITS = 6

function formatMs(ms: number): string {
  return ms < 10 ? ms.toFixed(1) : String(Math.round(ms))
}

/** "Sidan laddades på 42 ms från Pi:n · API 3.2 ms". Medan sidan laddar: "Mäter laddtiden...". */
export function loadText(pageMs: number | null, serverMs: number | null): string {
  if (pageMs === null) return i18n.t('footer.measuring')
  const api = serverMs === null ? '' : ` · API ${formatMs(serverMs)} ms`
  return `${i18n.t('footer.loaded', { ms: pageMs })}${api}`
}

/** 427 -> ['0','0','0','4','2','7']. Okänt antal (laddar eller fel) -> sex streck. */
export function counterDigits(count: number | undefined): string[] {
  if (count === undefined) return Array<string>(DIGITS).fill('-')
  return String(count).padStart(DIGITS, '0').split('')
}

/** Text för skärmläsare, eftersom siffrorna är dolda för dem. */
export function counterLabel(count: number | undefined): string {
  return count === undefined ? i18n.t('footer.unknownCount') : String(count)
}

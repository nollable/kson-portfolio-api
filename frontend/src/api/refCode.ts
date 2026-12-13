/** Spårbara länkar: kson.nu/?r=volvo. Koden skickas med besöket och tas sedan bort ur adressfältet. */
const PARAM = 'r'

/** Länkkoden ur adressen, eller null. Backend kontrollerar formatet. */
export function readRefCode(): string | null {
  const code = new URLSearchParams(window.location.search).get(PARAM)?.trim()
  return code ? code : null
}

/** search-delen utan r, med ? först om något finns kvar. null om adressen inte har någon r. */
export function searchWithoutRefCode(search: string): string | null {
  const params = new URLSearchParams(search)
  if (!params.has(PARAM)) return null
  params.delete(PARAM)
  const rest = params.toString()
  return rest ? `?${rest}` : ''
}

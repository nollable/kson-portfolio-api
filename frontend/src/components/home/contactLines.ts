/** Repliker i pratbubblan. Klick på figuren bläddrar vidare. */
const LINES = ['hello', 'nerd', 'build', 'before', 'reach', 'psst'] as const

/** psst handlar om roboten i headern, så den hoppas över när robotarna är av. */
export const contactLines = (robots: boolean) => LINES.filter((line) => robots || line !== 'psst')

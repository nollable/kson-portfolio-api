import type { Translated } from '../../api/types'
import en from '../../i18n/locales/en.json'
import sv from '../../i18n/locales/sv.json'

/** Standardrepliken om roboten i headern. */
const isAboutRobot = (line: Translated) => line.sv === sv.contact.lines.psst || line.en === en.contact.lines.psst

/** Pratbubblans repliker. Den om roboten hoppas över när robotarna är av. */
export const contactLines = (lines: Translated[], robots: boolean) => lines.filter((line) => robots || !isAboutRobot(line))

// Mc-sidornas texter. Importeras bara härifrån mc-sidorna, så startsidan laddar aldrig ner dem.
import { addPageTexts } from '../site/texts'
import en from './locales/mc.en.json'
import sv from './locales/mc.sv.json'

// satisfies: saknas en text i mc.en.json blir det ett fel i npm run build
addPageTexts('mc', { sv, en: en satisfies typeof sv })

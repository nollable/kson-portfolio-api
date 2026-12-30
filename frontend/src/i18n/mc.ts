// Mc-sidornas texter. Importeras bara härifrån mc-sidorna, så startsidan laddar aldrig ner dem.
import i18n from './index'
import en from './locales/mc.en.json'
import sv from './locales/mc.sv.json'

i18n.addResourceBundle('sv', 'mc', sv)
// satisfies: saknas en text i mc.en.json blir det ett fel i npm run build
i18n.addResourceBundle('en', 'mc', en satisfies typeof sv)

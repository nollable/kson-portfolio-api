// Adminsidornas texter. Importeras bara härifrån adminsidorna, så besökare laddar aldrig ner dem.
import i18n from './index'
import en from './locales/admin.en.json'
import sv from './locales/admin.sv.json'

i18n.addResourceBundle('sv', 'admin', sv)
// satisfies: saknas en text i admin.en.json blir det ett fel i npm run build
i18n.addResourceBundle('en', 'admin', en satisfies typeof sv)

/** För vanliga funktioner utanför React. Följer det valda språket. */
export const ta = i18n.getFixedT(null, 'admin')

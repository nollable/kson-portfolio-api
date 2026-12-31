// Texterna på mc-sidorna i admin. Importeras bara härifrån de sidorna.
import i18n from './index'
import en from './locales/admin.mc.en.json'
import sv from './locales/admin.mc.sv.json'

i18n.addResourceBundle('sv', 'adminMc', sv)
// satisfies: saknas en text i admin.mc.en.json blir det ett fel i npm run build
i18n.addResourceBundle('en', 'adminMc', en satisfies typeof sv)

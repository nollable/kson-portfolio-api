import 'i18next'
import type adminMcSv from './locales/admin.mc.sv.json'
import type adminSv from './locales/admin.sv.json'
import type mcSv from './locales/mc.sv.json'
import type sv from './locales/sv.json'

// Talar om för TypeScript vilka nycklar som finns. Då får t('...') förslag i
// editorn, och en felstavad nyckel blir ett fel i npm run build.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof sv; admin: typeof adminSv; mc: typeof mcSv; adminMc: typeof adminMcSv }
  }
}

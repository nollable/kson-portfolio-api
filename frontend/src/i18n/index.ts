import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import sv from './locales/sv.json'

export type Language = 'sv' | 'en'

export const DEFAULT_LANGUAGE: Language = 'sv'

const STORAGE_KEY = 'language'

// Läses innan React har startat, så att sidan inte hinner blinka till på fel språk.
function savedLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

i18n.on('languageChanged', (language) => {
  // <html lang> talar om språket för skärmläsare och webbläsarens översättning.
  document.documentElement.lang = language
  // Projektsidan sätter sedan tillbaka projektets namn (useProject).
  document.title = i18n.t('meta.title')
  document.querySelector('meta[name="description"]')?.setAttribute('content', i18n.t('meta.description'))
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Blockerad lagring: valet gäller bara den här sidvisningen.
  }
})

void i18n.use(initReactI18next).init({
  resources: {
    sv: { translation: sv },
    // satisfies: saknas en text i en.json blir det ett fel i npm run build
    en: { translation: en satisfies typeof sv },
  },
  lng: savedLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  // Utan detta laddas texterna först efter en timeout, och de vanliga funktionerna hinner fråga för tidigt.
  initAsync: false,
  interpolation: {
    escapeValue: false, // React skyddar redan mot HTML i texten
    // Inga texter hänvisar till varandra med $t(...). Står det i en text från admin ska det visas som det skrevs.
    nestingPrefix: '\0',
  },
})

export default i18n

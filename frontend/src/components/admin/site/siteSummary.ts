import type { TFunction } from 'i18next'
import type { Translated } from '../../../api/types'
import { type Outfit, SLOTS } from '../../../site/clothes'
import { FEATURES } from '../../../site/features'
import { GARAGE_ITEMS } from '../../../site/garage'
import { currentTheme } from '../../../site/theme'
import { pick } from '../../../site/translated'
import { shortDay } from '../statsView'
import type { Card, SiteForm, TextKey } from './siteForm'
import { standardText } from './siteTexts'

interface SummaryContext {
  /** Adminsidans texter. */
  t: TFunction<'admin'>
  /** Startsidans texter, där temana och situationerna har sina namn. */
  site: TFunction
  language: string
  now: number
  /** Det figuren har på sig just nu, med tema och väder inräknat. */
  outfit: Outfit
}

/** Det som är valt i ett kort, på en rad. Tomt när det inte finns något att visa. */
export function cardSummary(card: Card, form: SiteForm, { t, site, language, now, outfit }: SummaryContext): string {
  const text = (value: Translated) => pick(value, language).trim()
  /** Ett tömt fält visar standardtexten, precis som på sidan. */
  const shown = (key: TextKey) => {
    const [own, standard] = [form.texts[key], standardText(key)]
    return text({ sv: own.sv.trim() || standard.sv, en: own.en.trim() || standard.en })
  }
  const joined = (parts: string[]) => parts.filter(Boolean).join(' · ')
  const counted = (on: number, all: number) => (on === all ? t('site.summary.allOn') : t('site.summary.someOn', { on, all }))
  const listed = (count: number, content: string) => (count === 0 ? t('site.summary.empty') : joined([t('site.summary.items', { count }), content]))

  switch (card) {
    case 'theme': {
      const theme = currentTheme(form.theme, now)
      if (theme === null) return t('site.theme.modes.NEUTRAL')
      return t(form.theme.mode === 'AUTO' ? 'site.summary.themeByDate' : 'site.summary.themeFixed', { theme: site(`themes.${theme}`) })
    }
    case 'figure': {
      const clothes = SLOTS.toReversed().flatMap((slot) => outfit[slot] ?? []).map((garment) => t(`site.figure.clothes.${garment}`))
      const worn = clothes.length > 0 ? clothes.join(', ') : t('site.summary.tshirt')
      return joined([worn, t(form.weather ? 'site.summary.weatherOn' : 'site.summary.weatherOff')])
    }
    case 'lines':
      return form.lines.length === 0 ? t('site.summary.noLines') : t('site.summary.lines', { count: form.lines.length })
    case 'situation': {
      const { type, until, then, custom } = form.situation
      const name = (situation: typeof type) =>
        (situation === 'CUSTOM' ? (custom && text(custom)) || t('site.situation.custom') : site(`situation.${situation}.label`))
      return until && then ? t('site.summary.until', { now: name(type), day: shortDay(until), then: name(then) }) : name(type)
    }
    case 'hero': return shown('hero.title')
    case 'about': return shown('about.heading')
    case 'contact': return joined([shown('contact.name'), shown('contact.intro')])
    case 'garage': return joined([shown('mc.garage.ownHeading') || t('site.summary.ownHeading'), shown('mc.garage.lead')])
    case 'bike': return joined([shown('mc.bike.fuse.title'), shown('mc.bike.gallery.title'), shown('mc.bike.log.title')])
    case 'timeline': {
      const last = form.timeline.at(-1)
      return listed(form.timeline.length, last ? t('site.summary.last', { title: text(last.value.title) }) : '')
    }
    case 'offline': return listed(form.offline.length, form.offline.map(({ value }) => text(value)).filter(Boolean).join(', '))
    case 'sections': {
      const names = (visible: boolean) => form.sections.filter((section) => section.visible === visible).map(({ id }) => t(`site.sections.names.${id}`))
      const hidden = names(false)
      return joined([names(true).join(', '), hidden.length > 0 ? t('site.summary.hidden', { names: hidden.join(', ') }) : ''])
    }
    case 'features': {
      const on = FEATURES.filter((name) => form.features[name]).length
      return counted(on, FEATURES.length)
    }
    case 'room': {
      const { view, style, decor, items } = form.garage
      if (view === 'CLASSIC') return t('site.room.views.CLASSIC')
      const on = GARAGE_ITEMS.filter((item) => items[item]).length
      return joined([
        t('site.room.views.ROOM'), t(`site.room.styles.${style}`), t(decor ? 'site.summary.decorOn' : 'site.summary.decorOff'),
        t('site.summary.things', { things: counted(on, GARAGE_ITEMS.length) }),
      ])
    }
  }
}

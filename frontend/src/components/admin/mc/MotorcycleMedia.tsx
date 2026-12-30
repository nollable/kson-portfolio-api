import { useTranslation } from 'react-i18next'

const PLACES = ['gallery', 'sprite', 'log'] as const

/**
 * Platserna för galleri, pixelbild och logg, som M6 fyller (docs/PLAN-mc.md). De ligger utanför formuläret,
 * eftersom de sparas för sig och loggen har ett eget formulär.
 */
export default function MotorcycleMedia() {
  const { t } = useTranslation('adminMc')
  return PLACES.map((place) => (
    <section key={place} id={place} className="admin-card" aria-labelledby={`${place}-title`}>
      <h2 id={`${place}-title`}>{t(`${place}.title`)}</h2>
      <p className="muted">{t(`${place}.placeholder`)}</p>
    </section>
  ))
}

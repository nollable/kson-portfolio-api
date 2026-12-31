import { useTranslation } from 'react-i18next'
import { type Garage, GARAGE_ITEMS } from '../../../site/garage'

const VIEWS = ['CLASSIC', 'ROOM'] as const satisfies Garage['view'][]
const STYLES = ['AUTO', 'KSON', 'BRICK', 'NEON'] as const satisfies Garage['style'][]

interface GarageFieldsProps {
  value: Garage
  onChange: (value: Garage) => void
}

/** Hur garaget ser ut: vyn, stilen, pyntet och prylarna. */
export default function GarageFields({ value, onChange }: GarageFieldsProps) {
  const { t } = useTranslation('admin')
  const { view, style, decor, items } = value
  return (
    <>
      <div className="site-languages">
        <label className="af-field">
          <span className="af-label">{t('site.room.view')}</span>
          <select value={view} onChange={(e) => onChange({ ...value, view: e.target.value as Garage['view'] })}>
            {VIEWS.map((name) => <option key={name} value={name}>{t(`site.room.views.${name}`)}</option>)}
          </select>
        </label>
        <label className="af-field">
          <span className="af-label">{t('site.room.style')}</span>
          <select value={style} onChange={(e) => onChange({ ...value, style: e.target.value as Garage['style'] })}>
            {STYLES.map((name) => <option key={name} value={name}>{t(`site.room.styles.${name}`)}</option>)}
          </select>
        </label>
      </div>
      <span className="af-hint">{t(view === 'CLASSIC' ? 'site.room.classicHint' : 'site.room.styleHint')}</span>
      <label className="af-check">
        <input type="checkbox" role="switch" checked={decor} onChange={(e) => onChange({ ...value, decor: e.target.checked })} />
        {t('site.room.decor')}
      </label>
      <span className="af-label" id="site-room-items">{t('site.room.items')}</span>
      <div className="site-features" role="group" aria-labelledby="site-room-items">
        {GARAGE_ITEMS.map((item) => (
          <label key={item} className="af-check">
            <input type="checkbox" role="switch" checked={items[item]}
              onChange={(e) => onChange({ ...value, items: { ...items, [item]: e.target.checked } })} />
            {t(`site.room.item.${item}`)}
          </label>
        ))}
      </div>
    </>
  )
}

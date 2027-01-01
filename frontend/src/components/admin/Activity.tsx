import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AreaStats } from '../../api/types'
import './Activity.css'
import { areaItems, type ClickItem, percent, ratio, type TitleOf, topItem } from './statsView'
import { useMachineNames } from './useMachineNames'

/** Så många rader syns innan man trycker på Visa fler. */
const SHOWN = 5

interface ActivityProps {
  areas: AreaStats[]
  titleOf: TitleOf
  bikeOf: TitleOf
  spriteOf: (slug: string) => string | null
}

/** Vad besökarna gör, per del av sajten: hur många som kom dit, hur många som klickade, och på vad. */
export default function Activity({ areas, titleOf, bikeOf, spriteOf }: ActivityProps) {
  const { t } = useTranslation('admin')
  const machineOf = useMachineNames()
  const top = topItem(areas, titleOf, bikeOf, machineOf)
  return (
    <div className="act">
      {top && (
        <div className="admin-card act-top">
          <span className="muted">{t('stats.activity.top')}</span>
          <p>
            <ItemName item={top} spriteOf={spriteOf} />
            <span>{t('stats.activity.times', { count: top.count })}</span>
          </p>
        </div>
      )}
      {areas.map((area, i) => (
        <Area key={area.id} area={area} items={areaItems(area, titleOf, bikeOf, machineOf)} startsOpen={i === 0} spriteOf={spriteOf} />
      ))}
      <p className="muted act-hint">{t('stats.activity.hint')}</p>
    </div>
  )
}

interface AreaProps {
  area: AreaStats
  items: ClickItem[]
  startsOpen: boolean
  spriteOf: (slug: string) => string | null
}

function Area({ area, items, startsOpen, spriteOf }: AreaProps) {
  const { t } = useTranslation('admin')
  const [all, setAll] = useState(false)
  const { reached, clickers, previousClickers } = area
  const delta = clickers - previousClickers
  const shown = all ? items : items.slice(0, SHOWN)
  const hidden = items.length - shown.length
  const max = items[0]?.count ?? 1
  return (
    <details className="act-area" open={startsOpen}>
      <summary>
        <span className="act-name">{t(`stats.activity.area.${area.id}`)}</span>
        {(clickers > 0 || previousClickers > 0) && (
          <span className={`act-delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}`}>
            {delta === 0 ? t('stats.activity.same') : t('stats.activity.vs', { delta: delta > 0 ? `+${delta}` : `\u2212${-delta}` })}
          </span>
        )}
        <span className="act-reached">
          {reached === 0 ? t('stats.activity.nobody') : t('stats.activity.reached', { reached, clickers, share: percent(ratio(clickers, reached)) })}
        </span>
      </summary>
      <div className="act-body">
        {items.length === 0 ? <p className="muted">{t('stats.activity.noClicks')}</p> : (
          <ul className="admin-list">
            {shown.map((item) => (
              <li key={item.key} className="admin-row">
                <span className="label">
                  <ItemName item={item} spriteOf={spriteOf} />
                  {item.detail && <span className="muted st-detail"> {item.detail}</span>}
                </span>
                <span className="count">{item.count}</span>
                <span className="admin-meter" aria-hidden="true"><span style={{ width: `${(item.count / max) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
        )}
        {hidden > 0 && <button type="button" className="inbox-btn" onClick={() => setAll(true)}>{t('stats.activity.more', { count: hidden })}</button>}
      </div>
    </details>
  )
}

function ItemName({ item, spriteOf }: { item: ClickItem; spriteOf: (slug: string) => string | null }) {
  const sprite = item.bike ? spriteOf(item.bike) : null
  return (
    <>
      {sprite && <img className="act-bike" src={sprite} alt="" width={45} height={24} />}
      {item.label}
    </>
  )
}

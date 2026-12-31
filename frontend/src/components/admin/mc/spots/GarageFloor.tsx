import { type CSSProperties, type KeyboardEvent, type MouseEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AdminMotorcycle, GarageSpot } from '../../../../api/types'
import { nameWithYear, spriteUrl } from '../../../mc/garage/garageText'
import { FLOOR, nextSpot, put, type Spots, spotsOf } from './floor'
import { type Target, useFloorDrag } from './useFloorDrag'
import './spots.css'

interface GarageFloorProps {
  bikes: AdminMotorcycle[]
  /** Något sparas, så inget går att flytta just nu. */
  busy: boolean
  saving: boolean
  /** news säger vad som hände, för skärmläsare. */
  onChange: (spots: Spots, news: string) => void
}

const spotId = (spot: GarageSpot) => `floor-${spot}`
const outsideId = (slug: string) => `floor-outside-${slug}`

/** Var hojarna står i garaget. Dra en hoj till en plats, eller välj först hojen och sedan platsen. */
export default function GarageFloor({ bikes, busy, saving, onChange }: GarageFloorProps) {
  const { t } = useTranslation('adminMc')
  /** Slugen på hojen som ska flyttas med nästa tryck. */
  const [picked, setPicked] = useState<string | null>(null)
  const spots = spotsOf(bikes)
  const unsold = bikes.filter(({ status }) => status !== 'SOLD')
  const bikeAt = (spot: GarageSpot) => unsold.find((bike) => bike.garageSpot === spot)
  const outside = unsold.filter((bike) => !bike.garageSpot)

  const drop = (slug: string, target: Target) => {
    setPicked(null)
    const bike = unsold.find((other) => other.slug === slug)
    if (!bike || busy || bike.garageSpot === target) return
    const name = nameWithYear(bike)
    const other = target && bikeAt(target)
    const names = { name, other: other ? nameWithYear(other) : '', place: target ? t(`floor.place.${target}`) : '' }
    const news = !target ? 'floor.removed' : !other ? 'floor.stands' : bike.garageSpot ? 'floor.swapped' : 'floor.replaced'
    onChange(put(spots, slug, target), t(news, names))
  }

  const { drag, placeRef, bikeProps, endsDrag, cancel } = useFloorDrag(drop, busy)
  const moving = unsold.find((bike) => bike.slug === (drag?.slug ?? picked))

  /** Ett tryck väljer en hoj, och nästa ställer den på platsen som trycktes. */
  const press = (e: MouseEvent, bike: AdminMotorcycle | undefined, target: Target) => {
    if (endsDrag(e) || busy) return
    if (picked && picked !== bike?.slug) drop(picked, target)
    else setPicked(picked ? null : bike?.slug ?? null)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    setPicked(null)
    cancel()
  }
  const onArrow = (e: KeyboardEvent, spot: GarageSpot) => {
    const next = nextSpot(spot, e.key)
    if (!next) return
    e.preventDefault()
    document.getElementById(spotId(next))?.focus()
  }
  const removePicked = () => {
    if (!picked) return
    drop(picked, null)
    // Knappen försvinner, så fokus följer med hojen.
    window.setTimeout(() => document.getElementById(outsideId(picked))?.focus(), 50)
  }

  const styleOf = (bike: AdminMotorcycle): CSSProperties | undefined =>
    (drag?.slug === bike.slug ? { transform: `translate(${drag.x}px, ${drag.y}px)` } : undefined)
  const classOf = (bike: AdminMotorcycle | undefined, target: Target) => [
    'floor-place',
    bike && 'has-bike',
    bike && bike === moving && (drag ? 'is-dragged' : 'is-picked'),
    moving && bike !== moving && 'can-drop',
    drag && drag.over === target && target !== null && bike !== moving && 'is-over',
  ].filter(Boolean).join(' ')
  const picture = (bike: AdminMotorcycle) => (
    <span className="floor-bike" style={styleOf(bike)}>
      <img src={spriteUrl(bike)} alt="" width={120} height={64} draggable={false} />
    </span>
  )

  const place = (spot: GarageSpot) => {
    const bike = bikeAt(spot)
    const where = t(`floor.place.${spot}`)
    const other = moving && moving !== bike ? moving : null
    const label = other
      ? t(bike ? 'floor.swapAt' : 'floor.putAt', { name: nameWithYear(other), other: bike ? nameWithYear(bike) : '', place: where })
      : t('floor.bikeAt', { name: bike ? nameWithYear(bike) : t('floor.free'), place: where })
    const useless = busy || (!bike && !moving)
    return (
      <button
        key={spot}
        id={spotId(spot)}
        ref={placeRef(spot)}
        type="button"
        className={`${classOf(bike, spot)} floor-${spot.toLowerCase().replace('_', '-')}`}
        aria-label={label}
        aria-pressed={bike ? bike.slug === picked : undefined}
        aria-disabled={useless || undefined}
        tabIndex={bike || moving ? undefined : -1}
        onClick={(e) => press(e, bike, spot)}
        onKeyDown={(e) => onArrow(e, spot)}
        {...(bike && bikeProps(bike.slug))}
      >
        <span className="floor-where">{where}</span>
        {bike && picture(bike)}
        <span className="floor-name">{bike ? nameWithYear(bike) : t('floor.free')}</span>
      </button>
    )
  }

  return (
    <section className="admin-card floor" aria-labelledby="floor-title" onKeyDown={onKeyDown}>
      <h2 id="floor-title">{t('floor.title')}</h2>
      <p className="af-hint floor-hint" role="status">
        {saving ? t('floor.saving') : picked && moving ? t('floor.pick', { name: nameWithYear(moving) }) : t('floor.hint')}
      </p>
      <div className={drag ? 'floor-plan is-sorting' : 'floor-plan'}>
        {FLOOR.flat().map((spot) => spot && place(spot))}
        <span className="floor-turntable" aria-hidden="true" />
      </div>
      <div ref={placeRef(null)} className={drag?.over === null && moving?.garageSpot ? 'floor-outside is-over' : 'floor-outside'}>
        <h3>{t('floor.outside')}</h3>
        <span className="af-hint">{t(outside.length > 0 ? 'floor.outsideHint' : 'floor.allPlaced')}</span>
        <div className="floor-tray">
          {outside.map((bike) => (
            <button
              key={bike.slug}
              id={outsideId(bike.slug)}
              type="button"
              className={classOf(bike, null).replace(' can-drop', '')}
              aria-label={t('floor.bikeOutside', { name: nameWithYear(bike) })}
              aria-pressed={bike.slug === picked}
              aria-disabled={busy || undefined}
              // Här finns inget att byta med, så ett tryck väljer alltid den här hojen.
              onClick={(e) => { if (!endsDrag(e) && !busy) setPicked(picked === bike.slug ? null : bike.slug) }}
              {...bikeProps(bike.slug)}
            >
              {picture(bike)}
              <span className="floor-name">{nameWithYear(bike)}</span>
            </button>
          ))}
          {picked && moving?.garageSpot && (
            <button type="button" className="ap-btn" onClick={removePicked}>{t('floor.remove')}</button>
          )}
          {picked && <button type="button" className="ap-btn" onClick={() => setPicked(null)}>{t('floor.cancel')}</button>}
        </div>
      </div>
    </section>
  )
}

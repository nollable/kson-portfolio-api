import { type CSSProperties, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { AdminMotorcycle, MotorcycleStatus } from '../../../api/types'
import '../../../i18n/adminMc'
import { logDate } from '../../mc/bike/bikeText'
import { nameWithYear, soldText, spriteUrl } from '../../mc/garage/garageText'
import DragHandle from '../DragHandle'
import RowMenu from '../RowMenu'
import { useDragSort } from '../useDragSort'
import { type GroupName, moveRange } from './motorcycleOrder'

const BADGES: Record<MotorcycleStatus, string> = {
  RIDING: 'badge live',
  DONE: 'badge live',
  IN_PROGRESS: 'badge progress',
  RENOVATING: 'badge progress',
  PLANNED: 'badge progress',
  SOLD: 'badge archived',
}

interface GroupProps {
  group: GroupName
  bikes: AdminMotorcycle[]
  busy: boolean
  handleId: (slug: string) => string
  onMove: (from: number, to: number) => void
  onSold: (bike: AdminMotorcycle) => void
  onDelete: (bike: AdminMotorcycle) => void
}

/** Garaget eller de sålda. Man drar bara inom en grupp. */
export default function MotorcycleGroup({ group, bikes, busy, handleId, onMove, onSold, onDelete }: GroupProps) {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort(onMove, busy)
  if (bikes.length === 0) return null
  const canMove = (index: number) => {
    const [first, last] = moveRange(bikes, index)
    return first < last
  }
  return (
    <section className="ap-group">
      <h2>{t(`list.group.${group}`)}</h2>
      {group === 'sold' && bikes.length > 1 && <p className="mc-sold-note muted">{t('list.soldOrder')}</p>}
      <ul className={draggedIndex === null ? 'ap-list' : 'ap-list is-sorting'} ref={listRef}>
        {bikes.map((bike, i) => (
          <MotorcycleRow
            key={bike.slug}
            bike={bike}
            busy={busy}
            dragged={i === draggedIndex}
            style={rowStyle(i)}
            handleId={handleId(bike.slug)}
            handle={canMove(i) ? handleProps(i) : null}
            onSold={() => onSold(bike)}
            onDelete={() => onDelete(bike)}
          />
        ))}
      </ul>
    </section>
  )
}

interface RowProps {
  bike: AdminMotorcycle
  busy: boolean
  dragged: boolean
  style: CSSProperties | undefined
  handleId: string
  /** null när hojen inte har någon plats att flytta till. */
  handle: ReturnType<ReturnType<typeof useDragSort>['handleProps']> | null
  onSold: () => void
  onDelete: () => void
}

function MotorcycleRow({ bike, busy, dragged, style, handleId, handle, onSold, onDelete }: RowProps) {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const [confirming, setConfirming] = useState(false)
  const sold = bike.status === 'SOLD'
  const name = nameWithYear(bike)
  const address = `/admin/mc/${bike.slug}`

  const markSold = () => {
    setConfirming(false)
    onSold()
  }

  return (
    <li className={`ap-row mc-row${bike.hidden ? ' is-hidden' : ''}${dragged ? ' is-dragged' : ''}`} style={style}>
      {handle ? <DragHandle id={handleId} label={t('list.move', { name })} handle={handle} /> : <span />}
      <img className="ap-thumb mc-thumb" src={spriteUrl(bike)} alt="" width={120} height={64} loading="lazy" />
      <div className="ap-info">
        <div className="ap-title">
          <Link viewTransition to={address}>{name}</Link>
          <span className={BADGES[bike.status]}>{sold ? soldText(bike) : t(`mc:status.${bike.status}`)}</span>
          {bike.hidden && <span className="badge draft">{t('list.hidden')}</span>}
        </div>
        <div className="ap-meta">
          {[
            `/mc/${bike.slug}`,
            bike.log.length > 0 && t('list.logCount', { count: bike.log.length }),
            bike.images.length > 0 && t('list.photoCount', { count: bike.images.length }),
            bike.log.length > 0 && t('list.lastLog', { date: logDate(bike.log[0].date) }),
          ].filter(Boolean).join(' · ')}
        </div>
      </div>
      {confirming ? (
        <div className="ap-actions mc-confirm" role="group" aria-label={t('list.confirmLabel', { name })}>
          <span className="ap-confirm">{t(sold ? 'list.confirmSold' : 'list.confirm')}</span>
          {/* Ja ligger längst från menyn, så att ett dubbelklick på Ta bort inte raderar. */}
          <button type="button" className="ap-btn danger" disabled={busy} onClick={onDelete}>{t('admin:projects.yesDelete')}</button>
          {!sold && <button type="button" className="ap-btn primary" disabled={busy} onClick={markSold}>{t('list.markSold')}</button>}
          {/* Menyn med Ta bort är borta, så fokus flyttas hit. */}
          <button type="button" className="ap-btn" autoFocus onClick={() => setConfirming(false)}>{t('admin:common.cancel')}</button>
        </div>
      ) : (
        <div className="ap-actions">
          <Link viewTransition className="ap-btn primary" to={`${address}?tab=log`} state={{ newLog: true }}
            aria-label={t('list.addLogTo', { name })}>
            {t('list.addLog')}
          </Link>
          <Link viewTransition className="ap-btn ap-edit" to={address}>{t('admin:common.edit')}</Link>
          <RowMenu label={t('admin:projects.more', { title: name })} disabled={busy}>
            <Link viewTransition className="ap-edit-item" to={address}>{t('admin:common.edit')}</Link>
            <Link viewTransition to={`${address}?tab=gallery`}>{t('list.photos')}</Link>
            {!bike.hidden && <Link viewTransition to={`/mc/${bike.slug}`}>{t('edit.view')}</Link>}
            {!sold && <button type="button" onClick={markSold}>{t('list.markSold')}</button>}
            <button type="button" className="danger" onClick={() => setConfirming(true)}>{t('admin:common.remove')}</button>
          </RowMenu>
        </div>
      )}
    </li>
  )
}

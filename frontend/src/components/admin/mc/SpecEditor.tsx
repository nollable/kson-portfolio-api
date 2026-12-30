import { type ReactNode, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../pages/AdminSitePage.css'
import DragHandle from '../DragHandle'
import { moveItem } from '../projectOrder'
import { newRow, type Row } from '../site/siteForm'
import TextPair from '../site/TextPair'
import { useDragSort } from '../useDragSort'
import { emptySpec, MAX_SPECS, type SpecFields } from './motorcycleForm'

interface SpecEditorProps {
  rows: Row<SpecFields>[]
  onChange: (rows: Row<SpecFields>[]) => void
  error: ReactNode
}

/** Specarna på hojsidan. Rader på svenska och engelska som flyttas med mus, finger eller piltangenter. */
export default function SpecEditor({ rows, onChange, error }: SpecEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const id = useId()
  const [moved, setMoved] = useState('')
  const handleId = (row: Row<SpecFields>) => `${id}-${row.id}`

  const move = (from: number, to: number) => {
    onChange(moveItem(rows, from, to))
    setMoved(t('specs.moved', { position: to + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Samma lösning som i projektlistan.
    window.setTimeout(() => document.getElementById(handleId(rows[from]))?.focus({ preventScroll: true }), 50)
  }
  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort(move, false)

  const change = (row: Row<SpecFields>, own: Partial<SpecFields>) =>
    onChange(rows.map((other) => (other.id === row.id ? { ...other, value: { ...other.value, ...own } } : other)))

  return (
    <section className="admin-card af-fields">
      <div>
        <h2>{t('specs.title')}</h2>
        <span className="af-hint">{t('specs.hint', { max: MAX_SPECS })}</span>
      </div>
      <span className="sr-only" aria-live="polite">{moved}</span>
      <ul className={draggedIndex === null ? 'ap-list' : 'ap-list is-sorting'} ref={listRef}>
        {rows.map((row, i) => (
          <li key={row.id} className={i === draggedIndex ? 'ap-row site-row is-dragged' : 'ap-row site-row'} style={rowStyle(i)}>
            {rows.length > 1 ? (
              <DragHandle id={handleId(row)} label={t('specs.move', { position: i + 1 })} handle={handleProps(i)} />
            ) : <span />}
            <div className="site-row-fields">
              <TextPair label={t('specs.label', { position: i + 1 })} value={row.value.label} gap={null} maxLength={60} required
                onChange={(label) => change(row, { label })} />
              <TextPair label={t('specs.value', { position: i + 1 })} value={row.value.value} gap={null} maxLength={200} required
                onChange={(value) => change(row, { value })} />
            </div>
            <button type="button" className="ap-btn danger" aria-label={t('specs.remove', { position: i + 1 })}
              onClick={() => onChange(rows.filter((other) => other.id !== row.id))}>
              {t('admin:common.remove')}
            </button>
          </li>
        ))}
      </ul>
      {error}
      <div>
        <button type="button" className="ap-btn" disabled={rows.length >= MAX_SPECS}
          onClick={() => onChange([...rows, newRow(emptySpec())])}>
          {t('specs.add')}
        </button>
      </div>
    </section>
  )
}

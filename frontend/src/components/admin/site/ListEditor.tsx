import { type ReactNode, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Lists } from '../../../site/lists'
import { moveItem } from '../projectOrder'
import { useDragSort } from '../useDragSort'
import { newRow, type Row } from './siteForm'

/** Samma gräns som SiteSettingsRules.MAX_ITEMS i backend. */
const MAX_ITEMS = 30

interface ListEditorProps<T> {
  name: keyof Lists
  rows: Row<T>[]
  onChange: (rows: Row<T>[]) => void
  empty: () => T
  /** null när listan redan är standardlistan. */
  onReset: (() => void) | null
  /** Fälten för en rad. label säger vilken rad det är. */
  children: (value: T, onChange: (value: T) => void, label: string) => ReactNode
}

/** En lista där man kan lägga till, ta bort och byta ordning med mus, finger eller piltangenter. */
export default function ListEditor<T>({ name, rows, onChange, empty, onReset, children }: ListEditorProps<T>) {
  const { t } = useTranslation('admin')
  const id = useId()
  const [moved, setMoved] = useState('')
  const title = t(`site.lists.${name}`)
  const handleId = (row: Row<T>) => `${id}-${row.id}`

  const move = (from: number, to: number) => {
    onChange(moveItem(rows, from, to))
    setMoved(t('site.lists.moved', { position: to + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Samma lösning som i projektlistan.
    window.setTimeout(() => document.getElementById(handleId(rows[from]))?.focus({ preventScroll: true }), 50)
  }
  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort(move, false)

  return (
    <section className="admin-card af-fields" aria-labelledby={`${id}-title`}>
      <div className="site-field-head">
        <h2 id={`${id}-title`}>{title}</h2>
        {onReset && (
          <button type="button" className="site-link" aria-label={t('site.lists.resetLabel', { list: title })} onClick={onReset}>
            {t('site.reset')}
          </button>
        )}
      </div>
      <span className="af-hint">{t(`site.lists.${name}Hint`)} {rows.length > 1 && t('site.lists.orderHint')}</span>
      <span className="sr-only" aria-live="polite">{moved}</span>
      <ul className={draggedIndex === null ? 'ap-list' : 'ap-list is-sorting'} ref={listRef}>
        {rows.map((row, i) => (
          <li key={row.id} className={i === draggedIndex ? 'ap-row site-row is-dragged' : 'ap-row site-row'} style={rowStyle(i)}>
            {rows.length > 1 ? (
              <button type="button" id={handleId(row)} className="ap-handle" aria-label={t('site.lists.move', { position: i + 1 })} {...handleProps(i)}>
                <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true">
                  <path d="M1 1h3v3H1zM8 1h3v3H8zM1 7.5h3v3H1zM8 7.5h3v3H8zM1 14h3v3H1zM8 14h3v3H8z" />
                </svg>
              </button>
            ) : <span />}
            <div className="site-row-fields">
              {children(
                row.value,
                (value) => onChange(rows.map((other) => (other.id === row.id ? { ...other, value } : other))),
                t('site.lists.item', { position: i + 1 }),
              )}
            </div>
            <button
              type="button"
              className="ap-btn danger"
              aria-label={t('site.lists.remove', { position: i + 1 })}
              onClick={() => onChange(rows.filter((other) => other.id !== row.id))}
            >
              {t('common.remove')}
            </button>
          </li>
        ))}
      </ul>
      <div>
        <button
          type="button"
          className="ap-btn"
          disabled={rows.length >= MAX_ITEMS}
          aria-label={t('site.lists.addLabel', { list: title })}
          onClick={() => onChange([...rows, newRow(empty())])}
        >
          {t('site.lists.add')}
        </button>
      </div>
    </section>
  )
}

import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SectionSetting } from '../../../api/types'
import DragHandle from '../DragHandle'
import { moveItem } from '../projectOrder'
import { useDragSort } from '../useDragSort'
import FoldCard, { type CardStatus } from './FoldCard'

interface SectionListProps {
  sections: SectionSetting[]
  summary?: string
  status?: CardStatus
  onChange: (sections: SectionSetting[]) => void
}

/** Startsidans sektioner: ordningen, och vilka som syns. */
export default function SectionList({ sections, summary, status, onChange }: SectionListProps) {
  const { t } = useTranslation('admin')
  const id = useId()
  const [moved, setMoved] = useState('')

  const move = (from: number, to: number) => {
    const section = sections[from]
    onChange(moveItem(sections, from, to))
    setMoved(t('site.sections.moved', { section: t(`site.sections.names.${section.id}`), position: to + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Samma lösning som i projektlistan.
    window.setTimeout(() => document.getElementById(`${id}-${section.id}`)?.focus({ preventScroll: true }), 50)
  }
  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort(move, false)

  return (
    <FoldCard title={t('site.sections.title')} icon="sections" summary={summary} status={status}>
      <span className="af-hint">{t('site.sections.hint')} {t('site.lists.orderHint')}</span>
      <span className="sr-only" aria-live="polite">{moved}</span>
      <ul className={draggedIndex === null ? 'ap-list' : 'ap-list is-sorting'} ref={listRef}>
        {sections.map((section, i) => {
          const name = t(`site.sections.names.${section.id}`)
          return (
            <li key={section.id} className={i === draggedIndex ? 'ap-row site-section is-dragged' : 'ap-row site-section'} style={rowStyle(i)}>
              <DragHandle id={`${id}-${section.id}`} label={t('site.sections.move', { section: name })} handle={handleProps(i)} />
              <span className={section.visible ? undefined : 'muted'}>{name}</span>
              <label className="af-check">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={t('site.sections.show', { section: name })}
                  checked={section.visible}
                  onChange={(e) => onChange(sections.map((other) => (other === section ? { ...other, visible: e.target.checked } : other)))}
                />
                {t('site.sections.visible')}
              </label>
            </li>
          )
        })}
      </ul>
    </FoldCard>
  )
}

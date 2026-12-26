import type { useDragSort } from './useDragSort'

interface DragHandleProps {
  id: string
  label: string
  /** handleProps(index) från useDragSort. */
  handle: ReturnType<ReturnType<typeof useDragSort>['handleProps']>
}

/** Handtaget som flyttar en rad med mus, finger eller piltangenter. */
export default function DragHandle({ id, label, handle }: DragHandleProps) {
  return (
    <button type="button" id={id} className="ap-handle" aria-label={label} {...handle}>
      <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true">
        <path d="M1 1h3v3H1zM8 1h3v3H8zM1 7.5h3v3H1zM8 7.5h3v3H8zM1 14h3v3H1zM8 14h3v3H8z" />
      </svg>
    </button>
  )
}

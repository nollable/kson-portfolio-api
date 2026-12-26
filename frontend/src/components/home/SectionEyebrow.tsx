import type { ReactNode } from 'react'
import type { SectionId } from '../../api/types'
import { sectionNumber, useSections } from '../../site/sections'

interface SectionEyebrowProps {
  id: SectionId
  children: ReactNode
}

/** Den lilla rubriken med sektionens nummer, t.ex. "01 / Projekt". */
export default function SectionEyebrow({ id, children }: SectionEyebrowProps) {
  return <span className="eyebrow">{sectionNumber(useSections(), id)} / {children}</span>
}

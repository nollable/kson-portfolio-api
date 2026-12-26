import type { ComponentType } from 'react'
import { useFeatures } from '../../site/features'
import { type ThemeName, useTheme } from '../../site/theme'
import Christmas from './Christmas'

/** Pyntet per tema. Ett tema som inte står här har inget. */
const DECOR: Partial<Record<ThemeName, ComponentType>> = {
  christmas: Christmas,
}

/** Pyntet i temat som gäller nu. Ligger överst på startsidan, direkt under menyn. */
export default function Decor() {
  const { decor } = useFeatures()
  const theme = useTheme()
  const Theme = decor && theme ? DECOR[theme] : undefined
  return Theme ? <Theme /> : null
}

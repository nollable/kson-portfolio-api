import type { ComponentType } from 'react'
import { useFeatures } from '../../site/features'
import { type ThemeName, useTheme } from '../../site/theme'
import Autumn from './Autumn'
import Christmas from './Christmas'
import Easter from './Easter'
import Halloween from './Halloween'
import Lucia from './Lucia'
import Midsummer from './Midsummer'
import NewYear from './NewYear'
import Spring from './Spring'
import Summer from './Summer'
import Winter from './Winter'

/** Pyntet per tema. Det neutrala har inget. */
const DECOR: Record<ThemeName, ComponentType> = {
  spring: Spring,
  summer: Summer,
  autumn: Autumn,
  winter: Winter,
  halloween: Halloween,
  lucia: Lucia,
  christmas: Christmas,
  'new-year': NewYear,
  easter: Easter,
  midsummer: Midsummer,
}

/** Pyntet i temat som gäller nu. Ligger överst på alla sidor utom admin (App.tsx), direkt under menyn. */
export default function Decor() {
  const { decor } = useFeatures()
  const theme = useTheme()
  const Theme = decor && theme ? DECOR[theme] : undefined
  return Theme ? <Theme /> : null
}

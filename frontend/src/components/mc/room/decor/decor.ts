import type { Look, Thing } from '../furniture/group'

/** Pyntet för ett tema. */
export interface Decor {
  /** Färgerna på lamporna i slingan längs taket. */
  garland: string[]
  /** Det som står på golvet, runt SPOT. */
  things: (look: Look) => Thing[]
  /** Om pyntet lyser upp golvet runt sig. */
  glows?: boolean
}

// Varje fil i themes/ är pyntet för temat med samma namn, så ett nytt tema behöver bara en ny fil.
const FILES = import.meta.glob<Decor>('./themes/*.ts', { eager: true, import: 'default' })

/** Pyntet för temat. null för det neutrala, och för ett tema som ännu saknar pynt. */
export const decorFor = (theme: string | null): Decor | null => FILES[`./themes/${theme}.ts`] ?? null

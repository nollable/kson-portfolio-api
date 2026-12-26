import { type ReactNode, useState } from 'react'
import MiniCv from './MiniCv'

/** Låtsas-CV:t och om det är öppet. dialog ska ligga utanför remsan, annars stannar rutan när remsan pausar. */
export function useMiniCv(): { isOpen: boolean; show: () => void; dialog: ReactNode } {
  const [cv, setCv] = useState<'unopened' | 'open' | 'closed'>('unopened')
  return {
    isOpen: cv === 'open',
    show: () => setCv('open'),
    // Byggs först när den öppnas, så att figuren och CV-statusen inte hämtas i onödan.
    dialog: cv !== 'unopened' && <MiniCv open={cv === 'open'} onClose={() => setCv('closed')} />,
  }
}

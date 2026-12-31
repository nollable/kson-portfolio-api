import { GOLD } from '../panel/selection'

export type FeelText = 'chopper' | 'gs1000' | 'gs550Old' | 'gs550' | 'bandit' | 'crescent' | 'nightTrain' | 'banditSilver' | 'ktm' | 'gsxr' | 'crf' | 'exc' | 'gold'

/** Hur en hoj känns i KONtrollförlust. */
export interface Feel {
  /** 1 är vanlig fart, och vanlig höjd på hoppet. */
  speed: number
  jump: number
  /** Halva hojens bredd i spelets pixlar. */
  half: number
  /** Raden om hojen. null: inget särskilt att säga. */
  text: FeelText | null
}

const FULL_SIZE = 19

/** För hojar som inte har egna värden. */
export const STANDARD_FEEL: Feel = { speed: 1, jump: 1, half: FULL_SIZE, text: null }

/** Hojen man börjar med. */
export const EASIEST = 'suzuki-gs-550-1978'

/** Per slug. */
export const FEELS: Readonly<Record<string, Feel>> = {
  'harley-chopper': { speed: 1, jump: 0.94, half: FULL_SIZE, text: 'chopper' },
  'suzuki-gs-1000-1982': { speed: 1.08, jump: 1, half: FULL_SIZE, text: 'gs1000' },
  [EASIEST]: { speed: 1, jump: 1.05, half: FULL_SIZE, text: 'gs550Old' },
  'suzuki-gs-550-1980': { speed: 1.02, jump: 1, half: FULL_SIZE, text: 'gs550' },
  'suzuki-bandit-1200s-2002': { speed: 1.3, jump: 1.02, half: FULL_SIZE, text: 'bandit' },
  'crescent-1260': { speed: 0.78, jump: 1.06, half: 9, text: 'crescent' },
  'harley-night-train-1999': { speed: 1.08, jump: 0.95, half: FULL_SIZE, text: 'nightTrain' },
  'suzuki-bandit-1200s-silver': { speed: 1.3, jump: 1.02, half: FULL_SIZE, text: 'banditSilver' },
  'ktm-690-smc': { speed: 1.12, jump: 1.22, half: FULL_SIZE, text: 'ktm' },
  'suzuki-gsx-r-1000-2003': { speed: 1.4, jump: 1, half: FULL_SIZE, text: 'gsxr' },
  'honda-crf450r-2009': { speed: 1.1, jump: 1.28, half: FULL_SIZE, text: 'crf' },
  'ktm-450-exc': { speed: 1.08, jump: 1.25, half: FULL_SIZE, text: 'exc' },
  [GOLD]: { speed: 1.15, jump: 1.3, half: FULL_SIZE, text: 'gold' },
}

export const feelOf = (slug: string): Feel => (Object.hasOwn(FEELS, slug) ? FEELS[slug] : STANDARD_FEEL)

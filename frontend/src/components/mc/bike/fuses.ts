// Säkringsleken utan något ritande. Elsystemet är inte färdigbyggt: byt kretsarna här när det är klart.

export type CircuitId = 'esp32' | 'lights' | 'ignition' | 'starter'

interface Circuit {
  id: CircuitId
  /** Kretsen som släpper fram strömmen, eller null för den som sitter direkt på nyckeln. */
  fedBy: CircuitId | null
  /** Motorn dör när kretsen blir strömlös. */
  keepsEngineRunning: boolean
}

/** I den ordning de visas. */
export const CIRCUITS: readonly Circuit[] = [
  { id: 'esp32', fedBy: null, keepsEngineRunning: true },
  { id: 'lights', fedBy: 'esp32', keepsEngineRunning: false },
  { id: 'ignition', fedBy: 'esp32', keepsEngineRunning: true },
  { id: 'starter', fedBy: 'esp32', keepsEngineRunning: false },
]

/** Vad som händer när man trycker på Starta. Den första kretsen utan ström avgör. */
const NEEDED_TO_START = [
  { id: 'esp32', without: 'noEsp32' },
  { id: 'starter', without: 'silent' },
  { id: 'ignition', without: 'noSpark' },
] as const satisfies readonly { id: CircuitId; without: string }[]

export type FuseEvent = 'keyOff' | 'died' | (typeof NEEDED_TO_START)[number]['without']

export interface FuseState {
  keyOn: boolean
  running: boolean
  pulled: readonly CircuitId[]
  /** Det senaste startförsöket eller motorstoppet. null när inget särskilt har hänt. */
  event: FuseEvent | null
}

export type FuseAction = { type: 'key' } | { type: 'start' } | { type: 'fuse'; id: CircuitId }

export const START_STATE: FuseState = { keyOn: true, running: false, pulled: [], event: null }

export function hasPower(state: FuseState, id: CircuitId): boolean {
  if (!state.keyOn || state.pulled.includes(id)) return false
  const fedBy = CIRCUITS.find((circuit) => circuit.id === id)?.fedBy ?? null
  return fedBy === null || hasPower(state, fedBy)
}

export const lightIsOn = (state: FuseState): boolean => hasPower(state, 'lights')

export function fuseReducer(state: FuseState, action: FuseAction): FuseState {
  switch (action.type) {
    case 'key':
      return { ...state, keyOn: !state.keyOn, running: false, event: null }
    case 'start': {
      if (state.running) return state
      if (!state.keyOn) return { ...state, event: 'keyOff' }
      const missing = NEEDED_TO_START.find(({ id }) => !hasPower(state, id))
      return { ...state, running: !missing, event: missing?.without ?? null }
    }
    case 'fuse': {
      const pulled = state.pulled.includes(action.id)
        ? state.pulled.filter((id) => id !== action.id)
        : [...state.pulled, action.id]
      const next = { ...state, pulled, event: null }
      const dies = state.running && CIRCUITS.some(({ id, keepsEngineRunning }) => keepsEngineRunning && !hasPower(next, id))
      return dies ? { ...next, running: false, event: 'died' } : next
    }
  }
}

export type FuseMessage = FuseEvent | 'running' | 'runningDark' | 'keyIsOff' | 'esp32Out' | 'lightsOut' | 'ready'

/** Nyckeln till texten i rutan under hojen. */
export function fuseMessage(state: FuseState): FuseMessage {
  if (state.running) return lightIsOn(state) ? 'running' : 'runningDark'
  if (state.event) return state.event
  if (!state.keyOn) return 'keyIsOff'
  if (!hasPower(state, 'esp32')) return 'esp32Out'
  return lightIsOn(state) ? 'ready' : 'lightsOut'
}

import { openAudio } from './audio'

/** En ton. Tider i sekunder och volym från 0 till 1. */
export interface Note {
  wave: OscillatorType
  frequency: number
  volume: number
  length: number
  delay?: number
  /** Tonen glider ner hit, som i en bastrumma. */
  dropsTo?: number
}

const CHORDS = [[220, 261.6, 329.6, 392], [146.8, 220, 261.6, 349.2], [196, 246.9, 293.7, 349.2], [130.8, 196, 246.9, 329.6]]
const MELODY = [440, 523.3, 587.3, 659.3, 784]
/** En takt är 16 steg, och varje takt har sitt ackord. */
const STEPS = 16
const STEP_MS = 178

/** Det som spelas på ett steg: lugna ackord, bas och trummor, och ibland en ton ur melodin. */
export function notesAt(step: number, random: () => number = Math.random): Note[] {
  const at = step % STEPS
  const chord = CHORDS[Math.floor(step / STEPS) % CHORDS.length]
  const notes: Note[] = []
  if (at === 0 || at === 10) {
    chord.forEach((frequency, i) => notes.push({ wave: 'triangle', frequency, volume: 0.09, length: at === 0 ? 2 : 1, delay: i * 0.025 }))
  }
  if (at === 0 || at === 6 || at === 8) notes.push({ wave: 'sine', frequency: chord[0] / 2, volume: 0.28, length: 0.5 })
  if (at % 8 === 0) notes.push({ wave: 'sine', frequency: 110, volume: 0.4, length: 0.22, dropsTo: 42 })
  if (at % 8 === 4) notes.push({ wave: 'triangle', frequency: 190, volume: 0.12, length: 0.09 })
  if (at % 4 === 2) notes.push({ wave: 'square', frequency: 5200, volume: 0.008, length: 0.04 })
  if (at % 2 === 0 && random() < 0.38) {
    notes.push({ wave: 'sine', frequency: MELODY[Math.floor(random() * MELODY.length)], volume: 0.09, length: 0.7 })
  }
  return notes
}

const SILENT = 0.0001

function play(audio: AudioContext, output: AudioNode, { wave, frequency, volume, length, delay = 0, dropsTo }: Note) {
  const start = audio.currentTime + delay
  const oscillator = audio.createOscillator()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(frequency, start)
  if (dropsTo) oscillator.frequency.exponentialRampToValueAtTime(dropsTo, start + 0.14)
  const envelope = audio.createGain()
  envelope.gain.setValueAtTime(SILENT, start)
  envelope.gain.linearRampToValueAtTime(volume, start + 0.02)
  envelope.gain.exponentialRampToValueAtTime(SILENT, start + length)
  oscillator.connect(envelope).connect(output)
  oscillator.start(start)
  oscillator.stop(start + length)
}

/** Startar musiken, och ger det som stänger av den. */
export function startMusic(): () => void {
  const audio = openAudio()
  if (!audio) return () => {}
  const output = audio.createGain()
  output.gain.value = 0.55
  const filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 2200
  output.connect(filter).connect(audio.destination)

  let step = 0
  const timer = setInterval(() => {
    for (const note of notesAt(step)) play(audio, output, note)
    step++
  }, STEP_MS)
  return () => {
    clearInterval(timer)
    filter.disconnect()
  }
}

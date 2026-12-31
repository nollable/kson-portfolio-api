/** Det som går att göra med en bit av en fil innan den sparas. */
export interface Tools {
  /** Sekunder. */
  fadeIn: number
  fadeOut: number
  /** Gör det svaga starkare och det starka svagare. */
  even: boolean
  /** 1 är som i filen. Lägre är långsammare och mörkare. */
  speed: number
}

export const NO_TOOLS: Tools = { fadeIn: 0, fadeOut: 0, even: false, speed: 1 }

type Samples = Float32Array<ArrayBuffer>

/** Långt nog för att en långsam tomgång inte ska tappa sina slag. */
const WINDOW_S = 0.4
const MOST_GAIN = 3

/** Som en bandspelare i en annan hastighet, så tonen följer med. */
export function atSpeed(samples: Float32Array, speed: number): Samples {
  return Float32Array.from({ length: Math.floor(samples.length / speed) }, (_, i) => {
    const at = i * speed
    const before = Math.floor(at)
    const next = samples[Math.min(before + 1, samples.length - 1)]
    return samples[before] + (next - samples[before]) * (at - before)
  })
}

/** Jämnar ut volymen. Alla kanaler ändras lika mycket, så att ljudet inte vandrar mellan sidorna. */
export function evened(channels: Float32Array[], rate: number): Samples[] {
  const { length } = channels[0]
  const size = Math.max(1, Math.floor(rate * WINDOW_S))
  const levels = Array.from({ length: Math.ceil(length / size) }, (_, w) => {
    const end = Math.min(length, (w + 1) * size)
    let sum = 0
    for (const samples of channels) for (let i = w * size; i < end; i++) sum += samples[i] ** 2
    return Math.sqrt(sum / ((end - w * size) * channels.length))
  })
  const usual = Math.sqrt(levels.reduce((sum, level) => sum + level ** 2, 0) / levels.length)
  const gains = levels.map((level) => Math.min(MOST_GAIN, Math.max(1 / MOST_GAIN, (usual / Math.max(level, 1e-4)) ** 0.7)))
  return channels.map((samples) => Float32Array.from(samples, (sample, i) => {
    // Från mitten av ett fönster till mitten av nästa, så att det inte hörs var de börjar.
    const at = Math.max(0, i / size - 0.5)
    const before = Math.min(gains.length - 1, Math.floor(at))
    const after = Math.min(gains.length - 1, before + 1)
    return Math.max(-1, Math.min(1, sample * (gains[before] + (gains[after] - gains[before]) * (at - before))))
  }))
}

export function faded(samples: Samples, rate: number, fadeIn: number, fadeOut: number): Samples {
  const start = Math.min(samples.length, Math.floor(fadeIn * rate))
  const end = Math.min(samples.length, Math.floor(fadeOut * rate))
  for (let i = 0; i < start; i++) samples[i] *= i / start
  for (let i = 0; i < end; i++) samples[samples.length - 1 - i] *= i / end
  return samples
}

/** Biten mellan två tider, färdig att spela eller spara. */
export function cut(channels: Float32Array[], rate: number, from: number, to: number, tools: Tools): Samples[] {
  let parts: Samples[] = channels.map((samples) => samples.slice(Math.floor(from * rate), Math.ceil(to * rate)) as Samples)
  if (tools.speed !== 1) parts = parts.map((samples) => atSpeed(samples, tools.speed))
  if (tools.even) parts = evened(parts, rate)
  return parts.map((samples) => faded(samples, rate, tools.fadeIn, tools.fadeOut))
}

export const mono = (channels: Float32Array[]): Float32Array[] =>
  (channels.length === 1 ? channels : [channels[0].map((_, i) => channels.reduce((sum, samples) => sum + samples[i], 0) / channels.length)])

const HEADER = 44
export const wavBytes = (seconds: number, rate: number, channels: number) => HEADER + Math.ceil(seconds * rate) * channels * 2

/** En WAV-fil med 16 bitar. Det enda formatet som går att skriva i alla webbläsare utan något extra. */
export function toWav(channels: Float32Array[], rate: number): Blob {
  const count = channels.length
  const { length } = channels[0]
  const view = new DataView(new ArrayBuffer(HEADER + length * count * 2))
  const text = (at: number, value: string) => [...value].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, view.byteLength - 8, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, count, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * count * 2, true)
  view.setUint16(32, count * 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, length * count * 2, true)
  for (let i = 0; i < length; i++) {
    channels.forEach((samples, channel) =>
      view.setInt16(HEADER + (i * count + channel) * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true))
  }
  return new Blob([view.buffer], { type: 'audio/wav' })
}

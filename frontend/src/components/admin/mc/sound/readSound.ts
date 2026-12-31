import i18n from '../../../../i18n'
import { decodeSound } from '../../../mc/room/sound/loadSound'
import { mono, toWav, wavBytes } from './process'

/** Samma gräns som app.images.max-upload-size i backend. */
export const MAX_BYTES = 5 * 1024 * 1024
/** Större än så orkar en mobil inte avkoda. */
const MAX_READ_BYTES = 80 * 1024 * 1024
export const SOUND_TYPES = 'audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus'

/** Avkodar filen här i webbläsaren. Den får vara i vilket format som helst som webbläsaren kan spela. */
export async function readSound(file: File): Promise<AudioBuffer> {
  if (file.size > MAX_READ_BYTES) throw new Error(i18n.t('adminMc:sounds.tooBigToRead'))
  try {
    return await decodeSound(await file.arrayBuffer())
  } catch {
    throw new Error(i18n.t('adminMc:sounds.unreadable'))
  }
}

export const channelsOf = (buffer: AudioBuffer): Float32Array[] =>
  Array.from({ length: buffer.numberOfChannels }, (_, channel) => buffer.getChannelData(channel))

/** Formaten som servern tar emot, igenkända på de första tecknen som i AudioFormat i backend. */
export async function canBeSentAsIs(file: File): Promise<boolean> {
  if (file.size > MAX_BYTES) return false
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const text = String.fromCharCode(...bytes)
  return text.startsWith('ID3') || text.startsWith('OggS') || (text.startsWith('RIFF') && text.slice(8) === 'WAVE')
    || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 0x18) !== 0x08 && (bytes[1] & 0x06) === 0x02)
}

/** Kanalerna som en WAV-fil. Stereo bara när det får plats. */
export function wavFile(channels: Float32Array[], rate: number, name: string): File {
  const seconds = channels[0].length / rate
  const fits = wavBytes(seconds, rate, channels.length) <= MAX_BYTES
  const wav = toWav(fits ? channels : mono(channels), rate)
  if (wav.size > MAX_BYTES) throw new Error(i18n.t('adminMc:sounds.tooBig'))
  return new File([wav], `${name}.wav`, { type: 'audio/wav' })
}

/** Filen som den är om servern tar emot den, annars gjord om till WAV. */
export const toUpload = async (file: File, buffer: AudioBuffer): Promise<File> =>
  ((await canBeSentAsIs(file)) ? file : wavFile(mono(channelsOf(buffer)), buffer.sampleRate, file.name))

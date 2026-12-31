import i18n from '../../../../i18n'
import { decodeSound } from '../../../mc/room/sound/loadSound'

/** Samma gräns som app.images.max-upload-size i backend. */
const MAX_BYTES = 5 * 1024 * 1024
export const SOUND_TYPES = '.mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg'

/** Avkodar filen innan den skickas. Då syns ett trasigt ljud direkt, och tiderna går att föreslå. */
export async function readSound(file: File): Promise<AudioBuffer> {
  if (file.size > MAX_BYTES) throw new Error(i18n.t('adminMc:sounds.tooBig'))
  try {
    return await decodeSound(await file.arrayBuffer())
  } catch {
    throw new Error(i18n.t('adminMc:sounds.unreadable'))
  }
}

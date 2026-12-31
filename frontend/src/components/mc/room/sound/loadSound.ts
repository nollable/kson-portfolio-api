import { openAudio } from './audio'

/** Avkodade ljudfiler efter adress. Filerna ändras aldrig: ett nytt ljud får en ny adress. */
const files = new Map<string, Promise<AudioBuffer>>()

/** Avkodar en ljudfil. Misslyckas om webbläsaren inte kan spela den. */
export async function decodeSound(content: ArrayBuffer): Promise<AudioBuffer> {
  const audio = openAudio()
  if (!audio) throw new Error('No sound in this browser')
  return audio.decodeAudioData(content)
}

async function fetchSound(url: string): Promise<AudioBuffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return decodeSound(await res.arrayBuffer())
}

/** Hämtar ljudet första gången, och sedan aldrig mer. Ett misslyckat försök görs om nästa gång. */
export function loadSound(url: string): Promise<AudioBuffer> {
  let file = files.get(url)
  if (!file) {
    file = fetchSound(url)
    files.set(url, file)
    file.catch(() => files.delete(url))
  }
  return file
}

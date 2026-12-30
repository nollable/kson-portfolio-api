let context: AudioContext | null = null

/** Webbläsarens ljud. Skapas först när någon har tryckt på något, annars får det inte låta. null när ljud saknas. */
export function openAudio(): AudioContext | null {
  try {
    context ??= new AudioContext()
    void context.resume()
    return context
  } catch {
    return null
  }
}

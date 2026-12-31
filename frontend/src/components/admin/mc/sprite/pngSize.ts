const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
/** Bredden och höjden står först i filen, efter signaturen och namnet på första blocket. */
const HEADER = 24

/** Måtten på en PNG, eller null när filen inte är en PNG. */
export async function pngSize(file: Blob): Promise<{ width: number; height: number } | null> {
  const header = new DataView(await file.slice(0, HEADER).arrayBuffer())
  if (header.byteLength < HEADER || SIGNATURE.some((byte, i) => header.getUint8(i) !== byte)) return null
  return { width: header.getUint32(16), height: header.getUint32(20) }
}

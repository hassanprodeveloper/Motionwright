/** Total samples across the recorded chunks. */
export const sampleCount = (chunks: readonly Float32Array[]): number =>
  chunks.reduce((n, c) => n + c.length, 0)

const ascii = (view: DataView, at: number, text: string): void => {
  for (let i = 0; i < text.length; i++) view.setUint8(at + i, text.charCodeAt(i))
}

/** Mono 16-bit PCM wav bytes from float samples (-1 to 1) split in chunks. */
export function encodeWav(
  chunks: readonly Float32Array[],
  sampleRate: number,
): Uint8Array<ArrayBuffer> {
  const bytes = sampleCount(chunks) * 2
  const out = new Uint8Array(44 + bytes)
  const view = new DataView(out.buffer)
  ascii(view, 0, 'RIFF')
  view.setUint32(4, 36 + bytes, true)
  ascii(view, 8, 'WAVE')
  ascii(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  ascii(view, 36, 'data')
  view.setUint32(40, bytes, true)
  let at = 44
  for (const chunk of chunks)
    for (const sample of chunk) {
      const s = Math.max(-1, Math.min(1, sample))
      view.setInt16(at, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true)
      at += 2
    }
  return out
}

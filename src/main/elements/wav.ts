/**
 * Length in seconds of a PCM WAV file from its header bytes (pack voice samples, review round 1: no
 * ffprobe). Reads RIFF/WAVE, the `fmt ` chunk (byte rate) and the `data` chunk size, skipping other
 * chunks (`LIST`, …). Undefined for anything that is not a readable WAV or has a zero byte rate.
 * `head` needs only the first few KB; `fileBytes` caps a `data` size that claims more than the file.
 */
export const wavSeconds = (head: Buffer, fileBytes: number): number | undefined => {
  if (head.length < 12) return undefined
  if (head.toString('latin1', 0, 4) !== 'RIFF' || head.toString('latin1', 8, 12) !== 'WAVE')
    return undefined
  let byteRate = 0
  let at = 12
  while (at + 8 <= head.length) {
    const id = head.toString('latin1', at, at + 4)
    const size = head.readUInt32LE(at + 4)
    if (id === 'fmt ' && at + 20 <= head.length) byteRate = head.readUInt32LE(at + 16)
    if (id === 'data') {
      if (byteRate <= 0) return undefined
      const data = Math.min(size, Math.max(0, fileBytes - (at + 8)))
      return data / byteRate
    }
    at += 8 + size + (size % 2)
  }
  return undefined
}

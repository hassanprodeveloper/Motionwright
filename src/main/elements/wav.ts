import { todo } from '../assets/pending'

/**
 * Length in seconds of a PCM WAV file from its header bytes (pack voice samples, review round 1: no
 * ffprobe). Reads RIFF/WAVE, the `fmt ` chunk (byte rate) and the `data` chunk size, skipping other
 * chunks (`LIST`, …). Undefined for anything that is not a readable WAV or has a zero byte rate.
 * `head` needs only the first few KB; `fileBytes` caps a `data` size that claims more than the file.
 */
export const wavSeconds = (head: Buffer, fileBytes: number): number | undefined =>
  todo('wavSeconds', head, fileBytes)

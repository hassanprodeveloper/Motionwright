import type { Delivery } from '@shared/audio'
import type { Run } from './mix'

export type PostErrorCode = 'FfmpegMissing' | 'FfmpegFailed'

/** A failure of the per-line clean-up, with a plain-language message. */
export class PostError extends Error {
  readonly code: PostErrorCode
  constructor(code: PostErrorCode, message: string, options?: { cause: unknown }) {
    super(message, options)
    this.name = 'PostError'
    this.code = code
  }
}

export const missingFfmpeg = (): PostError =>
  new PostError(
    'FfmpegMissing',
    'The render tools are not installed, so the voice cannot be cleaned up. Set them up first.',
  )

/** Every processed line has this rate and one channel, so lines join without conversion. */
export const POST_RATE = 44100

/**
 * Tempo per delivery, kept within 0.95 to 1.1: the cloned voice already carries the reference's pace, so this only
 * nudges (handoff lesson E: only some lines, small amounts).
 */
const SPEED: Record<Delivery, number> = {
  neutral: 1,
  warm: 0.97,
  upbeat: 1.07,
  calm: 0.95,
  emphatic: 0.95,
  soft: 0.95,
}
export const deliverySpeed = (delivery: Delivery | undefined): number =>
  SPEED[delivery ?? 'neutral']

const SILENCE = '-45dB'
const clamp = (n: number): number => Math.min(1.1, Math.max(0.95, n))
const round = (n: number): number => Math.round(n * 1000) / 1000
/** ffmpeg's atempo accepts 0.5 to 2 in one step. */
const clampPace = (n: number): number => Math.min(2, Math.max(0.5, n))

/**
 * ffmpeg arguments for one line: trim silence at both ends (keeping a hair), a gentle 80 Hz high-pass, optional tempo.
 * Loudness is set once, on the final mix (handoff lesson E), never per line.
 */
export function buildPostArgs(o: {
  input: string
  output: string
  speed: number
  /** Whole-narration pace on top of the delivery tempo (refresh fits the old length with it). */
  pace?: number
}): string[] {
  const speed = round(clamp(o.speed))
  const pace = round(clampPace(o.pace ?? 1))
  const trim = (keep: number): string =>
    `silenceremove=start_periods=1:start_threshold=${SILENCE}:start_silence=${String(keep)}`
  const filter = [
    trim(0.05),
    'areverse',
    trim(0.12),
    'areverse',
    'highpass=f=80',
    ...(speed === 1 ? [] : [`atempo=${String(speed)}`]),
    ...(pace === 1 ? [] : [`atempo=${String(pace)}`]),
  ].join(',')
  return [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    o.input,
    '-af',
    filter,
    '-ar',
    String(POST_RATE),
    '-ac',
    '1',
    '-c:a',
    'pcm_s16le',
    o.output,
  ]
}

/** Cleans one line with ffmpeg run as a separate process (ADR 0015). */
export async function postProcessLine(o: {
  ffmpeg: string | undefined
  run: Run
  input: string
  output: string
  delivery?: Delivery | undefined
  pace?: number | undefined
}): Promise<void> {
  if (!o.ffmpeg) throw missingFfmpeg()
  try {
    await o.run(
      o.ffmpeg,
      buildPostArgs({
        input: o.input,
        output: o.output,
        speed: deliverySpeed(o.delivery),
        ...(o.pace ? { pace: o.pace } : {}),
      }),
    )
  } catch (cause) {
    throw new PostError('FfmpegFailed', 'Could not clean up a spoken line with ffmpeg.', { cause })
  }
}

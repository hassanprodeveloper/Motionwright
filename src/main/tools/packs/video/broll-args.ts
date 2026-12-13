import { z } from 'zod'
import type { Placement } from './broll-timing'

/** ffprobe and ffmpeg details of `video_broll` (spec 061 S6). All code, no model. */

const Stream = z.object({
  codec_type: z.string(),
  codec_name: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
})
const Probe = z.object({
  streams: z.array(Stream),
  format: z.object({ duration: z.coerce.number().optional() }).optional(),
})
export type Footage = {
  width: number
  height: number
  seconds: number
  hasAudio: boolean
  audioCodec?: string
}

export const probeFootageArgs = (file: string): string[] => [
  '-v',
  'error',
  '-print_format',
  'json',
  '-show_streams',
  '-show_format',
  file,
]

export function parseFootage(stdout: string): Footage | undefined {
  try {
    const p = Probe.parse(JSON.parse(stdout))
    const v = p.streams.find((s) => s.codec_type === 'video')
    const a = p.streams.find((s) => s.codec_type === 'audio')
    const seconds = p.format?.duration
    if (!v?.width || !v.height || !seconds || seconds <= 0) return undefined
    return {
      width: v.width,
      height: v.height,
      seconds,
      hasAudio: !!a,
      ...(a?.codec_name ? { audioCodec: a.codec_name } : {}),
    }
  } catch {
    return undefined
  }
}

const CARD = 0.4
const MARGIN = 0.025
const CORNER: Record<string, (m: number) => string> = {
  'top-left': (m) => `x=${String(m)}:y=${String(m)}`,
  'top-right': (m) => `x=W-w-${String(m)}:y=${String(m)}`,
  'bottom-left': (m) => `x=${String(m)}:y=H-h-${String(m)}`,
  'bottom-right': (m) => `x=W-w-${String(m)}:y=H-h-${String(m)}`,
  center: () => 'x=(W-w)/2:y=(H-h)/2',
}

const spot = (position: string, margin: number): string =>
  (CORNER[position] ?? CORNER['bottom-right'] ?? (() => 'x=0:y=0'))(margin)

export type BrollArgs = {
  source: string
  overlay: string
  outFile: string
  width: number
  height: number
  seconds: number
  placements: readonly Placement[]
  audioCodec?: string | undefined
}

/**
 * One overlay filter per placement, each switched on only inside its window. A cutaway (or position `full`)
 * fills the frame; an overlay is a card of 40% width in a corner. The footage's own audio is mapped through
 * untouched (copied when mp4 can hold it, else encoded to AAC); the video is re-encoded to H.264.
 */
export function buildBrollArgs(a: BrollArgs): string[] {
  const n = a.placements.length
  const margin = Math.round(a.width * MARGIN)
  const copies = Array.from({ length: n }, (_, i) => `[o${String(i)}]`)
  const parts = [
    n > 1 ? `[1:v]split=${String(n)}${copies.join('')}` : `[1:v]null${copies[0] ?? ''}`,
  ]
  let last = '[0:v]'
  a.placements.forEach((p, i) => {
    const full = p.mode === 'cutaway' || !p.position || p.position === 'full'
    const size = full
      ? `scale=${String(a.width)}:${String(a.height)}`
      : `scale=${String(Math.round(a.width * CARD))}:-2`
    const place = full ? 'x=0:y=0' : spot(p.position ?? 'bottom-right', margin)
    parts.push(`[o${String(i)}]${size}[s${String(i)}]`)
    const next = i === n - 1 ? '[v]' : `[c${String(i)}]`
    parts.push(
      `${last}[s${String(i)}]overlay=${place}:eof_action=pass:enable='between(t,${String(p.start)},${String(p.end)})'${next}`,
    )
    last = next
  })
  const copyAudio = ['aac', 'mp3', 'alac'].includes(a.audioCodec ?? '')
  return [
    '-y',
    '-i',
    a.source,
    '-i',
    a.overlay,
    '-filter_complex',
    parts.join(';'),
    '-map',
    '[v]',
    '-map',
    '0:a:0?',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '18',
    '-c:a',
    copyAudio ? 'copy' : 'aac',
    '-t',
    String(a.seconds),
    '-movflags',
    '+faststart',
    a.outFile,
  ]
}

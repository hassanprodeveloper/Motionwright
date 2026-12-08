import { z } from 'zod'

export type AudioProbe = { seconds: number; hasAudio: boolean }
export type Probe = (file: string) => Promise<AudioProbe>

const Out = z.object({
  format: z.object({ duration: z.coerce.number().optional() }).optional(),
  streams: z.array(z.object({ codec_type: z.string().optional() })).optional(),
})

/** Arguments that make ffprobe print duration and stream types as JSON. */
export const probeArgs = (file: string): string[] => [
  '-v',
  'error',
  '-show_entries',
  'format=duration:stream=codec_type',
  '-of',
  'json',
  file,
]

/** Reads ffprobe's JSON. Anything unreadable counts as "no audio". */
export function parseProbe(stdout: string): AudioProbe {
  try {
    const out = Out.parse(JSON.parse(stdout))
    return {
      seconds: out.format?.duration ?? 0,
      hasAudio: (out.streams ?? []).some((s) => s.codec_type === 'audio'),
    }
  } catch {
    return { seconds: 0, hasAudio: false }
  }
}

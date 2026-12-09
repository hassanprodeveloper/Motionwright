import { z } from 'zod'
import { VOICE_SAMPLES_DATA } from './voice-samples-data'

export const VoiceSample = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  gender: z.enum(['M', 'F']),
  pitch: z.string().min(1),
  style: z.string().min(1),
  useCase: z.string().min(1),
  file: z.string().regex(/\.wav$/),
})
export type VoiceSample = z.infer<typeof VoiceSample>

export const VOICE_SAMPLES: readonly VoiceSample[] = VOICE_SAMPLES_DATA

export const VOICE_USE_CASES: readonly string[] = [
  ...new Set(VOICE_SAMPLES.map((v) => v.useCase)),
].sort()

export function findVoiceSample(id: string): VoiceSample | undefined {
  return VOICE_SAMPLES.find((v) => v.id === id)
}

export interface VoiceSampleFilter {
  query?: string
  gender?: 'M' | 'F'
  useCase?: string
}

export function filterVoiceSamples(f: VoiceSampleFilter): VoiceSample[] {
  const q = f.query?.trim().toLowerCase() ?? ''
  return VOICE_SAMPLES.filter(
    (v) =>
      (!f.gender || v.gender === f.gender) &&
      (!f.useCase || v.useCase === f.useCase) &&
      (!q || [v.name, v.style, v.useCase].some((s) => s.toLowerCase().includes(q))),
  )
}

/** How a sample reads in lists and in what the agent sees. */
export const voiceSampleLabel = (v: VoiceSample): string =>
  `Voice sample: ${v.name} (${v.style}, ${v.useCase})`

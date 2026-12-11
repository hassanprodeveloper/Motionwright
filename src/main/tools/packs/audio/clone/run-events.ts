import { cpus } from 'node:os'
import { z } from 'zod'
import type { CloneError } from './port'

export const Event = z.discriminatedUnion('event', [
  z.object({ event: z.literal('loaded') }).passthrough(),
  z.object({
    event: z.literal('take'),
    lineId: z.string(),
    take: z.number().int(),
    file: z.string(),
    seconds: z.number().positive(),
    reused: z.boolean().optional(),
  }),
  z.object({ event: z.literal('done') }),
  z.object({ event: z.literal('error'), code: z.string().optional(), message: z.string() }),
])

/** Threads the engine may use: half the cores, 1 to 4, so the app stays responsive (spec 047). */
export const voiceThreads = (): number => Math.min(4, Math.max(1, Math.floor(cpus().length / 2)))

/**
 * No take for this long means the engine is stuck. A take on a slow CPU can take over a minute (spec 038 spike: 69 s
 * for 5 s of audio), so this is far looser than the 3 minutes measured for the old preset engine.
 */
export const IDLE_MS = 600_000

export const CODES: Record<string, CloneError['code']> = { reference_missing: 'ReferenceMissing' }

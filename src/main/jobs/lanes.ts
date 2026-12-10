import { availableParallelism, freemem, totalmem } from 'node:os'
import type { LaneLimits } from '@shared/jobs'

/** What lane sizing looks at (ADR 0022). Read again before each job starts, since free memory moves. */
export type DeviceInfo = {
  /** `os.availableParallelism()`, not `os.cpus().length` (Node docs). */
  cpus: number
  totalMemBytes: number
  freeMemBytes: number
}

const GB = 1024 ** 3
/** Below this free memory, light lanes drop to one worker. */
export const LOW_FREE_MEM_BYTES = 2 * GB
/** Machines with less total memory than this count as low-end. */
export const LOW_TOTAL_MEM_BYTES = 8 * GB
/** Paid APIs (later) mostly wait on the network; a provider's own rate limits apply on top. */
export const MODEL_LANE_LIMIT = 2

/**
 * Worker count per lane for this machine. Pure.
 * - `render` is always 1: HyperFrames already parallelises inside one render (`--workers auto`).
 * - `still` = clamp(floor(cpus / 4), 1, 3); `audio` = clamp(floor(cpus / 4), 1, 2).
 * - Both drop to 1 when free memory < 2 GB or total memory < 8 GB.
 * - `model` = MODEL_LANE_LIMIT.
 *
 * Examples: low-end (4 cpus, 8 GB, 1.5 GB free) → render 1, still 1, audio 1, model 2.
 * Mid (8 cpus, 16 GB, 6 GB free) → render 1, still 2, audio 2, model 2.
 * High-end (16 cpus, 64 GB, 24 GB free) → render 1, still 3, audio 2, model 2.
 */
export function laneLimits(device: DeviceInfo): LaneLimits {
  const low = device.freeMemBytes < LOW_FREE_MEM_BYTES || device.totalMemBytes < LOW_TOTAL_MEM_BYTES
  const quarter = Math.floor(device.cpus / 4)
  const clamp = (n: number, max: number): number => (low ? 1 : Math.min(Math.max(n, 1), max))
  return { render: 1, still: clamp(quarter, 3), audio: clamp(quarter, 2), model: MODEL_LANE_LIMIT }
}

/** Reads the machine via `node:os`. */
export function readDeviceInfo(): DeviceInfo {
  return { cpus: availableParallelism(), totalMemBytes: totalmem(), freeMemBytes: freemem() }
}

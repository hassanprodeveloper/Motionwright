import { join } from 'node:path'
import { z } from 'zod'

/** Spec 054: a long video is built as numbered segments, each its own composition in `<work>/segments/<n>/`. */
export const SegmentNumber = z
  .number()
  .int()
  .min(1)
  .max(99)
  .describe('Segment number of a long video (1, 2, 3 ...); each segment is its own composition.')

/** The folder of a segment, or the work folder itself when the video is not segmented. */
export const segmentRoot = (workRoot: string, segment?: number): string =>
  segment === undefined ? workRoot : join(workRoot, 'segments', String(segment))

/** `<segment root>/renders/<stage>.mp4`. */
export const segmentRender = (
  workRoot: string,
  segment: number,
  stage: 'draft' | 'final',
): string => join(segmentRoot(workRoot, segment), 'renders', `${stage}.mp4`)

export const segmentLabel = (segment?: number): string =>
  segment === undefined ? '' : ` (segment ${String(segment)})`

/** Plain messages for segments 1..count that have no render of this stage yet. */
export function missingSegments(
  workRoot: string,
  count: number,
  stage: 'draft' | 'final',
  exists: (file: string) => boolean,
): string[] {
  return Array.from({ length: count }, (_, i) => i + 1)
    .filter((n) => !exists(segmentRender(workRoot, n, stage)))
    .map((n) => `Segment ${String(n)} has no ${stage} render.`)
}

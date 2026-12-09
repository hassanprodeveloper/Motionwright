import { z } from 'zod'
import { RenderStage } from './render'
import { Media } from './still'

/** Where a run's status comes from: a progress block state, or a finished agent turn. */
export const RunStatus = z.enum([
  'running',
  'queued',
  'retrying',
  'done',
  'failed',
  'cancelled',
  'interrupted',
])
export type RunStatus = z.infer<typeof RunStatus>

export const RunStep = z.object({
  at: z.number().int().nonnegative().optional(),
  label: z.string(),
  detail: z.string().optional(),
  state: z.enum(['running', 'done', 'failed']).optional(),
  /** Milliseconds the step took, when both ends are known. */
  ms: z.number().int().nonnegative().optional(),
})
export type RunStep = z.infer<typeof RunStep>

/** One render or one agent turn of one generation (spec 037). Derived, never stored. */
export const ActivityRun = z.object({
  /** `<generationId>:<blockId>`. */
  id: z.string(),
  generationId: z.uuid(),
  generationTitle: z.string(),
  kind: z.enum(['render', 'agent', 'voiceover']),
  /** Renders only. */
  stage: RenderStage.optional(),
  media: Media.optional(),
  status: RunStatus,
  fraction: z.number().min(0).max(1).optional(),
  label: z.string().optional(),
  /** Absent in chats saved before timestamps existed. */
  startedAt: z.number().int().nonnegative().optional(),
  endedAt: z.number().int().nonnegative().optional(),
  error: z.string().optional(),
  /** True for the newest render of its generation: the only one Retry and Cancel act on. */
  isLatestRender: z.boolean(),
  steps: z.array(RunStep),
})
export type ActivityRun = z.infer<typeof ActivityRun>

/** Newest first, capped so the page stays light. */
export const ACTIVITY_LIMIT = 200

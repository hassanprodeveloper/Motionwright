import { z } from 'zod'
import { PackId, ToolName } from '@shared/tools/manifest'
import { FIND_LIMIT_MAX, MAX_LOAD_PER_CALL } from '@shared/tools/platform'

/** Inputs of the discovery tools (spec 048). */
export const FindInput = z.object({
  query: z.string().trim().min(2).max(200),
  pack: PackId.optional(),
  limit: z.number().int().min(1).max(FIND_LIMIT_MAX).optional(),
})
export type FindInput = z.infer<typeof FindInput>

export const LoadInput = z.object({
  names: z.array(ToolName).min(1).max(MAX_LOAD_PER_CALL),
})
export type LoadInput = z.infer<typeof LoadInput>

export const RunInput = z.object({
  name: ToolName,
  /** The tool's own input, checked against its schema. */
  input: z.record(z.string(), z.unknown()).default({}),
})
export type RunInput = z.infer<typeof RunInput>

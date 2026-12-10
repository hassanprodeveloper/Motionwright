import { z } from 'zod'
import { Availability, PackId, PackTier, ToolName } from './manifest'

/** One tool as Settings/Setup shows it: no schema, just what it is and whether it can run. */
export const ToolStatus = z.object({
  name: ToolName,
  label: z.string(),
  summary: z.string(),
  core: z.boolean(),
  deprecated: z.boolean(),
  availability: Availability,
})
export type ToolStatus = z.infer<typeof ToolStatus>

/** One pack with its tools and what is missing, for the Tools section of Settings and Setup (spec 048). */
export const PackStatus = z.object({
  id: PackId,
  title: z.string(),
  summary: z.string(),
  tier: PackTier,
  version: z.string(),
  /** `ready` when every tool is ready; otherwise the union of what is missing, with one fix line. */
  availability: Availability,
  tools: z.array(ToolStatus),
})
export type PackStatus = z.infer<typeof PackStatus>

import { z } from 'zod'
import { PackStatus } from '../../tools/pack-status'

/**
 * IPC channels of the `tools` domain (spec 048). The agent reaches tools over MCP, not IPC; the UI only
 * needs to show which packs and tools exist and what is missing (R3: "say so and offer install").
 */
export const toolsContract = {
  /** Every registered pack (discovery pack excluded) with per-tool availability, sorted by pack id. */
  'tools:list': {
    input: z.object({}).strict(),
    output: z.array(PackStatus),
  },
} as const

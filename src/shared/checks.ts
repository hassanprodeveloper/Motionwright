import { z } from 'zod'

/** One problem a design guard found in a composition. */
export const Finding = z.object({
  code: z.string().min(1),
  severity: z.enum(['error', 'warning']),
  message: z.string(),
  fixHint: z.string().optional(),
  file: z.string().optional(),
  line: z.number().int().optional(),
})
export type Finding = z.infer<typeof Finding>

export const MAX_CHECK_MESSAGES = 5

/** The short summary of the guards' work that travels with a result and is saved on its version. */
export const Checks = z.object({
  /** Problems left after the checks. */
  errors: z.number().int().min(0),
  warnings: z.number().int().min(0),
  /** Findings that were present on the first check and gone after the automatic fix pass. */
  fixed: z.number().int().min(0),
  messages: z.array(z.string()).max(MAX_CHECK_MESSAGES),
})
export type Checks = z.infer<typeof Checks>

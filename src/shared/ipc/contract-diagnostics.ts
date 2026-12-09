import { z } from 'zod'

/** Diagnostics channel (spec 018), spread into the main contract. */
export const diagnosticsContract = {
  /**
   * Builds the redacted diagnostics text and copies it with main's clipboard. `text` is returned
   * so the user can read exactly what was copied; `copied` is false if the clipboard failed.
   */
  'diagnostics:copy': {
    input: z.object({}),
    output: z.object({ text: z.string(), copied: z.boolean() }),
  },
} as const

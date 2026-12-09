import { z } from 'zod'

/** Voice sample channels (spec 038), spread into the main contract. */
export const voicesContract = {
  /** Installs the voice pack from a zip file the user picked. Rejects anything that is not a valid pack. */
  'voices:importPack': {
    input: z.object({ path: z.string().min(1) }),
    output: z.object({ imported: z.number().int().nonnegative() }),
  },
} as const

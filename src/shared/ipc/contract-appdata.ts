import { z } from 'zod'

/** Where the app keeps its data, for the Settings dialog (spec 036). */
export const appDataContract = {
  'app:dataFolder': { input: z.void(), output: z.object({ path: z.string().min(1) }) },
  /** Shows the data folder in the file manager. */
  'app:revealDataFolder': { input: z.void(), output: z.void() },
} as const

import { z } from 'zod'

export const Settings = z.object({
  schemaVersion: z.literal(1),
  claude: z.object({ lastKnownPath: z.string().optional() }),
  research: z.object({ enabled: z.boolean() }),
})

export type Settings = z.infer<typeof Settings>

export const defaultSettings: Settings = {
  schemaVersion: 1,
  claude: {},
  research: { enabled: true },
}

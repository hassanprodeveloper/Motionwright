import { z } from 'zod'

export const Settings = z.object({
  schemaVersion: z.literal(1),
  claude: z.object({ lastKnownPath: z.string().optional() }),
  research: z.object({ enabled: z.boolean() }),
  /** Platform assistants (spec 017). Defaults keep settings files written before this key loading. */
  platforms: z
    .object({
      youtube: z.object({ enabled: z.boolean().default(true) }).default({ enabled: true }),
    })
    .default({ youtube: { enabled: true } }),
})

export type Settings = z.infer<typeof Settings>

export const defaultSettings: Settings = {
  schemaVersion: 1,
  claude: {},
  research: { enabled: true },
  platforms: { youtube: { enabled: true } },
}

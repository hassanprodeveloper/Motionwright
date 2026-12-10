import { z } from 'zod'

const Hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'expected #RRGGBB')

/** One industry row of the offline table (data from colors.csv + ui-reasoning.csv). */
export const IndustryRowSchema = z.object({
  key: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  label: z.string().min(1),
  primary: Hex,
  secondary: Hex,
  accent: Hex,
  background: Hex,
  foreground: Hex,
  reason: z.string().min(1),
  /** Normalised word stems of the label, used for matching. */
  keywords: z.array(z.string().min(1)).min(1),
})
export type IndustryRow = z.infer<typeof IndustryRowSchema>

/** Stable interface the core `suggest_palette` calls. */
export const IndustrySeedSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  seeds: z.object({ primary: Hex, secondary: Hex.optional(), accent: Hex.optional() }),
  reason: z.string().min(1),
})
export type IndustrySeed = z.infer<typeof IndustrySeedSchema>

/** A ranked match: the seed plus the neutrals and the score. */
export type IndustryMatch = IndustrySeed & {
  background: string
  foreground: string
  score: number
}

export type IndustryQuery = { industry?: string; attributes?: string[] }

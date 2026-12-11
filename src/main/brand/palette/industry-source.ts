import { matchIndustry } from './industry'
import type { PaletteSource, Proposal } from './types'

/** The table row's reason is long; the card shows the first sentence or two. */
const shorten = (s: string): string => (s.length > 160 ? `${s.slice(0, 157).trimEnd()}...` : s)

/**
 * Mode "industry" (spec 049): the offline table of palettes by product type (data adapted from ui-ux-pro-max, MIT).
 * Its colours come from code, so ADR 0001 holds; the contrast fit still adjusts them. No match asks the agent to
 * fall back to a colour the user gave (seed) or a harmony.
 */
export const industrySource: PaletteSource = {
  modes: ['industry'],
  propose: (req) => {
    const matches = matchIndustry({ industry: req.industry, attributes: req.attributes })
    if (matches.length === 0)
      return {
        ok: false,
        error: `No industry in the table matches "${req.industry ?? ''}". Ask the user for a colour, or use mode "seed" or "harmony", or try different words for the industry.`,
      }
    const proposals = matches.slice(0, 3).map((m): Proposal => ({
      name: m.label,
      reason: shorten(m.reason),
      primary: m.seeds.primary,
      secondary: m.seeds.secondary ?? m.seeds.primary,
      accent: m.seeds.accent ?? m.seeds.primary,
      tint: m.seeds.primary,
      appearance: req.appearance ?? 'light',
      keep: [],
    }))
    return { ok: true, proposals }
  },
}

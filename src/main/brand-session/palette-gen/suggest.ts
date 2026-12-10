import type { SuggestPaletteInput } from '@shared/brand-session'
import { fitPalette } from './contrast-fit'
import { resolveAvoid } from './avoid'
import { chromaOf, harmonySource, hueDistance } from './harmony'
import { industrySource } from './industry-source'
import { applyKeep, withKeep } from './keep'
import { moodSource } from './mood-source'
import { schemeSource } from './scheme'
import { bothVariants } from './variants'
import { gateVision } from './vision'
import type { GeneratedPalette, PaletteSource, Proposal } from './types'

export type SuggestResult =
  { ok: true; palettes: GeneratedPalette[] } | { ok: false; error: string }

/** The sources that exist today. The mood mode adds its own here. */
export const DEFAULT_SOURCES: readonly PaletteSource[] = [
  schemeSource,
  harmonySource,
  industrySource,
  moodSource,
]

/** Colours closer in hue than this (degrees, OKLCH) count as the colour to avoid. */
const AVOID_HUE = 25
/** A grey has no hue; below this chroma a colour is never "close" to another. */
const MIN_CHROMA = 0.04

const nearAvoided = (p: Proposal, avoid: readonly string[]): boolean =>
  (['primary', 'secondary', 'accent'] as const).some(
    (r) =>
      !p.keep.includes(r) &&
      chromaOf(p[r]) > MIN_CHROMA &&
      avoid.some((a) => chromaOf(a) > MIN_CHROMA && hueDistance(p[r], a) < AVOID_HUE),
  )

/**
 * suggest_palette (spec 049): proposals from the source of the mode, then the avoid filter and the contrast fit.
 * Every palette returned passes text and accent contrast; the first one is recommended.
 */
export function suggestPalettes(
  input: SuggestPaletteInput,
  sources: readonly PaletteSource[] = DEFAULT_SOURCES,
): SuggestResult {
  let req = withKeep(input)
  if (req.variant === 'both') return bothVariants(req, (r) => suggestPalettes(r, sources))
  if (req.variant) req = { ...req, variant: undefined, appearance: req.variant }
  const source = sources.find((s) => s.modes.includes(req.mode))
  if (!source)
    return {
      ok: false,
      error: `The mode "${req.mode}" is not available yet. Use "industry", "seed" (a colour the user gave or the logo showed) or "harmony".`,
    }
  const made = source.propose(req)
  if (!made.ok) return made
  const avoided = resolveAvoid(req.avoid)
  if (!avoided.ok) return avoided
  const avoid = avoided.hexes
  const palettes: GeneratedPalette[] = []
  for (const raw of made.proposals) {
    const proposal = applyKeep(raw, req.keep)
    if (palettes.length >= req.count) break
    if (nearAvoided(proposal, avoid)) continue
    const fit = fitPalette(proposal)
    if (!fit) continue
    const seen = gateVision(fit.colors, proposal.keep)
    palettes.push({
      name: proposal.name,
      reason: proposal.reason,
      swatches: (['primary', 'secondary', 'accent', 'background', 'text'] as const).map((role) => ({
        role,
        hex: seen.colors[role],
      })),
      badges: fit.badges,
      warnings: seen.warnings,
      ...(palettes.length === 0 ? { recommended: true } : {}),
    })
  }
  if (palettes.length === 0)
    return {
      ok: false,
      error:
        'No palette could be made that is readable and avoids those colours. Try another colour, the other appearance (light or dark), or fewer colours to avoid.',
    }
  return { ok: true, palettes }
}

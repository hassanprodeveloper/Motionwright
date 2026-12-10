import { GENERIC_FAMILIES } from '@shared/brand-kit'
import type { BrandKit } from '@shared/brand-kit'
import type { VerifyFinding } from '@shared/verify'
import { colorDistance, parseColor, PALETTE_TOLERANCE } from '../color'
import type { Rgb } from '../color'
import { colorsIn, fontFamiliesIn } from '../styles'
import type { SourceFile } from '../styles'

/** Always allowed besides the palette: pure black and white (shadows, scrims, text knock-outs). */
export const NEUTRALS = ['#000000', '#ffffff'] as const

const rgb = (hex: string): Rgb => parseColor(hex) ?? [0, 0, 0]

function paletteFindings(sources: readonly SourceFile[], kit: BrandKit): VerifyFinding[] {
  const allowed = [...kit.palette.map((c) => c.hex), ...NEUTRALS].map(rgb)
  const seen = new Set<string>()
  const out: VerifyFinding[] = []
  for (const source of sources) {
    for (const { hex, where } of colorsIn(source)) {
      if (seen.has(hex)) continue
      seen.add(hex)
      const c = rgb(hex)
      if (allowed.some((a) => colorDistance(a, c) <= PALETTE_TOLERANCE)) continue
      const nearest = [...kit.palette].sort(
        (a, b) => colorDistance(rgb(a.hex), c) - colorDistance(rgb(b.hex), c),
      )[0]!
      out.push({
        code: 'off-palette',
        severity: 'error',
        message: `${hex} is not in the ${kit.name} palette.`,
        fix: `Use the ${nearest.role} colour ${nearest.hex}${nearest.name ? ` (${nearest.name})` : ''} or another palette colour.`,
        where,
      })
    }
  }
  return out
}

function fontFindings(sources: readonly SourceFile[], kit: BrandKit): VerifyFinding[] {
  const heading = kit.fonts.heading.family
  const body = kit.fonts.body.family
  const allowed = new Set<string>([heading, body, ...GENERIC_FAMILIES].map((f) => f.toLowerCase()))
  const seen = new Set<string>()
  const out: VerifyFinding[] = []
  for (const source of sources) {
    for (const { family, where } of fontFamiliesIn(source)) {
      if (allowed.has(family) || seen.has(family)) continue
      seen.add(family)
      out.push({
        code: 'off-font',
        severity: 'error',
        message: `The font "${family}" is not a ${kit.name} font.`,
        fix: `Use ${heading} for headings and ${body} for body text.`,
        where,
      })
    }
  }
  return out
}

/**
 * Enforces the kit's palette and fonts (PRD R6; the rest of the kit is advisory):
 * - every literal colour must be within PALETTE_TOLERANCE of a palette hex or a neutral (`off-palette`, error,
 *   one finding per colour naming the nearest palette role);
 * - every primary font family must be the kit's heading or body family, generic families allowed as
 *   fallbacks only (`off-font`, error).
 */
export const checkBrand = (sources: readonly SourceFile[], kit: BrandKit): VerifyFinding[] => [
  ...paletteFindings(sources, kit),
  ...fontFindings(sources, kit),
]

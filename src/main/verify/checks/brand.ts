import type { BrandKit } from '@shared/brand-kit'
import type { VerifyFinding } from '@shared/verify'
import { notImplemented } from '../../harness/not-implemented'
import type { SourceFile } from '../styles'

/** Always allowed besides the palette: pure black and white (shadows, scrims, text knock-outs). */
export const NEUTRALS = ['#000000', '#ffffff'] as const

/**
 * Enforces the kit's palette and fonts (PRD R6; the rest of the kit is advisory):
 * - every literal colour must be within PALETTE_TOLERANCE of a palette hex or a neutral (`off-palette`, error,
 *   one finding per colour naming the nearest palette role);
 * - every primary font family must be the kit's heading or body family, generic families allowed as
 *   fallbacks only (`off-font`, error).
 */
export const checkBrand: (sources: readonly SourceFile[], kit: BrandKit) => VerifyFinding[] = () =>
  notImplemented('checkBrand')

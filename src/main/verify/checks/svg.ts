import type { VerifyFinding } from '@shared/verify'
import { notImplemented } from '../../harness/not-implemented'

export const MAX_LOGO_COLORS = 4

/**
 * Logo SVG checks:
 * - `svg-unsafe` (error): <script>, on* handlers, <foreignObject>, external href/xlink:href, <image>;
 * - `svg-structure` (error): no <svg> root or no viewBox; (warning): non-square viewBox,
 *   more than MAX_LOGO_COLORS colours, <text> (fonts are not embedded; convert to paths),
 *   strokes thinner than 1% of the viewBox (vanish at 16 px).
 */
export const checkSvg: (svg: string, file: string) => VerifyFinding[] = () =>
  notImplemented('checkSvg')

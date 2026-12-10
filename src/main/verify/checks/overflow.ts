import type { Layout, VerifyFinding } from '@shared/verify'
import { notImplemented } from '../../harness/not-implemented'

/** Pixels of slack before a box counts as overflowing (sub-pixel rounding). */
export const OVERFLOW_SLACK_PX = 1

/**
 * Text that does not fit: a text box whose scroll size exceeds its client size by more than the slack
 * (`text-overflow`, error), or any text/logo box that reaches outside the canvas (`off-canvas`, error).
 */
export const checkOverflow: (layout: Layout) => VerifyFinding[] = () =>
  notImplemented('checkOverflow')

import type { Layout, VerifyFinding } from '@shared/verify'
import { notImplemented } from '../../harness/not-implemented'

/** WCAG 2.x: normal text needs 4.5:1, large text (≥ 24 px, or ≥ 18.66 px at weight ≥ 700) needs 3:1. */
export const MIN_CONTRAST = 4.5
export const MIN_CONTRAST_LARGE = 3

/**
 * Contrast of each text box's colour against its background: below the large-text minimum is an error,
 * between that and the normal minimum (for normal text) a warning. Code `contrast`; worst first, one per box.
 */
export const checkContrast: (layout: Layout) => VerifyFinding[] = () =>
  notImplemented('checkContrast')

/** Smallest readable text as a fraction of the canvas height: below 2.5% warns, below 1.5% errors (`small-text`). */
export const SMALL_TEXT_WARN = 0.025
export const SMALL_TEXT_ERROR = 0.015

export const checkSmallText: (layout: Layout) => VerifyFinding[] = () =>
  notImplemented('checkSmallText')

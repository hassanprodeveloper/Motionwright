import type { Layout, LayoutBox, VerifyFinding } from '@shared/verify'
import { contrastRatio, parseColor } from '../color'

/** WCAG 2.x: normal text needs 4.5:1, large text (≥ 24 px, or ≥ 18.66 px at weight ≥ 700) needs 3:1. */
export const MIN_CONTRAST = 4.5
export const MIN_CONTRAST_LARGE = 3

const isLarge = (b: LayoutBox): boolean =>
  b.fontSize >= 24 || (b.fontSize >= 18.66 && b.fontWeight >= 700)
const readable = (b: LayoutBox): boolean => b.role === 'text' && b.text.trim().length > 0
const name = (b: LayoutBox): string => `"${b.text.slice(0, 40)}"`

/**
 * Contrast of each text box's colour against its background: below the large-text minimum is an error,
 * between that and the normal minimum (for normal text) a warning. Code `contrast`; worst first, one per box.
 */
export function checkContrast(layout: Layout): VerifyFinding[] {
  const rated = layout.boxes.flatMap((b) => {
    const fg = parseColor(b.color)
    const bg = parseColor(b.background)
    return readable(b) && fg && bg ? [{ b, ratio: contrastRatio(fg, bg) }] : []
  })
  return rated
    .filter(({ b, ratio }) => ratio < (isLarge(b) ? MIN_CONTRAST_LARGE : MIN_CONTRAST))
    .sort((x, y) => x.ratio - y.ratio)
    .map(({ b, ratio }) => {
      const need = isLarge(b) ? MIN_CONTRAST_LARGE : MIN_CONTRAST
      return {
        code: 'contrast' as const,
        severity: ratio < MIN_CONTRAST_LARGE ? ('error' as const) : ('warning' as const),
        message: `Text ${name(b)} has a contrast of ${ratio.toFixed(1)}:1 against its background (needs ${need}:1).`,
        fix: 'Use a much lighter text colour on a dark background, or a much darker one on a light background.',
        where: b.selector.slice(0, 120),
      }
    })
}

/** Smallest readable text as a fraction of the canvas height: below 2.5% warns, below 1.5% errors (`small-text`). */
export const SMALL_TEXT_WARN = 0.025
export const SMALL_TEXT_ERROR = 0.015

export function checkSmallText(layout: Layout): VerifyFinding[] {
  const h = layout.canvas.height
  const min = Math.ceil(h * SMALL_TEXT_WARN)
  return layout.boxes
    .filter((b) => readable(b) && b.fontSize / h < SMALL_TEXT_WARN)
    .sort((a, b) => a.fontSize - b.fontSize)
    .map((b) => ({
      code: 'small-text' as const,
      severity: b.fontSize / h < SMALL_TEXT_ERROR ? ('error' as const) : ('warning' as const),
      message: `Text ${name(b)} is ${Math.round(b.fontSize)}px, hard to read on a ${h}px tall canvas.`,
      fix: `Make every text at least ${min}px tall (2.5% of the canvas height).`,
      where: b.selector.slice(0, 120),
    }))
}

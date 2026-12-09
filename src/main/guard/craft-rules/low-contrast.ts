import { contrastRatio, parseColor } from './color'
import type { Rgb } from './color'
import type { CraftRule, CssRule } from './types'

const MIN_RATIO = 3
const PAGE = /^(html|body|:root|\*|#root)$/i

const background = (r: CssRule): Rgb | undefined => {
  const v = r.decls['background-color'] ?? r.decls['background']
  return v ? parseColor(v) : undefined
}

export const lowContrast: CraftRule = ({ rules, file }) => {
  const page = rules
    .filter((r) => PAGE.test(r.selector.trim()))
    .map(background)
    .find(Boolean)
  const worst = rules.flatMap((r) => {
    const text = r.decls['color'] ? parseColor(r.decls['color']) : undefined
    const bg = background(r) ?? page
    return text && bg ? [{ selector: r.selector, ratio: contrastRatio(text, bg) }] : []
  })
  const bad = worst.filter((w) => w.ratio < MIN_RATIO).sort((a, b) => a.ratio - b.ratio)[0]
  if (!bad) return []
  return [
    {
      code: 'craft_low_contrast',
      severity: 'error',
      message: `Text in "${bad.selector}" has a contrast ratio of ${bad.ratio.toFixed(1)} against its background (minimum ${MIN_RATIO}).`,
      fixHint:
        'Use a much lighter text colour on a dark background, or a much darker one on a light background.',
      file,
    },
  ]
}

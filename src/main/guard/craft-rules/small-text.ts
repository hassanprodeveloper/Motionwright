import type { Finding } from '@shared/checks'
import type { CraftRule } from './types'

const WARN_BELOW = 0.025
const ERROR_BELOW = 0.015

/** Pixel size from a font-size value or the size token of a `font` shorthand. Only px, rem and em are understood. */
function pixels(value: string, shorthand: boolean): number | undefined {
  const m = (
    shorthand ? /(?:^|\s)(\d*\.?\d+)(px|rem|em)(?:\/|\s|$)/ : /^(\d*\.?\d+)(px|rem|em)$/
  ).exec(value.trim())
  if (!m) return undefined
  return Number(m[1]) * (m[2] === 'px' ? 1 : 16)
}

export const smallText: CraftRule = ({ rules, canvas, file }) => {
  const sizes = rules.flatMap((r) => {
    const size = r.decls['font-size']
    const font = r.decls['font']
    const px = size ? pixels(size, false) : font ? pixels(font, true) : undefined
    return px === undefined ? [] : [px]
  })
  if (!sizes.length) return []
  const smallest = Math.min(...sizes)
  const ratio = smallest / canvas.height
  if (ratio >= WARN_BELOW) return []
  const finding: Finding = {
    code: 'craft_small_text',
    severity: ratio < ERROR_BELOW ? 'error' : 'warning',
    message: `Text as small as ${smallest}px is hard to read on a ${canvas.height}px tall canvas.`,
    fixHint: `Make every text at least ${Math.ceil(canvas.height * WARN_BELOW)}px tall (2.5% of the canvas height).`,
    file,
  }
  return [finding]
}

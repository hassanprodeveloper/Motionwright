import type { Layout, LayoutBox, VerifyFinding } from '@shared/verify'

/** Pixels of slack before a box counts as overflowing (sub-pixel rounding). */
export const OVERFLOW_SLACK_PX = 1

const label = (b: LayoutBox): string => (b.text ? `"${b.text.slice(0, 40)}"` : b.selector)

const overflows = (b: LayoutBox): boolean =>
  b.scroll.width > b.client.width + OVERFLOW_SLACK_PX ||
  b.scroll.height > b.client.height + OVERFLOW_SLACK_PX

const leaves = (b: LayoutBox, canvas: Layout['canvas']): boolean =>
  b.rect.x < -OVERFLOW_SLACK_PX ||
  b.rect.y < -OVERFLOW_SLACK_PX ||
  b.rect.x + b.rect.width > canvas.width + OVERFLOW_SLACK_PX ||
  b.rect.y + b.rect.height > canvas.height + OVERFLOW_SLACK_PX

/**
 * Text that does not fit: a text box whose scroll size exceeds its client size by more than the slack
 * (`text-overflow`, error), or any text/logo box that reaches outside the canvas (`off-canvas`, error).
 */
export function checkOverflow(layout: Layout): VerifyFinding[] {
  const out: VerifyFinding[] = []
  for (const b of layout.boxes) {
    if (b.role === 'text' && overflows(b)) {
      out.push({
        code: 'text-overflow',
        severity: 'error',
        message: `Text ${label(b)} does not fit its box (${Math.round(b.scroll.width)}×${Math.round(b.scroll.height)} in ${Math.round(b.client.width)}×${Math.round(b.client.height)}).`,
        fix: 'Shorten the text, lower the font size, or give the box more room.',
        where: b.selector.slice(0, 120),
      })
    }
    if ((b.role === 'text' || b.role === 'logo') && leaves(b, layout.canvas)) {
      out.push({
        code: 'off-canvas',
        severity: 'error',
        message: `The ${b.role} ${label(b)} reaches outside the ${layout.canvas.width}×${layout.canvas.height} canvas.`,
        fix: 'Move or shrink it so it sits fully inside the canvas.',
        where: b.selector.slice(0, 120),
      })
    }
  }
  return out
}

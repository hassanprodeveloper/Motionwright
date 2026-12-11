import type { KeepOut, SafeInsets } from '@shared/design-targets'
import type { Layout, LayoutBox, VerifyFinding } from '@shared/verify'

const SIDES = ['top', 'right', 'bottom', 'left'] as const

function sidesCrossed(b: LayoutBox, canvas: Layout['canvas'], safe: SafeInsets): string[] {
  const { x, y, width, height } = b.rect
  const crossed = {
    top: y < canvas.height * safe.top,
    right: x + width > canvas.width * (1 - safe.right),
    bottom: y + height > canvas.height * (1 - safe.bottom),
    left: x < canvas.width * safe.left,
  }
  return SIDES.filter((s) => crossed[s])
}

function overlaps(b: LayoutBox, canvas: Layout['canvas'], k: KeepOut): boolean {
  const kx = k.x * canvas.width
  const ky = k.y * canvas.height
  const { x, y, width, height } = b.rect
  return (
    x < kx + k.w * canvas.width && x + width > kx && y < ky + k.h * canvas.height && y + height > ky
  )
}

/**
 * Text and logo boxes must lie inside the safe insets and outside every keep-out region of the target
 * (`safe-area`, error; the message names the side or the region, e.g. "video length badge").
 * Boxes with role `image` or `box` (backgrounds, photos, shapes) may bleed to the edges.
 */
export function checkSafeArea(
  layout: Layout,
  area: { safe: SafeInsets; keepOut: readonly KeepOut[] },
): VerifyFinding[] {
  const out: VerifyFinding[] = []
  for (const b of layout.boxes) {
    if (b.role !== 'text' && b.role !== 'logo') continue
    const name = b.text ? `"${b.text.slice(0, 40)}"` : b.selector
    const where = b.selector.slice(0, 120)
    const sides = sidesCrossed(b, layout.canvas, area.safe)
    if (sides.length) {
      out.push({
        code: 'safe-area',
        severity: 'error',
        message: `The ${b.role} ${name} crosses the safe area on the ${sides.join(' and ')}.`,
        fix: `Move it inward so it keeps clear of the ${sides.join(' and ')} edge.`,
        where,
      })
    }
    for (const k of area.keepOut) {
      if (!overlaps(b, layout.canvas, k)) continue
      out.push({
        code: 'safe-area',
        severity: 'error',
        message: `The ${b.role} ${name} sits under the ${k.label}.`,
        fix: `Move it out of the ${k.label} area; the platform covers it.`,
        where,
      })
    }
  }
  return out
}

import { hsl, parseColor } from './color'
import type { CraftRule } from './types'

const STOP = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\(\s*\d+[\s,]+\d+[\s,]+\d+/g

type Hue = 'purple' | 'blue' | undefined
function hueOf(colour: string): Hue {
  const rgb = parseColor(colour)
  if (!rgb) return undefined
  const { h, s, l } = hsl(rgb)
  if (s < 0.35 || l < 0.15 || l > 0.85) return undefined
  if (h >= 255 && h <= 320) return 'purple'
  if (h >= 195 && h < 255) return 'blue'
  return undefined
}

/** The default "AI" look: a gradient from purple to blue (or back). */
export const genericGradient: CraftRule = ({ rules, file }) => {
  for (const r of rules) {
    const value = r.decls['background'] ?? r.decls['background-image'] ?? ''
    for (const g of value.matchAll(/(?:linear|radial|conic)-gradient\((.*)\)/gi)) {
      const hues = new Set((g[1]?.match(STOP) ?? []).map(hueOf))
      if (hues.has('purple') && hues.has('blue'))
        return [
          {
            code: 'craft_generic_gradient',
            severity: 'warning',
            message: `"${r.selector}" uses a purple-to-blue gradient, the most generic look there is.`,
            fixHint:
              'Use a flat colour, or a gradient between two close shades of one hue from the palette.',
            file,
          },
        ]
    }
  }
  return []
}

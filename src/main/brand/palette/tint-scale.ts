import { clampChroma, converter, formatHex } from 'culori'
import { fitPalette } from './contrast-fit'
import type { GeneratedPalette } from './types'

/**
 * A 50 to 950 shade scale of one colour, built in OKLCH with culori (MIT). The idea (a fixed lightness per step,
 * the hue kept, the chroma eased off towards white and black, the given colour pinned at its nearest step) follows
 * the shade logic of bourhaouta/vscode-tailwindshades (MIT); only the idea is taken, no code.
 */
export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

/** OKLCH lightness of each step, light to dark. */
const LIGHTNESS = [0.97, 0.93, 0.87, 0.79, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3, 0.22] as const

const toOklch = converter('oklch')
const hexAt = (l: number, c: number, h: number): string =>
  formatHex(clampChroma({ mode: 'oklch', l, c, h }, 'oklch')) ?? '#000000'

export type Shade = { step: (typeof STEPS)[number]; hex: string }

export function tintScale(hex: string): Shade[] {
  const base = toOklch(hex)
  if (!base) return []
  const hue = base.h ?? 0
  const pinned = LIGHTNESS.reduce(
    (best, l, i) => (Math.abs(l - base.l) < Math.abs(LIGHTNESS[best]! - base.l) ? i : best),
    0,
  )
  return STEPS.map((step, i) => {
    if (i === pinned) return { step, hex: hex.toLowerCase() }
    // The further a step is from the given colour's lightness, the less chroma it keeps.
    const keep = Math.max(0.15, 1 - 1.6 * Math.abs(LIGHTNESS[i]! - LIGHTNESS[pinned]!))
    return { step, hex: hexAt(LIGHTNESS[i]!, base.c * keep, hue) }
  })
}

/**
 * The scale as a palette option: the colour stays the main colour, a darker shade is the second colour and a
 * lighter one the accent; background and text come from the usual contrast fit. The scale is listed in the reason.
 * Undefined when no readable palette exists for the colour.
 */
export function tintScalePalette(
  hex: string,
  appearance: 'light' | 'dark',
): GeneratedPalette | undefined {
  const scale = tintScale(hex)
  const at = scale.findIndex((s) => s.hex === hex.toLowerCase())
  if (at < 0) return undefined
  const fit = fitPalette({
    name: 'Tint scale',
    reason: '',
    primary: hex.toLowerCase(),
    secondary: scale[Math.min(at + 3, 10)]!.hex,
    accent: scale[Math.max(at - 2, 0)]!.hex,
    tint: hex,
    appearance,
    keep: ['primary'],
  })
  if (!fit) return undefined
  return {
    name: 'Tint scale',
    reason: `Shades of your colour: ${scale.map((s) => `${s.step} ${s.hex}`).join(', ')}.`,
    swatches: (['primary', 'secondary', 'accent', 'background', 'text'] as const).map((role) => ({
      role,
      hex: fit.colors[role],
    })),
    badges: fit.badges,
    warnings: [],
    recommended: true,
  }
}

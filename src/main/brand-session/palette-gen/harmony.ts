import { clampChroma, converter, formatHex } from 'culori'
import { HARMONIES } from '@shared/brand-session'
import type { PaletteSource, Proposal } from './types'

type Harmony = (typeof HARMONIES)[number]

/** Adapter over culori 4.0.2 (MIT): colour maths in OKLCH, so a rotation keeps the same lightness and feel. */
const toOklch = converter('oklch')

const hexOf = (l: number, c: number, h: number): string =>
  formatHex(clampChroma({ mode: 'oklch', l, c, h }, 'oklch')) ?? '#000000'

/** Hue of a colour in degrees, 0 for a grey. */
export const hueOf = (hex: string): number => toOklch(hex)?.h ?? 0
export const chromaOf = (hex: string): number => toOklch(hex)?.c ?? 0

/** Smallest angle between two hues, 0 to 180. */
export const hueDistance = (a: string, b: string): number => {
  const d = Math.abs(hueOf(a) - hueOf(b)) % 360
  return d > 180 ? 360 - d : d
}

/** The colour turned round the wheel by `degrees`, same lightness and chroma where the screen allows. */
export function rotate(hex: string, degrees: number): string {
  const c = toOklch(hex)
  return c ? hexOf(c.l, c.c, (c.h ?? 0) + degrees) : hex
}

/** Turns of the secondary and the accent for each rule. */
const RULES: Record<Harmony, { turns: [number, number]; label: string; why: string }> = {
  analogous: {
    turns: [30, -30],
    label: 'Analogous',
    why: 'neighbours on the colour wheel: calm and cohesive',
  },
  complementary: {
    turns: [30, 180],
    label: 'Complementary',
    why: 'the accent sits opposite the main colour: strong contrast',
  },
  triadic: {
    turns: [120, 240],
    label: 'Triadic',
    why: 'three evenly spaced hues: lively and balanced',
  },
  'split-complementary': {
    turns: [150, 210],
    label: 'Split-complementary',
    why: 'the accent sits beside the opposite hue: contrast, softer than a direct pair',
  },
}

/** The harmony mode: the same seed, with a rule of the colour wheel for the other roles. */
export const harmonySource: PaletteSource = {
  modes: ['harmony'],
  propose: (req) => {
    const seed = req.seed?.map((s) => s.toLowerCase())
    if (!seed?.length)
      return {
        ok: false,
        error:
          'Harmony needs a colour to start from. Ask the user for one, or read their logo or site.',
      }
    const first = req.harmony ?? 'complementary'
    const order = [first, ...HARMONIES.filter((h) => h !== first)]
    const proposals = order.map((h): Proposal => {
      const rule = RULES[h]
      const base = seed[0]!
      return {
        name: `${rule.label} palette`,
        reason: `${rule.label}: ${rule.why}.`,
        primary: base,
        secondary: seed[2] ?? rotate(base, rule.turns[0]),
        accent: seed[1] ?? rotate(base, rule.turns[1]),
        tint: base,
        appearance: req.appearance ?? 'light',
        keep: [
          'primary',
          ...(seed[1] ? (['accent'] as const) : []),
          ...(seed[2] ? (['secondary'] as const) : []),
        ],
      }
    })
    return { ok: true, proposals }
  },
}

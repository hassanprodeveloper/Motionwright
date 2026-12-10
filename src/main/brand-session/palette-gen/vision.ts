import {
  clampChroma,
  converter,
  differenceCiede2000,
  filterDeficiencyDeuter,
  filterDeficiencyProt,
  filterDeficiencyTrit,
  formatHex,
  parse,
} from 'culori'
import type { ColorRole } from '@shared/brand-session'
import { contrastRatio } from '../contrast'
import { ACCENT_MIN } from './contrast-fit'

type Colors = Record<ColorRole, string>

/**
 * Two colours count as apart when their CIEDE2000 distance is at least this. Under normal vision about 2 is the
 * smallest difference an eye notices and about 10 reads as two clearly different colours; 8 is the line where two
 * brand colours still do not blur into one on a screen. Full-strength simulations (severity 1) are used.
 */
export const MIN_DISTINCT = 8

const KINDS = [
  { name: 'red-green', filters: [filterDeficiencyProt(1), filterDeficiencyDeuter(1)] },
  { name: 'blue-yellow', filters: [filterDeficiencyTrit(1)] },
] as const

const PAIRS = [
  ['primary', 'accent', 'Main', 'accent'],
  ['primary', 'secondary', 'Main', 'second colour'],
  ['accent', 'background', 'Accent', 'background'],
] as const

const distance = differenceCiede2000()
const toOklch = converter('oklch')

/** The kinds of colour blindness under which a pair that looks different to everyone looks alike. */
function failingKinds(hexA: string, hexB: string): string[] {
  const a = parse(hexA)
  const b = parse(hexB)
  if (!a || !b || distance(a, b) < MIN_DISTINCT) return []
  return KINDS.filter((k) => k.filters.some((f) => distance(f(a), f(b)) < MIN_DISTINCT)).map(
    (k) => k.name,
  )
}

const problems = (c: Colors) =>
  PAIRS.flatMap(([x, y, nx, ny]) =>
    failingKinds(c[x], c[y]).map(
      (kind) => `${nx} and ${ny} look alike for ${kind} colour blindness.`,
    ),
  )

/** Lightness steps then hue turns, smallest first; the order is fixed so the result is the same every time. */
const NUDGES = [0.06, -0.06, 0.12, -0.12, 0.18, -0.18].flatMap((dl) =>
  [0, 20, -20, 40, -40].map((dh) => ({ dl, dh })),
)

function nudged(hex: string, dl: number, dh: number): string | undefined {
  const c = toOklch(hex)
  if (!c) return undefined
  return formatHex(
    clampChroma(
      { mode: 'oklch', l: Math.min(1, Math.max(0, c.l + dl)), c: c.c, h: (c.h ?? 0) + dh },
      'oklch',
    ),
  )
}

/**
 * Colour-blindness gate (spec 049). Simulates protanopia, deuteranopia and tritanopia and checks main vs accent,
 * main vs second and accent vs background. On failure it first nudges a colour the code generated (accent, then
 * second; never one the user gave, never the main colour) by a small lightness and hue step that keeps the accent
 * readable; if nothing fixes it, the palette stays as it is and carries a plain-language warning.
 */
export function gateVision(
  colors: Colors,
  keep: readonly ColorRole[],
): { colors: Colors; warnings: string[] } {
  if (problems(colors).length === 0) return { colors, warnings: [] }
  for (const role of ['accent', 'secondary'] as const) {
    if (keep.includes(role)) continue
    for (const { dl, dh } of NUDGES) {
      const hex = nudged(colors[role], dl, dh)
      if (!hex) continue
      if (role === 'accent' && contrastRatio(hex, colors.background) < ACCENT_MIN) continue
      const candidate = { ...colors, [role]: hex }
      if (problems(candidate).length === 0) return { colors: candidate, warnings: [] }
    }
  }
  return { colors, warnings: [...new Set(problems(colors))] }
}

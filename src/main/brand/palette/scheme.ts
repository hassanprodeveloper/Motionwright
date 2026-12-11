import {
  Hct,
  SchemeExpressive,
  SchemeTonalSpot,
  SchemeVibrant,
  argbFromHex,
  hexFromArgb,
} from '@material/material-color-utilities'
import type { DynamicScheme } from '@material/material-color-utilities'
import type { PaletteSource, Proposal } from './types'

/**
 * Adapter over @material/material-color-utilities 0.4.0 (Apache-2.0): tonal palettes of a seed in HCT, in three
 * Material variants. The seed stays the main colour as given; the other roles come from the scheme's palettes.
 */
const VARIANTS: {
  name: string
  why: string
  make: (seed: Hct, isDark: boolean) => DynamicScheme
}[] = [
  {
    name: 'Balanced',
    why: 'a tonal scheme: quiet supporting colours that let the main colour lead',
    make: (h, d) => new SchemeTonalSpot(h, d, 0),
  },
  {
    name: 'Vivid',
    why: 'a vibrant scheme: richer supporting colours around the same main colour',
    make: (h, d) => new SchemeVibrant(h, d, 0),
  },
  {
    name: 'Playful',
    why: 'an expressive scheme: supporting colours that turn away from the main hue',
    make: (h, d) => new SchemeExpressive(h, d, 0),
  },
]

export const schemeSource: PaletteSource = {
  modes: ['seed'],
  propose: (req) => {
    const seed = req.seed?.map((s) => s.toLowerCase())
    if (!seed?.length)
      return {
        ok: false,
        error:
          'A palette needs a colour to start from. Ask the user for one, or read their logo or site.',
      }
    const isDark = req.appearance === 'dark'
    const tone = isDark ? 80 : 40
    const proposals = VARIANTS.map((v): Proposal => {
      const s = v.make(Hct.fromInt(argbFromHex(seed[0]!)), isDark)
      return {
        name: `${v.name} ${isDark ? 'dark' : 'light'}`,
        reason: `Around your colour: ${v.why}.`,
        primary: seed[0]!,
        secondary: seed[2] ?? hexFromArgb(s.secondaryPalette.tone(tone)),
        accent: seed[1] ?? hexFromArgb(s.tertiaryPalette.tone(tone)),
        tint: hexFromArgb(s.neutralVariantPalette.tone(50)),
        appearance: isDark ? 'dark' : 'light',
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

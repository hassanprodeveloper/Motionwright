import type { SuggestPaletteInput } from '@shared/brand-palette'
import type { GeneratedPalette } from './types'

type Run = (
  req: SuggestPaletteInput,
) => { ok: true; palettes: GeneratedPalette[] } | { ok: false; error: string }

const NAME_MAX = 40
/** A name without a trailing "light" or "dark", so the two appearances of one palette share a base. */
const baseOf = (name: string): string => name.replace(/\s+(light|dark)$/i, '')
const named = (p: GeneratedPalette, base: string, side: 'light' | 'dark'): GeneratedPalette => ({
  ...p,
  name: `${base.slice(0, NAME_MAX - side.length - 1)} ${side}`,
})

const withoutRecommended = (p: GeneratedPalette): GeneratedPalette => {
  const copy = { ...p }
  delete copy.recommended
  return copy
}

/**
 * variant "both" (spec 049): the same request in the light and in the dark appearance, paired by palette name,
 * so the two sets share the seed and the source. Each is contrast-checked by the normal fit; the first pair that
 * passes in both is returned (light first, recommended), because the card shows at most three palettes.
 */
export function bothVariants(req: SuggestPaletteInput, run: Run) {
  const light = run({ ...req, variant: undefined, appearance: 'light', count: 3 })
  if (!light.ok) return light
  const dark = run({ ...req, variant: undefined, appearance: 'dark', count: 3 })
  if (!dark.ok) return dark
  for (const l of light.palettes) {
    const d = dark.palettes.find((p) => baseOf(p.name) === baseOf(l.name))
    if (!d) continue
    const base = baseOf(l.name)
    return {
      ok: true as const,
      palettes: [
        { ...named(l, base, 'light'), recommended: true },
        withoutRecommended(named(d, base, 'dark')),
      ],
    }
  }
  return {
    ok: false as const,
    error:
      'No palette is readable in both the light and the dark appearance. Ask for one appearance, or try another colour.',
  }
}

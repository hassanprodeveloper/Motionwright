import { converter } from 'culori'
import { MOODS } from '@shared/brand-session'
import { MOOD_SPECS, moodColours } from './mood'
import type { PaletteSource, Proposal } from './types'

const toHsl = converter('hsl')
const LABELS = ['Core', 'Shifted', 'Wide'] as const
const WORDS = MOODS.join(', ')

/**
 * Mode "mood" (spec 049): a mood word becomes fixed hue, saturation, lightness and easing parameters (mood.ts), so
 * the output is reproducible. With a seed the user's colour stays the main colour and the ramps start from its hue.
 */
export const moodSource: PaletteSource = {
  modes: ['mood'],
  propose: (req) => {
    if (!req.mood)
      return {
        ok: false,
        error: `Mode "mood" needs a mood word: ${WORDS}. Ask the user which feeling fits, or use another mode.`,
      }
    const seed = req.seed?.[0]?.toLowerCase()
    const startHue = seed ? toHsl(seed)?.h : undefined
    const proposals = [0, 1, 2].map((i): Proposal => {
      const c = moodColours(req.mood!, i, startHue)
      const primary = seed ?? c.primary
      return {
        name: `${req.mood![0]!.toUpperCase()}${req.mood!.slice(1)} ${LABELS[i]}`,
        reason: `A ${req.mood} palette: ${MOOD_SPECS[req.mood!].why}.`,
        primary,
        secondary: c.secondary,
        accent: c.accent,
        tint: primary,
        appearance: req.appearance ?? 'light',
        keep: seed ? ['primary'] : [],
      }
    })
    return { ok: true, proposals }
  },
}

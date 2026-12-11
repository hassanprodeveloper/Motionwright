import { z } from 'zod'
import { HexColor } from './brand-kit'

/** Palette suggestions made by code (spec 057, ported from main's spec 049). The agent never writes a hex code. */

export const MAX_SWATCHES = 6
export const MIN_CONTRAST = 4.5

/** A colour read from a logo or image: where it sits and how much of it there is. */
export const Swatch = z.object({
  hex: HexColor,
  share: z.number().min(0).max(1),
  role: z.enum(['dark', 'light', 'vivid', 'muted']),
})
export type Swatch = z.infer<typeof Swatch>

/** The five roles a suggested palette fills. */
export const ColorRole = z.enum(['primary', 'secondary', 'accent', 'background', 'text'])
export type ColorRole = z.infer<typeof ColorRole>

/** One checked palette: five roles, every colour made or kept by code, with its contrast results. */
export const PaletteOption = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  reason: z.string().min(1).max(200),
  swatches: z.array(z.object({ role: ColorRole, hex: HexColor })).length(5),
  badges: z.array(z.object({ label: z.string(), ratio: z.number(), pass: z.boolean() })),
  recommended: z.boolean().optional(),
  /** Plain-language colour-blindness warnings the code could not fix. */
  warnings: z.array(z.string().max(120)).default([]),
})
export type PaletteOption = z.infer<typeof PaletteOption>

export const PALETTE_MODES = ['industry', 'harmony', 'seed', 'mood', 'keep'] as const
export const MOODS = ['playful', 'calm', 'bold', 'premium', 'warm', 'cool', 'energetic'] as const
export const HARMONIES = ['analogous', 'complementary', 'triadic', 'split-complementary'] as const
const Words = z.string().trim().min(1).max(60)

/** What the agent may choose; colours are made in code (ADR 0001). A seed must be a colour the user gave. */
export const SuggestPaletteInput = z.object({
  mode: z.enum(PALETTE_MODES),
  seed: z.array(HexColor).max(3).optional(),
  harmony: z.enum(HARMONIES).optional(),
  /** Mode "mood": each word maps to fixed hue, saturation, lightness and easing. */
  mood: z.enum(MOODS).optional(),
  /** `both` makes a light and a dark set of the same palettes; it replaces `appearance`. */
  variant: z.enum(['light', 'dark', 'both']).optional(),
  appearance: z.enum(['light', 'dark']).optional(),
  industry: Words.optional(),
  attributes: z.array(Words).max(6).optional(),
  audience: Words.optional(),
  usage: Words.optional(),
  /** Colours to keep away from: names ("brown") or hex codes the user gave. Code filters by hue distance. */
  avoid: z.array(z.string().trim().min(1).max(30)).max(6).optional(),
  /** Colours the user wants kept exactly (main, accent, second, in that order); only the other roles are generated. */
  keep: z.array(HexColor).max(3).optional(),
  count: z.number().int().min(1).max(3).default(3),
})
export type SuggestPaletteInput = z.infer<typeof SuggestPaletteInput>

/** tint_scale: one colour of the kit or given by the user; the 50 to 950 scale is built in code. */
export const TintScaleInput = z.object({
  color: HexColor,
  appearance: z.enum(['light', 'dark']).optional(),
})
export type TintScaleInput = z.infer<typeof TintScaleInput>

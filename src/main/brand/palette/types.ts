import type { ColorRole, PaletteOption, SuggestPaletteInput } from '@shared/brand-palette'

/**
 * What a palette source hands to the contrast fit: the colours it chose (hex), where the neutrals take their
 * tint from, and which roles are the user's own and must stay exactly as given.
 */
export type Proposal = {
  name: string
  /** One line for the card; a table source keeps its row's reason here. */
  reason: string
  primary: string
  secondary: string
  accent: string
  /** Neutrals (background, text) are tinted with this colour. */
  tint: string
  appearance: 'light' | 'dark'
  keep: readonly ColorRole[]
}

export type SourceResult = { ok: true; proposals: Proposal[] } | { ok: false; error: string }

/**
 * The seam of palette generation (spec 049). A source turns a request into proposals; suggest.ts checks, adjusts
 * or drops them. The industry table and the mood mode plug in here by listing their modes.
 */
export type PaletteSource = {
  modes: readonly SuggestPaletteInput['mode'][]
  propose: (req: SuggestPaletteInput) => SourceResult
}

/** A palette without its id; the tool gives it one when it is stored. */
export type GeneratedPalette = Omit<PaletteOption, 'id'>

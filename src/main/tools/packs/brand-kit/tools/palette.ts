import { randomUUID } from 'node:crypto'
import {
  PaletteOption as PaletteOptionSchema,
  SuggestPaletteInput,
  TintScaleInput,
} from '@shared/brand-palette'
import type { PaletteOption } from '@shared/brand-palette'
import { createOptionRegistry } from '../../../../brand/options'
import { suggestPalettes } from '../../../../brand/palette/suggest'
import { tintScalePalette } from '../../../../brand/palette/tint-scale'
import { warningNote } from '../../../../brand/palette/warning-note'
import { defineTool } from '../../../types'
import type { ToolContext, ToolDefinition } from '../../../types'
import { brandSuggestPalette, brandTintScale } from '../manifest-palette'

/** Stores the palettes by id for the buttons and shows them as one palette card. */
async function showPalettes(ctx: ToolContext, made: PaletteOption[]): Promise<void> {
  const palettes = made.map((p) => PaletteOptionSchema.parse(p))
  await createOptionRegistry(ctx.sessionDir).addPalettes(palettes)
  await ctx.emit({ type: 'palette-options', id: randomUUID(), palettes })
}

const STOP =
  'Tell the user in one line each what the palettes are, say which one you recommend and why, and stop: they apply one with a button. Never write a hex code yourself and do not call brand_create with these colours.'

/**
 * brand_suggest_palette (spec 057, archive 049): you choose the inputs, code makes and checks the colours. The
 * palettes are kept by id; the card's button applies one by id, so no hex code ever comes from the model.
 */
export const brandSuggestPaletteTool: ToolDefinition = defineTool({
  manifest: brandSuggestPalette,
  input: SuggestPaletteInput,
  run: async (input, ctx) => {
    const made = suggestPalettes(input)
    if (!made.ok)
      return { status: 'error', error: made.error, fix: 'Change the inputs and try again.' }
    const palettes: PaletteOption[] = made.palettes.map((p) => ({ ...p, id: randomUUID() }))
    await showPalettes(ctx, palettes)
    const best = palettes.find((p) => p.recommended)
    return {
      status: 'ok',
      summary: `${palettes.length} checked palettes are shown in the chat (all pass the contrast checks); "${best?.name ?? palettes[0]?.name}" is the recommendation. ${STOP}${warningNote(palettes)}`,
      handles: [],
    }
  },
})

/** brand_tint_scale: a 50 to 950 scale of one colour as a palette option; saves nothing. */
export const brandTintScaleTool: ToolDefinition = defineTool({
  manifest: brandTintScale,
  input: TintScaleInput,
  run: async ({ color, appearance }, ctx) => {
    const made = tintScalePalette(color, appearance ?? 'light')
    if (!made)
      return {
        status: 'error',
        error: `No readable palette can be made around ${color}.`,
        fix: 'Try another colour or the other appearance.',
      }
    await showPalettes(ctx, [{ ...made, id: randomUUID() }])
    return {
      status: 'ok',
      summary:
        'The tint scale is shown in the chat as a palette option (its shades are listed on the card; contrast is checked). Tell the user in one line what it is and stop; they apply it with the button. Never write a hex code yourself.',
      handles: [],
    }
  },
})

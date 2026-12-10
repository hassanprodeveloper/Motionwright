import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import type { PaletteOption, TintScaleInput } from '@shared/brand-session'
import type { ToolResult } from '../agent/port'
import { tintScalePalette } from './palette-gen/tint-scale'
import { colourSource } from './propose'
import type { ProposeContext } from './propose'
import type { BrandSessionStore } from './store'

type Deps = {
  id: string
  store: Pick<BrandSessionStore, 'addPalettes'>
  add: (block: MessageBlock) => Promise<void>
}

/**
 * tint_scale (spec 049): a 50 to 950 shade scale of one colour, shown as a palette option the user may apply.
 * The colour must be in the draft or given by the user or a read (ADR 0001); nothing is saved by this tool.
 */
export async function tintScaleTool(
  d: Deps,
  input: TintScaleInput,
  context: ProposeContext,
): Promise<ToolResult> {
  if (!colourSource(input.color, context))
    return {
      ok: false,
      error: `${input.color} is not a colour you were given. A tint scale needs a colour in the draft or one the user wrote or the logo or site showed. Ask the user for a colour first.`,
    }
  const made = tintScalePalette(input.color, input.appearance ?? 'light')
  if (!made)
    return {
      ok: false,
      error: `No readable palette can be made around ${input.color}. Try another colour or the other appearance.`,
    }
  const palette: PaletteOption = { ...made, id: randomUUID() }
  await d.store.addPalettes(d.id, [palette])
  await d.add({ type: 'palette-options', id: randomUUID(), palettes: [palette] })
  return {
    ok: true,
    message:
      'The tint scale is shown in the chat as a palette option (its shades are listed on the card; contrast is checked). Tell the user in one line what it is and stop; they apply it with the button. Never write a hex code yourself and do not call propose_kit with these colours.',
  }
}

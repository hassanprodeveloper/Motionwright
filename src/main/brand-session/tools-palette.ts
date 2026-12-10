import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import type { PaletteOption, SuggestPaletteInput } from '@shared/brand-session'
import type { ToolResult } from '../agent/port'
import { suggestPalettes } from './palette-gen/suggest'
import { warningNote } from './palette-gen/warning-note'
import { colourSource } from './propose'
import type { ProposeContext } from './propose'
import type { BrandSessionStore } from './store'

type Deps = {
  id: string
  store: Pick<BrandSessionStore, 'addPalettes'>
  add: (block: MessageBlock) => Promise<void>
}

/**
 * suggest_palette (spec 049): the agent picks the inputs, code makes and checks the colours. A seed must be a colour
 * the user gave or a read showed (ADR 0001). The palettes are stored by id; the card carries them to the user, who
 * applies one with a button, so the model never writes a hex code into the draft.
 */
export async function suggestPalette(
  d: Deps,
  input: SuggestPaletteInput,
  context: ProposeContext,
): Promise<ToolResult> {
  for (const seed of [...(input.seed ?? []), ...(input.keep ?? [])])
    if (!colourSource(seed, context))
      return {
        ok: false,
        error: `${seed} is not a colour you were given. A seed must be a colour the user wrote or the logo or site showed. Ask the user for a colour, or read the logo or site first.`,
      }
  const made = suggestPalettes(input)
  if (!made.ok) return { ok: false, error: made.error }
  const palettes: PaletteOption[] = made.palettes.map((p) => ({ ...p, id: randomUUID() }))
  await d.store.addPalettes(d.id, palettes)
  await d.add({ type: 'palette-options', id: randomUUID(), palettes })
  const best = palettes.find((p) => p.recommended)
  return {
    ok: true,
    message: `${palettes.length} checked palettes are shown in the chat (all pass the contrast checks). This is the checkpoint: tell the user in one line each what the palettes are, say that "${best?.name}" is your recommendation and why, and stop. The user applies one with a button. Never write a hex code yourself and do not call propose_kit with these colours.${warningNote(palettes)}`,
  }
}

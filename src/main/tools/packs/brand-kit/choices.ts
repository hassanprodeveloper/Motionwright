import { UNNAMED_DRAFT } from '@shared/brand-kit'
import type { BrandFont, BrandKit } from '@shared/brand-kit'
import { fontStateText } from '@shared/fonts'
import type { FontCheck } from '@shared/fonts'
import type { FontGate } from '../../../fonts/gate'
import type { OptionRegistry } from '../../../brand/options'
import { missingText, patchDraft } from './draft-ops'
import type { DraftDeps, DraftPatch, PatchResult } from './draft-ops'

export type ChoiceDeps = DraftDeps & {
  registry: OptionRegistry
  gate: Pick<FontGate, 'ensure'>
}

/** What a choice did. `saved` is set when the kit saved itself because of it. */
export type Choice = {
  ok: boolean
  message: string
  saved?: BrandKit
  check?: FontCheck
}

export type Role = 'heading' | 'body' | 'both'

/** The words after a step: what is still missing, or that the kit saved itself. */
function after(done: PatchResult, what: string): Choice {
  if (done.saved)
    return {
      ok: true,
      saved: done.saved,
      message: `${what} The kit "${done.saved.name}" is complete, so it was saved.`,
    }
  const missing = missingText(done.draft)
  return {
    ok: true,
    message: `${what} The draft "${done.draft.name}" still needs ${missing.join(', ')}.`,
  }
}

/** Puts the five colours of a palette from this chat's options into the chat's draft kit (by id, never by hex). */
export async function choosePalette(
  deps: ChoiceDeps,
  sessionId: string,
  paletteId: string,
): Promise<Choice> {
  const palette = await deps.registry.palette(paletteId)
  if (!palette)
    return {
      ok: false,
      message: 'That palette is not in this chat any more. Ask for new palettes.',
    }
  const colours = palette.swatches.map((s) => ({ role: s.role, hex: s.hex }))
  const done = await patchDraft(deps, sessionId, { palette: colours })
  return after(done, `The palette "${palette.name}" is now the kit's colours.`)
}

/** The kit font for a family: the library file when there is one, else the installed family. */
export const fontOf = (check: FontCheck): BrandFont => ({
  family: check.family,
  weights: check.state === 'embedded' && check.origin === 'catalogue' ? [400] : [400, 700],
  ...(check.state === 'embedded' && check.elementId
    ? { element: { id: check.elementId, kind: 'font' as const } }
    : {}),
})

/**
 * Puts a font into the draft after the usable gate (a catalogue font is downloaded first, a font that fails is
 * refused and the draft stays as it was). The family comes from the registry or the caller, a file from the library.
 */
export async function chooseFont(
  deps: ChoiceDeps,
  sessionId: string,
  role: Role,
  pick: { candidateId?: string | undefined; family?: string | undefined },
): Promise<Choice> {
  let family = pick.family
  if (!family && pick.candidateId) family = (await deps.registry.font(pick.candidateId))?.family
  if (!family)
    return { ok: false, message: 'That font is not in this chat any more. Ask for fonts again.' }
  const draft = await deps.drafts.forSession(sessionId)
  const name = draft && draft.name !== UNNAMED_DRAFT ? draft.name : ''
  const check = await deps.gate.ensure(family, name)
  if (check.state === 'unusable')
    return { ok: false, check, message: `${fontStateText(check)} The kit was not changed.` }
  const font = fontOf(check)
  const fonts: NonNullable<DraftPatch['fonts']> =
    role === 'both' ? { heading: font, body: font } : { [role]: font }
  const where = role === 'both' ? 'heading and body' : role
  const done = await patchDraft(deps, sessionId, { fonts })
  return { ...after(done, `${check.family} is now the ${where} font.`), check }
}

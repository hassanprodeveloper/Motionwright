import type { UseFontInput } from '@shared/brand-font'
import { fontStateText } from '@shared/fonts'
import type { FontGate } from '../fonts/gate'
import type { ToolResult } from '../agent/port'
import type { BrandSessionStore } from './store'
import { checkFonts } from './tools-fonts'

type Deps = {
  id: string
  store: Pick<BrandSessionStore, 'candidates' | 'readDraft' | 'writeDraft'>
  /** The usable-font check (spec 048, task 7): the added file is in the session font store, so it counts as embedded. */
  fonts?: Pick<FontGate, 'ensure'>
}

/**
 * use_font (spec 048): the model names a font candidate and a role; code writes the family read from the file.
 * The model never writes a file path or a family for an uploaded font. The usable check is the gate's.
 */
export async function useFont(d: Deps, input: UseFontInput): Promise<ToolResult> {
  const found = (await d.store.candidates(d.id)).find((c) => c.id === input.candidateId)
  if (found?.kind !== 'font' || !found.font)
    return { ok: false, error: 'That is not a font the user added. See "Fonts the user added".' }
  const family = found.font.family
  const roles = input.role === 'both' ? (['heading', 'body'] as const) : ([input.role] as const)
  const draft = await d.store.readDraft(d.id)
  const wanted = Object.fromEntries(roles.map((r) => [r, family]))
  const checks = await checkFonts(d, wanted, draft.name ?? '')
  for (const check of Object.values(checks ?? {}))
    if (check.state === 'unusable')
      return { ok: false, error: `${fontStateText(check)} The draft was not changed.` }
  const next = { ...draft, fonts: { ...draft.fonts }, sources: { ...draft.sources } }
  for (const role of roles) {
    next.fonts[role] = family
    next.sources[`fonts.${role}`] = 'user'
  }
  await d.store.writeDraft(d.id, next)
  const where = input.role === 'both' ? 'heading and body' : input.role
  return { ok: true, message: `${family} is now the ${where} font, from the user's own file.` }
}

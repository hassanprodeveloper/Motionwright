import type { UseFontInput } from '@shared/brand-font'
import type { ToolResult } from '../agent/port'
import type { BrandSessionStore } from './store'

type Deps = {
  id: string
  store: Pick<BrandSessionStore, 'candidates' | 'readDraft' | 'writeDraft'>
}

/**
 * use_font (spec 048): the model names a font candidate and a role; code writes the family read from the file
 * and links the file. The model never writes a file path or a family for an uploaded font.
 */
export async function useFont({ id, store }: Deps, input: UseFontInput): Promise<ToolResult> {
  const found = (await store.candidates(id)).find((c) => c.id === input.candidateId)
  if (found?.kind !== 'font' || !found.font)
    return { ok: false, error: 'That is not a font the user added. See "Fonts the user added".' }
  const roles = input.role === 'both' ? (['heading', 'body'] as const) : ([input.role] as const)
  const draft = await store.readDraft(id)
  const next = {
    ...draft,
    fonts: { ...draft.fonts },
    fontFiles: { ...draft.fontFiles },
    sources: { ...draft.sources },
  }
  for (const role of roles) {
    next.fonts[role] = found.font.family
    next.fontFiles[role] = found.id
    next.sources[`fonts.${role}`] = 'user'
  }
  await store.writeDraft(id, next)
  const where = input.role === 'both' ? 'heading and body' : input.role
  return {
    ok: true,
    message: `${found.font.family} is now the ${where} font, from the user's own file.`,
  }
}

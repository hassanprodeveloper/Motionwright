import type { BrandAssetRole, BrandKit } from '@shared/brand'
import type { BrandDraft } from '@shared/brand-session'
import type { BrandSessionStore } from './store'

export type ImportFont = (
  kitId: string,
  role: Extract<BrandAssetRole, 'heading-font' | 'body-font'>,
  path: string,
) => Promise<BrandKit | null>

type Deps = {
  store: Pick<BrandSessionStore, 'candidatePath'>
  /** Copies a file into a kit as its logo through the spec 010 asset import (size and content rules). */
  importLogo: (kitId: string, path: string) => Promise<BrandKit | null>
  /** The same import for a font file (spec 010 `heading-font` and `body-font` roles). */
  importFont: ImportFont
}

const FONT_ROLES = [
  ['heading', 'heading-font'],
  ['body', 'body-font'],
] as const

/**
 * Copies the draft's chosen logo and the font files the user added into the saved kit, through the spec 010
 * import. A font used for both roles is imported once per role, so the kit holds one file for each.
 */
export async function importDraftFiles(
  { store, importLogo, importFont }: Deps,
  sessionId: string,
  draft: BrandDraft,
  kit: BrandKit,
): Promise<BrandKit> {
  let result = kit
  const logo = draft.logo ? await store.candidatePath(sessionId, draft.logo) : undefined
  if (logo) result = (await importLogo(kit.id, logo)) ?? result
  for (const [role, assetRole] of FONT_ROLES) {
    const id = draft.fontFiles?.[role]
    const path = id ? await store.candidatePath(sessionId, id) : undefined
    if (path) result = (await importFont(kit.id, assetRole, path)) ?? result
  }
  return result
}

import { randomUUID } from 'node:crypto'
import { UNNAMED_DRAFT } from '@shared/brand-kit'
import type { BrandFont, BrandKit, BrandKitInProgress, PaletteColor } from '@shared/brand-kit'
import type { DraftStore } from './drafts'
import type { BrandKitStore } from './kit-files'

export type DraftDeps = { drafts: DraftStore; kits: BrandKitStore; now?: () => Date }

/** What a step changes in the draft; only the fields given change. */
export type DraftPatch = {
  name?: string
  palette?: PaletteColor[]
  fonts?: { heading?: BrandFont; body?: BrandFont }
  tone?: string
}

/** The five roles a kit made in a chat must have before it saves itself. */
const AUTOSAVE_ROLES = ['primary', 'secondary', 'accent', 'background', 'text'] as const

/** Named, five colours, two fonts (spec 057 AC-10). */
export function isComplete(d: BrandKitInProgress): boolean {
  return (
    d.name !== UNNAMED_DRAFT &&
    AUTOSAVE_ROLES.every((r) => d.palette.some((c) => c.role === r)) &&
    d.fonts.heading !== undefined &&
    d.fonts.body !== undefined
  )
}

/** What is still missing, in plain words (empty when the kit saves itself). */
export function missingText(d: BrandKitInProgress): string[] {
  const out: string[] = []
  if (d.name === UNNAMED_DRAFT) out.push('a name')
  const roles = AUTOSAVE_ROLES.filter((r) => !d.palette.some((c) => c.role === r))
  if (roles.length) out.push(`the colours ${roles.join(', ')}`)
  if (!d.fonts.heading) out.push('a heading font')
  if (!d.fonts.body) out.push('a body font')
  return out
}

export type PatchResult = { draft: BrandKitInProgress; saved?: BrandKit }

/**
 * Applies a step to the chat's draft (made when missing, as soon as there is something to keep). When the draft is
 * then complete it becomes a saved kit by itself and the draft file goes away (spec 057 AC-9, AC-10).
 */
export async function patchDraft(
  { drafts, kits, now = () => new Date() }: DraftDeps,
  sessionId: string,
  patch: DraftPatch,
): Promise<PatchResult> {
  const at = now().toISOString()
  const found = await drafts.forSession(sessionId)
  const base: BrandKitInProgress = found ?? {
    id: randomUUID(),
    status: 'draft',
    name: UNNAMED_DRAFT,
    palette: [],
    fonts: {},
    tone: '',
    sourceSessionId: sessionId,
    createdAt: at,
    updatedAt: at,
  }
  const draft: BrandKitInProgress = {
    ...base,
    ...(patch.name ? { name: patch.name } : {}),
    ...(patch.palette ? { palette: patch.palette } : {}),
    ...(patch.tone !== undefined ? { tone: patch.tone } : {}),
    fonts: { ...base.fonts, ...patch.fonts },
    updatedAt: at,
  }
  if (!isComplete(draft)) return { draft: await drafts.save(draft) }
  const { heading, body } = draft.fonts
  if (!heading || !body) return { draft: await drafts.save(draft) }
  const saved = await kits.create(
    {
      name: draft.name,
      palette: draft.palette,
      fonts: { heading, body },
      tone: draft.tone,
      rules: { do: [], dont: [] },
    },
    { sourceSessionId: sessionId },
  )
  await drafts.remove(draft.id)
  return { draft, saved }
}

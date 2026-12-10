import { readFile, stat } from 'node:fs/promises'
import { MAX_FONT_BYTES } from '@shared/fonts'
import type { FontCheck } from '@shared/fonts'
import type { BrandDraft, BrandSession } from '@shared/brand-session'
import type { BrandKit } from '@shared/brand'
import { sniffFont } from '../brand/sniff'
import type { FontGate } from '../fonts/gate'
import type { FontInfo } from '../fonts/install'
import type { SessionFonts } from '../fonts/session-fonts'
import { applyEdit } from './draft-ops'
import type { BrandSessionStore } from './store'

type Role = 'heading' | 'body'
const ROLES: readonly Role[] = ['heading', 'body']

type Deps = {
  store: BrandSessionStore
  gate: FontGate
  files: SessionFonts
  /** The native open dialog for a font file; undefined when the user cancels. */
  pick: () => Promise<string | undefined>
  inspect: (bytes: Buffer) => FontInfo
  /** Copies a file into a kit through the spec 010 asset import, or removes the kit's font file. */
  importFont: (kitId: string, role: Role, path: string) => Promise<unknown>
  clearFont: (kitId: string, role: Role) => Promise<unknown>
  /** The bytes of a kit's own font file. */
  readKitFont: (kit: BrandKit, role: Role) => Promise<Buffer | undefined>
}

export type FontActions = ReturnType<typeof createFontActions>

/** What a brand session does with fonts: check, choose, add a file, and keep the kit's font files in step (spec 048, task 7). */
export function createFontActions(d: Deps) {
  const checks = async (id: string, draft: BrandDraft) => {
    const out: Partial<Record<Role, FontCheck>> = {}
    for (const role of ROLES) {
      const family = draft.fonts[role]
      if (family) out[role] = await d.gate.check(id, family)
    }
    return out
  }

  /** Puts a family into the draft when it is usable (a catalogue font is downloaded first); a refusal changes nothing. */
  const use = async (id: string, role: Role, family: string): Promise<FontCheck> => {
    const draft = await d.store.readDraft(id)
    const check = await d.gate.ensure(id, family, draft.name ?? '')
    if (check.state !== 'unusable')
      await d.store.writeDraft(id, applyEdit(draft, { fonts: { [role]: check.family } }))
    return check
  }

  const addFile = async (id: string, role: Role): Promise<FontCheck | null> => {
    const path = await d.pick()
    if (!path) return null
    if ((await stat(path)).size > MAX_FONT_BYTES) throw new Error('This file is larger than 5 MB.')
    const bytes = await readFile(path)
    const found = sniffFont(bytes)
    if ('error' in found) throw new Error(found.error)
    let family: string
    try {
      family = d.inspect(bytes).family.trim().slice(0, 60)
    } catch {
      throw new Error('This font file could not be read. Export it again as ttf, otf or woff2.')
    }
    if (!family) throw new Error('This font file has no family name.')
    await d.files.add(id, { family, ext: found.ext, origin: 'upload', bytes })
    return use(id, role, family)
  }

  /** Copies embedded fonts into the saved kit, and removes a kit font file that no longer matches the draft. */
  const sync = async (
    s: BrandSession,
    draft: BrandDraft,
    kit: BrandKit,
  ): Promise<BrandSession['syncedFonts']> => {
    const synced = { ...s.syncedFonts }
    for (const role of ROLES) {
      const family = draft.fonts[role]
      const file = family ? await d.files.find(s.id, family) : undefined
      const has = Boolean(kit.fonts[role].asset)
      if (file && (synced[role] !== file.id || !has)) {
        await d.importFont(kit.id, role, d.files.pathOf(s.id, file))
        synced[role] = file.id
      } else if (!file && has) {
        await d.clearFont(kit.id, role)
        delete synced[role]
      }
    }
    return synced
  }

  /** An improve session starts with the kit's own font files, so they count as the user's files. */
  const seed = async (id: string, kit: BrandKit): Promise<void> => {
    const synced: NonNullable<BrandSession['syncedFonts']> = {}
    for (const role of ROLES) {
      const asset = kit.fonts[role].asset
      const bytes = asset ? await d.readKitFont(kit, role) : undefined
      const found = bytes ? sniffFont(bytes) : undefined
      if (!bytes || !found || 'error' in found) continue
      const f = await d.files.add(id, {
        family: kit.fonts[role].family,
        ext: found.ext,
        origin: 'upload',
        bytes,
      })
      synced[role] = f.id
    }
    await d.store.touch(id, { syncedFonts: synced })
  }

  return { checks, use, addFile, sync, seed }
}

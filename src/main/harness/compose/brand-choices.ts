import { randomUUID } from 'node:crypto'
import { basename, join } from 'node:path'
import { MAX_FONT_BYTES } from '@shared/fonts'
import type { BrandKit } from '@shared/brand-kit'
import type { ChatBlock } from '@shared/chat-blocks'
import type { KitFontSet } from '@shared/ipc/harness/contract-brand'
import type { FontUsed } from '@shared/ipc/harness/contract-fonts'
import { createOptionRegistry } from '../../brand/options'
import { addFontFile } from '../../fonts/file-add'
import { chooseFont, choosePalette } from '../../tools/packs/brand-kit/choices'
import { setKitFont } from '../../tools/packs/brand-kit/kit-font'
import type { ChoiceDeps, Role } from '../../tools/packs/brand-kit/choices'
import { createDraftStore } from '../../tools/packs/brand-kit/drafts'
import { createBrandKitStore } from '../../tools/packs/brand-kit/store'
import { announceSaved } from '../../tools/packs/brand-kit/saved'
import { snapshotKit } from '../../tools/packs/brand-kit/snapshot'
import type { Assets } from './assets'
import type { Core } from './core'
import type { Fonts } from './fonts'
import { readCapped, sessionExists } from './brand-guards'
import type { HarnessDeps } from './types'

type Used = { ok: boolean; message: string; saved: boolean }

/**
 * What the Use buttons and the kit font fields do (spec 057): the same choices as the tools, run from IPC with
 * the main-process services. The renderer sends ids; the options are looked up in the chat's registry.
 */
export function composeBrandChoices(deps: HarnessDeps, core: Core, assets: Assets, fonts: Fonts) {
  const { dataDir } = deps
  const kits = createBrandKitStore(dataDir)
  const drafts = createDraftStore(dataDir)
  const sessionDir = (id: string): string => join(dataDir, 'sessions', id)
  const depsFor = (sessionId: string): ChoiceDeps => ({
    kits,
    drafts,
    registry: createOptionRegistry(sessionDir(sessionId)),
    gate: fonts.gate,
  })
  const announce = (sessionId: string, kit: BrandKit) =>
    announceSaved(
      {
        snapshot: async (k) => {
          const ctx = {
            sessionDir: sessionDir(sessionId),
            outputs: assets.outputFiles,
            session: { id: sessionId },
          }
          await snapshotKit(ctx, k, 'Saved automatically')
        },
        apply: async (id) => {
          await core.access.updateState(sessionId, { brandKitId: id })
        },
        note: async (text) => {
          await core.chat.add(sessionId, { type: 'note', id: (deps.newId ?? randomUUID)(), text })
        },
      },
      kit,
    )
  /** Marks the card the user clicked, so it shows what was applied. */
  const mark = async (
    sessionId: string,
    pick: (b: ChatBlock) => Record<string, unknown> | undefined,
  ) => {
    const { blocks } = await core.chat.read(sessionId)
    for (const b of blocks.slice().reverse()) {
      const patch = pick(b)
      if (patch) return void (await core.chat.patch(sessionId, b.id, patch))
    }
  }
  const noChat = { ok: false, saved: false, message: 'That chat is not here.' }
  const usePalette = async (sessionId: string, paletteId: string): Promise<Used> => {
    if (!(await sessionExists(core.store, sessionId))) return noChat
    const done = await choosePalette(depsFor(sessionId), sessionId, paletteId)
    if (done.ok)
      await mark(sessionId, (b) =>
        b.type === 'palette-options' && b.palettes.some((p) => p.id === paletteId)
          ? { appliedId: paletteId }
          : undefined,
      )
    if (done.saved) await announce(sessionId, done.saved)
    return { ok: done.ok, message: done.message, saved: done.saved !== undefined }
  }
  const useFont = async (
    sessionId: string,
    role: Role,
    pick: { candidateId?: string | undefined; family?: string | undefined },
  ): Promise<FontUsed> => {
    if (!(await sessionExists(core.store, sessionId))) return noChat
    const done = await chooseFont(depsFor(sessionId), sessionId, role, pick)
    const id = pick.candidateId
    if (done.ok && id)
      await mark(sessionId, (b) =>
        b.type === 'font-options' && b.fonts.some((f) => f.id === id)
          ? { used: [...(b.used ?? []), { id, role }] }
          : undefined,
      )
    if (done.saved) await announce(sessionId, done.saved)
    return {
      ok: done.ok,
      message: done.message,
      saved: done.saved !== undefined,
      ...(done.check ? { check: done.check } : {}),
    }
  }
  const addFile = async (sessionId: string, role: Role): Promise<FontUsed | null> => {
    const [path] = await deps.native.pickElementFiles('font')
    if (!path) return null
    try {
      const added = await addFontFile(
        fonts.library,
        basename(path),
        await readCapped(path, MAX_FONT_BYTES),
      )
      return await useFont(sessionId, role, { family: added.family })
    } catch (e) {
      return { ok: false, saved: false, message: e instanceof Error ? e.message : String(e) }
    }
  }
  const kitFont = (kitId: string, role: 'heading' | 'body', family: string): Promise<KitFontSet> =>
    setKitFont({ kits, gate: fonts.gate }, kitId, role, family)
  const addKitFile = async (
    kitId: string,
    role: 'heading' | 'body',
  ): Promise<KitFontSet | null> => {
    const [path] = await deps.native.pickElementFiles('font')
    if (!path) return null
    try {
      const bytes = await readCapped(path, MAX_FONT_BYTES)
      const added = await addFontFile(fonts.library, basename(path), bytes)
      return await kitFont(kitId, role, added.family)
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : String(e) }
    }
  }
  return { usePalette, useFont, addFile, kitFont, addKitFile, drafts, kits }
}

export type BrandChoices = ReturnType<typeof composeBrandChoices>

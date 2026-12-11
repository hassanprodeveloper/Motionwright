import { join } from 'node:path'
import type { KitFontSet } from '@shared/ipc/harness/contract-brand'
import type { Trash } from '../../../harness/ports'
import type { DraftStore } from '../../../tools/packs/brand-kit/drafts'
import { kitsDir } from '../../../tools/packs/brand-kit/store'
import type { BrandKitStore } from '../../../tools/packs/brand-kit/store'
import type { HarnessHandlers } from '../register'

export type BrandHandlers = Pick<
  HarnessHandlers,
  | 'brand:list'
  | 'brand:get'
  | 'brand:delete'
  | 'brand:usePalette'
  | 'brand:setKitFont'
  | 'brand:addKitFontFile'
>

export type BrandHandlerDeps = {
  store: BrandKitStore
  /** `<data>`: the kit file is `kitsDir(dataDir)/<id>.json`. */
  dataDir: string
  /** W7's Trash (lead decision): delete moves the kit file there, so it can be restored. */
  trash: Pick<Trash, 'put'>
  /** Kits being made in a chat (spec 057); listed with the saved kits and deletable like them. */
  drafts: Pick<DraftStore, 'list'>
  /** The "Use this palette" button: looks the palette up by id in the chat's options (spec 057). */
  usePalette: (
    sessionId: string,
    paletteId: string,
  ) => Promise<{ ok: boolean; message: string; saved: boolean }>
  /** Sets a saved kit's heading or body font after the usable gate (spec 057 AC-8). */
  setKitFont: (kitId: string, role: 'heading' | 'body', family: string) => Promise<KitFontSet>
  /** The same with a font file the user picks; null when the dialog is cancelled. */
  addKitFontFile: (kitId: string, role: 'heading' | 'body') => Promise<KitFontSet | null>
}

/**
 * The brand viewer page (spec 051, W5); W4's `register.ts` composes it.
 * list → store.list(); get → store.get(id) ?? null; delete → unknown id: { deleted: false }; else
 * trash.put(<kit file>, { kind: 'brand-kit', title: kit.name }) → { deleted: true }. Restoring from the Trash
 * puts the file back; W5 registers `trash.onRestore('brand-kit', …)` in Phase 2 (nothing else to rebuild).
 */
export function brandHandlers({
  store,
  dataDir,
  trash,
  drafts,
  usePalette,
  setKitFont,
  addKitFontFile,
}: BrandHandlerDeps): BrandHandlers {
  return {
    'brand:list': async () =>
      [...(await store.list()), ...(await drafts.list())].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      ),
    'brand:get': async ({ id }) => (await store.get(id)) ?? null,
    'brand:delete': async ({ id }) => {
      const found = (await store.get(id)) ?? (await drafts.list()).find((d) => d.id === id)
      if (!found) return { deleted: false }
      await trash.put(join(kitsDir(dataDir), `${found.id}.json`), {
        kind: 'brand-kit',
        title: found.name,
      })
      return { deleted: true }
    },
    'brand:usePalette': ({ sessionId, paletteId }) => usePalette(sessionId, paletteId),
    'brand:setKitFont': ({ kitId, role, family }) => setKitFont(kitId, role, family),
    'brand:addKitFontFile': ({ kitId, role }) => addKitFontFile(kitId, role),
  }
}

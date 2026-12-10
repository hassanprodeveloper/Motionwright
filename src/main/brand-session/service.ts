import { readFile, stat } from 'node:fs/promises'
import { BrandKitInput, MAX_ASSET_BYTES } from '@shared/brand'
import type { BrandKit } from '@shared/brand'
import { MAX_RASTER_BYTES, draftProblems } from '@shared/brand-session'
import type { BrandSessionListItem, DraftView, SessionEdit } from '@shared/brand-session'
import { sniffLogo } from '../brand/sniff'
import type { BrandService } from '../brand/service'
import { applyEdit, draftOfKit } from './draft-ops'
import { addFontFile } from './font-add'
import { importDraftFiles } from './save-files'
import type { ImportFont } from './save-files'
import type { BrandSessionStore } from './store'

const MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
} as const

export type BrandSessionService = ReturnType<typeof createBrandSessionService>

type Deps = {
  store: BrandSessionStore
  brand: Pick<BrandService, 'get' | 'create' | 'update' | 'remove'>
  /** Copies a file into a kit as its logo through the spec 010 asset import (size and content rules). */
  importLogo: (kitId: string, path: string) => Promise<BrandKit | null>
  /** The same for a font the user added in the chat (heading and body roles). */
  importFont: ImportFont
  /** The native open dialog, shown by main. Undefined when the user cancels. */
  pickLogo: () => Promise<string | undefined>
}

/** What the renderer can do with brand kit sessions (spec 012). Save and discard are user buttons, never agent tools. */
export function createBrandSessionService({
  store,
  brand,
  importLogo,
  importFont,
  pickLogo,
}: Deps) {
  const need = async (id: string) => {
    const s = await store.get(id)
    if (!s || s.status !== 'open') throw new Error('That draft no longer exists.')
    return s
  }
  const view = async (id: string): Promise<DraftView> => {
    const session = await need(id)
    return {
      session,
      draft: await store.readDraft(id),
      swatches: await store.readSwatches(id),
      site: await store.readSite(id),
      candidates: await store.candidates(id),
      kit: session.kitId ? ((await brand.get(session.kitId)) ?? null) : null,
    }
  }
  return {
    create: async (kitId: string | null): Promise<{ id: string }> => {
      const kit = kitId ? await brand.get(kitId) : null
      if (kitId && !kit) throw new Error('That brand kit was not found.')
      const s = await store.create({ kitId })
      if (kit) await store.writeDraft(s.id, draftOfKit(kit))
      return { id: s.id }
    },
    list: async (): Promise<BrandSessionListItem[]> =>
      Promise.all(
        (await store.list()).map(async (s) => ({
          id: s.id,
          kitId: s.kitId,
          updatedAt: s.updatedAt,
          name: (await store.readDraft(s.id)).name ?? 'New brand kit',
        })),
      ),
    draft: view,
    uploadLogo: async (id: string) => {
      await need(id)
      const path = await pickLogo()
      if (!path) return null
      if ((await stat(path)).size > MAX_ASSET_BYTES)
        throw new Error('This file is larger than 5 MB.')
      const bytes = await readFile(path)
      const found = sniffLogo(bytes)
      if ('error' in found) throw new Error(found.error)
      const c = await store.addCandidate(id, {
        kind: 'upload',
        ext: found.ext,
        bytes,
        width: found.width,
        height: found.height,
      })
      await store.writeDraft(id, { ...(await store.readDraft(id)), logo: c.id })
      // The renderer draws the bytes it is given (a data address needs no cross-origin access to the media scheme).
      return {
        candidateId: c.id,
        previewUrl: c.previewUrl,
        dataUrl: `data:${MIME[found.ext]};base64,${bytes.toString('base64')}`,
      }
    },
    submitRaster: async (id: string, candidateId: string, png: Uint8Array): Promise<DraftView> => {
      await need(id)
      const c = (await store.candidates(id)).find(
        (x) => x.id === candidateId && x.kind === 'upload',
      )
      if (!c) throw new Error('Unknown logo.')
      if (png.length > MAX_RASTER_BYTES) throw new Error('The logo image is too large.')
      await store.saveRaster(id, candidateId, png)
      return view(id)
    },
    pickCandidate: async (id: string, candidateId: string | null): Promise<DraftView> => {
      await need(id)
      if (candidateId && !(await store.candidatePath(id, candidateId)))
        throw new Error('Unknown logo.')
      const draft = await store.readDraft(id)
      if (candidateId) draft.logo = candidateId
      else delete draft.logo
      await store.writeDraft(id, draft)
      return view(id)
    },
    addFont: async (id: string, name: string, data: Uint8Array): Promise<DraftView> => {
      await need(id)
      await addFontFile(store, id, name, Buffer.from(data))
      return view(id)
    },
    edit: async (id: string, patch: SessionEdit): Promise<DraftView> => {
      await need(id)
      await store.writeDraft(id, applyEdit(await store.readDraft(id), patch))
      return view(id)
    },
    save: async (id: string): Promise<BrandKit> => {
      const s = await need(id)
      const d = await store.readDraft(id)
      const problems = draftProblems(d)
      const kit = s.kitId ? await brand.get(s.kitId) : null
      const parsed = BrandKitInput.safeParse({
        name: d.name,
        colors: d.colors,
        fonts: { heading: { family: d.fonts.heading }, body: { family: d.fonts.body } },
        style: d.style ?? kit?.style ?? null,
        voice: kit?.voice ?? null,
        tone: d.tone ?? '',
      })
      if (problems.length || !parsed.success)
        throw new Error(problems.join(' ') || 'Some values are not valid yet.')
      const saved = s.kitId
        ? await brand.update(s.kitId, parsed.data)
        : await brand.create(parsed.data)
      let result: BrandKit
      try {
        result = await importDraftFiles({ store, importLogo, importFont }, id, d, saved)
      } catch (e) {
        if (!s.kitId) await brand.remove(saved.id)
        throw e
      }
      await store.close(id, 'saved')
      return result
    },
    discard: (id: string): Promise<void> => store.close(id, 'discarded'),
  }
}

import { readFile, stat } from 'node:fs/promises'
import { BrandKitInput, MAX_ASSET_BYTES } from '@shared/brand'
import type { BrandKit } from '@shared/brand'
import { MAX_RASTER_BYTES, draftProblems } from '@shared/brand-session'
import type { BrandSessionListItem, DraftView, SessionEdit } from '@shared/brand-session'
import { sniffLogo } from '../brand/sniff'
import type { BrandService } from '../brand/service'
import { applyEdit, draftOfKit, inputOf } from './draft-ops'
import type { FontActions } from './service-fonts'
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
  /** The native open dialog, shown by main. Undefined when the user cancels. */
  pickLogo: () => Promise<string | undefined>
  /** Checks, chooses and stores fonts, and copies embedded ones into the kit (spec 048, task 7). */
  fonts?: FontActions
}

/** What the renderer can do with brand kit sessions (spec 012). Saving is automatic; discard is a user button, never an agent tool. */
export function createBrandSessionService({ store, brand, importLogo, pickLogo, fonts }: Deps) {
  const need = async (id: string) => {
    const s = await store.get(id)
    if (!s || s.status !== 'open') throw new Error('That draft no longer exists.')
    return s
  }
  /** Turns a complete draft into the kit (or updates it) and remembers which kit and logo it made. */
  const syncNow = async (id: string): Promise<void> => {
    const s = await store.get(id)
    if (!s || s.status !== 'open') return
    const d = await store.readDraft(id)
    if (draftProblems(d).length) return
    const kit = s.kitId ? await brand.get(s.kitId) : null
    const parsed = BrandKitInput.safeParse({
      name: d.name,
      colors: d.colors,
      fonts: { heading: { family: d.fonts.heading }, body: { family: d.fonts.body } },
      style: d.style ?? kit?.style ?? null,
      voice: kit?.voice ?? null,
      tone: d.tone ?? '',
    })
    if (!parsed.success) return
    const isSame = kit && JSON.stringify(inputOf(kit)) === JSON.stringify(parsed.data)
    const saved = isSame
      ? kit
      : kit
        ? await brand.update(kit.id, parsed.data)
        : await brand.create(parsed.data)
    let logo = s.syncedLogo
    const file =
      d.logo && d.logo !== s.syncedLogo ? await store.candidatePath(id, d.logo) : undefined
    if (file) {
      await importLogo(saved.id, file)
      logo = d.logo
    }
    const syncedFonts = fonts ? await fonts.sync(s, d, saved) : s.syncedFonts
    if (saved.id !== s.kitId || logo !== s.syncedLogo || syncedFonts !== s.syncedFonts)
      await store.touch(id, { kitId: saved.id, syncedLogo: logo, syncedFonts })
  }
  /** One sync at a time per session, so two quick reads never make two kits. A failure waits for the next read. */
  const queue = new Map<string, Promise<void>>()
  const sync = (id: string): Promise<void> => {
    const next = (queue.get(id) ?? Promise.resolve()).then(() => syncNow(id)).catch(() => undefined)
    queue.set(id, next)
    return next
  }
  const view = async (id: string): Promise<DraftView> => {
    await need(id)
    await sync(id)
    const session = await need(id)
    const draft = await store.readDraft(id)
    return {
      session,
      draft,
      fontChecks: await fonts?.checks(id, draft),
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
      // A finished session (it made or improved a kit) whose page was left without Back would hold a slot for ever.
      for (const old of await store.list()) if (old.kitId) await store.close(old.id, 'saved')
      const s = await store.create({ kitId })
      if (kit) await store.writeDraft(s.id, draftOfKit(kit))
      if (kit) await fonts?.seed(s.id, kit)
      return { id: s.id }
    },
    /** Only unfinished drafts: once a draft has all its required values it is a kit and leaves the list. */
    list: async (): Promise<BrandSessionListItem[]> =>
      Promise.all(
        (await store.list())
          .filter((s) => !s.kitId)
          .map(async (s) => ({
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
    edit: async (id: string, patch: SessionEdit): Promise<DraftView> => {
      await need(id)
      for (const role of ['heading', 'body'] as const) {
        const family = patch.fonts?.[role]
        const check = family && fonts ? await fonts.use(id, role, family) : undefined
        if (check?.state === 'unusable') throw new Error(check.message)
      }
      const rest = fonts ? { ...patch, fonts: undefined } : patch
      await store.writeDraft(id, applyEdit(await store.readDraft(id), rest))
      return view(id)
    },
    /** A family from the font picker: installed, or a catalogue font downloaded into the session; otherwise refused with a message. */
    useFont: async (id: string, role: 'heading' | 'body', family: string) => {
      await need(id)
      const check = fonts
        ? await fonts.use(id, role, family)
        : { family, state: 'installed' as const }
      return { view: await view(id), check }
    },
    addFontFile: async (id: string, role: 'heading' | 'body') => {
      await need(id)
      const check = await fonts?.addFile(id, role)
      return check ? { view: await view(id), check } : null
    },
    /** Leaving the page: a draft that became a kit is closed, an unfinished one stays in the list. */
    leave: async (id: string): Promise<void> => {
      await need(id)
      await sync(id)
      if ((await need(id)).kitId) await store.close(id, 'saved')
    },
    discard: (id: string): Promise<void> => store.close(id, 'discarded'),
  }
}

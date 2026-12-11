import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { BrandKit, MAX_BRAND_KITS } from '@shared/brand-kit'
import type { BrandKitDraft, BrandKitPatch, BrandKitSummary } from '@shared/brand-kit'
import { kitSummary } from './kit-text'

/**
 * Brand kits live in `<data>/kits/<id>.json` (lead decision): shared across sessions, outside the ADR 0023
 * legacy wipe. Each create/update also adds a version (`kit.json`) to a `brand-kit` output in the session;
 * rolling that output back restores the kit file from that version (`restoreKit`).
 */
export const kitsDir = (dataDir: string): string => join(dataDir, 'kits')

export type BrandKitStore = {
  /** New id, version 1, timestamps now. Throws when MAX_BRAND_KITS kits exist. */
  create: (draft: BrandKitDraft, meta?: { sourceSessionId?: string }) => Promise<BrandKit>
  /** Merges the patch (null removes logo/voice), version + 1, updatedAt now; undefined when the kit is gone. */
  update: (id: string, patch: BrandKitPatch) => Promise<BrandKit | undefined>
  get: (id: string) => Promise<BrandKit | undefined>
  /** Newest update first. Files that fail BrandKit.parse are skipped, never thrown. */
  list: () => Promise<BrandKitSummary[]>
  /** True when a file was removed. */
  remove: (id: string) => Promise<boolean>
  /** Writes a kit back (rollback) with version = max(saved, given) + 1; recreates a deleted kit. */
  restore: (kit: BrandKit) => Promise<BrandKit>
}

export type StoreDeps = { now?: () => Date; newId?: () => string }

const ID = /^[0-9a-f-]{36}$/i

/** The kit merged with a patch; `null` removes logo/voice, fonts and rules merge per field. */
function merge(kit: BrandKit, patch: BrandKitPatch): BrandKit {
  const { logo, voice, fonts, rules, ...rest } = patch
  const next: BrandKit = {
    ...kit,
    ...rest,
    fonts: { ...kit.fonts, ...fonts },
    rules: { ...kit.rules, ...rules },
  }
  if (logo === null) delete next.logo
  else if (logo) next.logo = logo
  if (voice === null) delete next.voice
  else if (voice) next.voice = voice
  return next
}

/** File store over `kitsDir(dataDir)`; writes are atomic (temp file + rename). */
export function createBrandKitStore(dataDir: string, deps: StoreDeps = {}): BrandKitStore {
  const { now = () => new Date(), newId = randomUUID } = deps
  const dir = kitsDir(dataDir)
  const file = (id: string): string => join(dir, `${id}.json`)
  const save = async (kit: BrandKit): Promise<BrandKit> => {
    const parsed = BrandKit.parse(kit)
    await mkdir(dir, { recursive: true })
    const tmp = `${file(parsed.id)}.${randomUUID()}.tmp`
    await writeFile(tmp, JSON.stringify(parsed, null, 2))
    await rename(tmp, file(parsed.id))
    return parsed
  }
  const get = async (id: string): Promise<BrandKit | undefined> => {
    if (!ID.test(id)) return undefined
    try {
      const r = BrandKit.safeParse(JSON.parse(await readFile(file(id), 'utf8')))
      return r.success ? r.data : undefined
    } catch {
      return undefined
    }
  }
  const all = async (): Promise<BrandKit[]> => {
    const names = await readdir(dir).catch(() => [] as string[])
    const kits = await Promise.all(
      names.filter((n) => n.endsWith('.json')).map((n) => get(n.slice(0, -5))),
    )
    return kits.filter((k): k is BrandKit => k !== undefined)
  }
  return {
    get,
    create: async (draft, meta) => {
      if ((await all()).length >= MAX_BRAND_KITS) {
        throw new Error(`There are already ${MAX_BRAND_KITS} brand kits; delete one first.`)
      }
      const at = now().toISOString()
      const { sourceSessionId } = meta ?? {}
      return save({
        ...draft,
        id: newId(),
        version: 1,
        createdAt: at,
        updatedAt: at,
        ...(sourceSessionId ? { sourceSessionId } : {}),
      })
    },
    update: async (id, patch) => {
      const kit = await get(id)
      if (!kit) return undefined
      return save({
        ...merge(kit, patch),
        version: kit.version + 1,
        updatedAt: now().toISOString(),
      })
    },
    list: async () =>
      (await all()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(kitSummary),
    remove: async (id) => {
      if (!(await get(id))) return false
      await rm(file(id), { force: true })
      return true
    },
    restore: async (kit) => {
      const saved = await get(kit.id)
      const version = Math.max(saved?.version ?? 0, kit.version) + 1
      return save({ ...kit, version, updatedAt: now().toISOString() })
    },
  }
}

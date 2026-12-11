import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { BrandKitInProgress } from '@shared/brand-kit'
import type { BrandKitSummary } from '@shared/brand-kit'
import { kitsDir } from './kit-files'
import { swatchOf } from './kit-text'

/** Drafts live in `<data>/kits/<id>.json` next to saved kits (they fail `BrandKit.parse`, so kit lists skip them). */
export type DraftStore = {
  /** The draft the chat is making, if any. */
  forSession: (sessionId: string) => Promise<BrandKitInProgress | undefined>
  save: (draft: BrandKitInProgress) => Promise<BrandKitInProgress>
  remove: (id: string) => Promise<void>
  /** Newest first, as list rows with `status: 'draft'`. */
  list: () => Promise<BrandKitSummary[]>
}

export function createDraftStore(dataDir: string): DraftStore {
  const dir = kitsDir(dataDir)
  const all = async (): Promise<BrandKitInProgress[]> => {
    const names = await readdir(dir).catch(() => [] as string[])
    const found = await Promise.all(
      names
        .filter((n) => n.endsWith('.json'))
        .map(async (n) => {
          try {
            const r = BrandKitInProgress.safeParse(JSON.parse(await readFile(join(dir, n), 'utf8')))
            return r.success ? [r.data] : []
          } catch {
            return []
          }
        }),
    )
    return found.flat()
  }
  return {
    forSession: async (sessionId) => (await all()).find((d) => d.sourceSessionId === sessionId),
    save: async (draft) => {
      const parsed = BrandKitInProgress.parse(draft)
      await mkdir(dir, { recursive: true })
      const file = join(dir, `${parsed.id}.json`)
      const tmp = `${file}.${randomUUID()}.tmp`
      await writeFile(tmp, JSON.stringify(parsed, null, 2))
      await rename(tmp, file)
      return parsed
    },
    remove: async (id) => {
      await rm(join(dir, `${id}.json`), { force: true })
    },
    list: async () =>
      (await all())
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((d) => ({
          id: d.id,
          status: 'draft' as const,
          sessionId: d.sourceSessionId,
          name: d.name,
          version: 1,
          updatedAt: d.updatedAt,
          swatch: swatchOf(d.palette),
        })),
  }
}

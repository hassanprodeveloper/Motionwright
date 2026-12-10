import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { Candidate } from '@shared/brand-session'
import {
  BrandDraft,
  BrandSession,
  MAX_OPEN_SESSIONS,
  PaletteOption,
  SiteCues,
  Swatch,
} from '@shared/brand-session'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEntry } from '../generations/store'
import { foldChat } from '../generations/store'
import { createCandidates } from './candidates'
import type { NewCandidate } from './candidates'

export type BrandSessionStore = ReturnType<typeof createBrandSessionStore>
type Options = { root: string; trashRoot: string }

const EMPTY_DRAFT: BrandDraft = { colors: {}, fonts: {}, sources: {} }

/**
 * Brand kit sessions as folders under `<data>/brand-sessions/<id>/` (spec 012): `session.json`, `chat.ndjson`,
 * `draft.json`, `swatches.json`, `site.json`, `candidates/`. Never under `generations/`, so no list, gallery
 * or storage scan sees them. Closing (saved or discarded) moves the folder to the global trash.
 */
export function createBrandSessionStore({ root, trashRoot }: Options) {
  const dir = (id: string): string => join(root, id)
  const file = (id: string, name: string): string => join(dir(id), name)
  const readJson = async <T>(
    id: string,
    name: string,
    parse: (raw: unknown) => T,
    fallback: T,
  ): Promise<T> => {
    try {
      return parse(JSON.parse(await readFile(file(id, name), 'utf8')))
    } catch {
      return fallback
    }
  }
  /** Written whole or not at all: a crash never leaves half a file. */
  const writeAtomic = async (id: string, name: string, value: unknown): Promise<void> => {
    await writeFile(`${file(id, name)}.tmp`, JSON.stringify(value, null, 2))
    await rename(`${file(id, name)}.tmp`, file(id, name))
  }
  const get = (id: string): Promise<BrandSession | undefined> =>
    readJson(id, 'session.json', (r) => BrandSession.parse(r), undefined)
  const list = async (): Promise<BrandSession[]> => {
    const ids = await readdir(root).catch(() => [])
    const all = await Promise.all(ids.map(get))
    return all
      .filter((s): s is BrandSession => s?.status === 'open')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id))
  }
  const save = async (s: BrandSession): Promise<BrandSession> => {
    await writeAtomic(s.id, 'session.json', s)
    return s
  }
  const touch = async (id: string, patch: Partial<BrandSession> = {}): Promise<void> => {
    const s = await get(id)
    if (s) await save({ ...s, ...patch, updatedAt: new Date().toISOString() })
  }

  return {
    folder: dir,
    root,
    get,
    list,
    create: async ({ kitId }: { kitId: string | null }): Promise<BrandSession> => {
      if ((await list()).length >= MAX_OPEN_SESSIONS)
        throw new Error(`You have ${MAX_OPEN_SESSIONS} drafts open. Finish or discard one first.`)
      const now = new Date().toISOString()
      const s: BrandSession = {
        id: randomUUID(),
        kitId,
        createdAt: now,
        updatedAt: now,
        status: 'open',
      }
      await mkdir(file(s.id, 'candidates'), { recursive: true })
      await writeFile(file(s.id, 'chat.ndjson'), '')
      await writeAtomic(s.id, 'draft.json', EMPTY_DRAFT)
      return save(s)
    },
    saveSessionId: (id: string, sessionId: string | undefined) => touch(id, { sessionId }),
    touch,
    /** Marks the session saved or discarded and moves its folder to the global trash. */
    close: async (id: string, status: 'saved' | 'discarded'): Promise<void> => {
      const s = await get(id)
      if (!s) throw new Error('That draft no longer exists.')
      await save({ ...s, status, updatedAt: new Date().toISOString() })
      await mkdir(trashRoot, { recursive: true })
      await rename(dir(id), join(trashRoot, `brandsession-${id}-${Date.now()}`))
    },
    readDraft: (id: string): Promise<BrandDraft> =>
      readJson(id, 'draft.json', (r) => BrandDraft.parse(r), EMPTY_DRAFT),
    writeDraft: async (id: string, draft: BrandDraft): Promise<void> => {
      await writeAtomic(id, 'draft.json', BrandDraft.parse(draft))
      await touch(id)
    },
    readSwatches: (id: string): Promise<Swatch[]> =>
      readJson(id, 'swatches.json', (r) => z.array(Swatch).parse(r), []),
    writeSwatches: (id: string, swatches: Swatch[]) => writeAtomic(id, 'swatches.json', swatches),
    /** Palettes made by suggest_palette (spec 049): the card only carries ids; the colours are read from here. */
    readPalettes: (id: string): Promise<PaletteOption[]> =>
      readJson(id, 'palettes.json', (r) => z.array(PaletteOption).parse(r), []),
    addPalettes: async (id: string, palettes: PaletteOption[]): Promise<void> => {
      const old = await readJson(id, 'palettes.json', (r) => z.array(PaletteOption).parse(r), [])
      await writeAtomic(id, 'palettes.json', [...old, ...palettes])
    },
    readSite: (id: string): Promise<SiteCues | null> =>
      readJson(id, 'site.json', (r) => SiteCues.parse(r), null),
    writeSite: (id: string, site: SiteCues) => writeAtomic(id, 'site.json', site),
    ...createCandidates(dir, (id) => touch(id)),
    appendChat: async (id: string, entry: ChatEntry): Promise<void> => {
      await appendFile(file(id, 'chat.ndjson'), `${JSON.stringify(entry)}\n`)
    },
    readChat: async (id: string): Promise<MessageBlock[]> =>
      foldChat(await readFile(file(id, 'chat.ndjson'), 'utf8').catch(() => '')),
    /** The 011 privacy notice is shown with the first site read of a session. */
    noticeShown: async (id: string): Promise<boolean> =>
      readFile(file(id, 'notice.flag'), 'utf8').then(
        () => true,
        () => false,
      ),
    markNotice: (id: string) => writeFile(file(id, 'notice.flag'), '1'),
    appendDecision: (id: string, text: string) =>
      appendFile(file(id, 'decisions.md'), `- ${text.replace(/\s+/g, ' ').trim()}\n`),
    readDecisions: async (id: string): Promise<string[]> =>
      (await readFile(file(id, 'decisions.md'), 'utf8').catch(() => ''))
        .split('\n')
        .filter((l) => l.startsWith('- '))
        .map((l) => l.slice(2)),
    remove: (id: string) => rm(dir(id), { recursive: true, force: true }),
  }
}

export type { Candidate, NewCandidate }

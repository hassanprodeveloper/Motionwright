import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename as moveFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Session, TabsState } from '@shared/sessions'

export type SessionPatch = Partial<Omit<Session, 'id' | 'createdAt'>>

export type SessionStore = {
  create: (title: string) => Promise<Session>
  get: (id: string) => Promise<Session | undefined>
  /** Newest first. */
  list: () => Promise<Session[]>
  rename: (id: string, title: string) => Promise<Session>
  update: (id: string, patch: SessionPatch) => Promise<Session>
  delete: (id: string) => Promise<void>
  readTabs: () => Promise<TabsState>
  /** Throws when more than MAX_TABS are open. */
  writeTabs: (tabs: TabsState) => Promise<void>
}

/** Writes via a temp file then renames, so a crash never leaves half a file. */
async function writeJson(path: string, value: unknown): Promise<void> {
  const tmp = `${path}.tmp`
  await writeFile(tmp, JSON.stringify(value, null, 2))
  await moveFile(tmp, path)
}

/** Sessions live in `<data>/sessions/<id>/session.json`; tab state in `<data>/ui/tabs.json`. */
export function createSessionStore(dataDir: string): SessionStore {
  const root = join(dataDir, 'sessions')
  const dir = (id: string): string => join(root, id)
  const tabsFile = join(dataDir, 'ui', 'tabs.json')

  const get: SessionStore['get'] = async (id) => {
    try {
      return Session.parse(JSON.parse(await readFile(join(dir(id), 'session.json'), 'utf8')))
    } catch {
      return undefined
    }
  }

  const update: SessionStore['update'] = async (id, patch) => {
    const current = await get(id)
    if (!current) throw new Error('This session does not exist.')
    const next = Session.parse({ ...current, ...patch, updatedAt: new Date().toISOString() })
    await writeJson(join(dir(id), 'session.json'), next)
    return next
  }

  return {
    get,
    update,
    create: async (title) => {
      const now = new Date().toISOString()
      const session = Session.parse({ id: randomUUID(), title, createdAt: now, updatedAt: now })
      await mkdir(dir(session.id), { recursive: true })
      await writeJson(join(dir(session.id), 'session.json'), session)
      await writeFile(join(dir(session.id), 'chat.ndjson'), '')
      return session
    },
    list: async () => {
      const ids = await readdir(root).catch(() => [])
      const all = await Promise.all(ids.map(get))
      return all
        .filter((s): s is Session => s !== undefined)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
    },
    rename: (id, title) => update(id, { title }),
    delete: (id) => rm(dir(id), { recursive: true, force: true }),
    readTabs: async () => {
      try {
        return TabsState.parse(JSON.parse(await readFile(tabsFile, 'utf8')))
      } catch {
        return { open: [], active: null }
      }
    },
    writeTabs: async (tabs) => {
      const valid = TabsState.parse(tabs)
      await mkdir(join(dataDir, 'ui'), { recursive: true })
      await writeJson(tabsFile, valid)
    },
  }
}

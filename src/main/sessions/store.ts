import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename as moveFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Session, TabsState } from '@shared/sessions'

export type SessionPatch = Partial<Omit<Session, 'id' | 'createdAt'>>
/** A patch, or a function of the fresh session that returns one; the function runs inside the lock. */
export type SessionUpdate = SessionPatch | ((current: Session) => SessionPatch)

export type SessionStore = {
  create: (title: string) => Promise<Session>
  get: (id: string) => Promise<Session | undefined>
  /** Newest activity (`updatedAt`) first, ties by id. */
  list: () => Promise<Session[]>
  rename: (id: string, title: string) => Promise<Session>
  /**
   * Read-modify-write of `session.json`, serialised per session so concurrent updates never lose
   * fields. Every workstream writes sessions only through this. Changes that depend on the current
   * value (adding to or removing from `state.waitingOn`, `notes`, `plan`, `loadedTools`) must use the
   * function form, which runs inside the lock on the fresh session. `touch: false` keeps `updatedAt`
   * (markRead, boot reset), so bookkeeping never reorders the sidebar.
   */
  update: (id: string, patch: SessionUpdate, opts?: { touch?: boolean }) => Promise<Session>
  /** Hard delete. Only undoes a create whose first message was refused; user deletes go to the trash. */
  delete: (id: string) => Promise<void>
  readTabs: () => Promise<TabsState>
  /** Throws when more than MAX_TABS are open. */
  writeTabs: (tabs: TabsState) => Promise<void>
}

/** Writes via a temp file then renames, so a crash never leaves half a file. */
async function writeJson(path: string, value: unknown): Promise<void> {
  const tmp = `${path}.${randomUUID()}.tmp`
  await writeFile(tmp, JSON.stringify(value, null, 2))
  await moveFile(tmp, path)
}

/**
 * Sessions live in `<data>/sessions/<id>/session.json`; tab state in `<data>/ui/tabs.json`. `now` is
 * injectable so tests order sessions without real-time pauses.
 */
export function createSessionStore(
  dataDir: string,
  now: () => Date = () => new Date(),
): SessionStore {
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

  const locks = new Map<string, Promise<unknown>>()
  /** Runs `work` after every earlier write of the same session has settled. */
  const serial = <T>(id: string, work: () => Promise<T>): Promise<T> => {
    const run = (locks.get(id) ?? Promise.resolve()).then(work, work)
    const tail = run.catch(() => undefined)
    locks.set(id, tail)
    void tail.then(() => locks.get(id) === tail && locks.delete(id))
    return run
  }

  const update: SessionStore['update'] = (id, patch, opts) =>
    serial(id, async () => {
      const current = await get(id)
      if (!current) throw new Error('This session does not exist.')
      const change = typeof patch === 'function' ? patch(current) : patch
      const updatedAt = opts?.touch === false ? current.updatedAt : now().toISOString()
      const next = Session.parse({ ...current, ...change, updatedAt })
      await writeJson(join(dir(id), 'session.json'), next)
      return next
    })

  return {
    get,
    update,
    create: async (title) => {
      const at = now().toISOString()
      const session = Session.parse({ id: randomUUID(), title, createdAt: at, updatedAt: at })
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
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id))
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

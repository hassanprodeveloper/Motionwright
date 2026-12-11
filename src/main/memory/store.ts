import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { MEMORY_MAX_COUNT, Memory, MemoryDraft } from '@shared/memory'
import { formatMemory, parseMemory } from './format'

export type MemoryProblem = { file: string; reason: string }
export type MemorySource = NonNullable<Memory['source']>

export type SaveResult = {
  memory: Memory
  /** The state before this save; undefined when it created the memory. */
  previous: Memory | undefined
}

export class MemoryFullError extends Error {
  constructor() {
    super(
      `Memory is full (${MEMORY_MAX_COUNT} memories). Merge related memories or forget old ones first.`,
    )
    this.name = 'MemoryFullError'
  }
}

export class MemoryNotFoundError extends Error {
  constructor(id: string) {
    super(`There is no memory with id ${id}.`)
    this.name = 'MemoryNotFoundError'
  }
}

export type MemoryStore = {
  /** Newest updated first; broken files are listed as problems, never thrown. */
  list: () => Promise<{ memories: Memory[]; problems: MemoryProblem[] }>
  get: (id: string) => Promise<Memory | undefined>
  /** New when `draft.id` is absent, otherwise an update of that memory (kind may change; the original source is kept). */
  save: (draft: MemoryDraft, source?: MemorySource) => Promise<SaveResult>
  /** Deletes one; returns what it was, or undefined when it did not exist. */
  forget: (id: string) => Promise<Memory | undefined>
  /** Deletes all; returns how many. */
  clear: () => Promise<number>
  /** Undo: writes `memory` back as it was, or deletes `id` when `memory` is undefined. */
  restore: (id: string, memory: Memory | undefined) => Promise<void>
}

export type MemoryStoreDeps = { dataDir: string; now?: () => Date; newId?: () => string }

const SAFE_ID = /^[0-9a-f-]{36}$/

/** Memories as `<data>/memory/<id>.md` files; writes are atomic (temp, then rename) and one at a time. */
export function createMemoryStore(deps: MemoryStoreDeps): MemoryStore {
  const dir = join(deps.dataDir, 'memory')
  const now = deps.now ?? (() => new Date())
  const newId = deps.newId ?? randomUUID
  let chain: Promise<unknown> = Promise.resolve()
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const run = chain.then(work, work)
    chain = run.catch(() => undefined)
    return run
  }
  const path = (id: string): string => {
    if (!SAFE_ID.test(id)) throw new MemoryNotFoundError(id)
    return join(dir, `${id}.md`)
  }

  const write = async (m: Memory): Promise<void> => {
    await mkdir(dir, { recursive: true })
    const tmp = join(dir, `.${m.id}.${randomUUID()}.tmp`)
    await writeFile(tmp, formatMemory(m))
    await rename(tmp, path(m.id))
  }

  const readAll = async () => {
    let names: string[] = []
    try {
      names = (await readdir(dir)).filter((n) => n.endsWith('.md'))
    } catch {
      /* no folder yet */
    }
    const memories: Memory[] = []
    const problems: MemoryProblem[] = []
    for (const file of names) {
      try {
        memories.push(parseMemory(await readFile(join(dir, file), 'utf8')))
      } catch (e) {
        problems.push({ file, reason: e instanceof Error ? e.message : 'Unreadable.' })
      }
    }
    memories.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id))
    return { memories, problems }
  }

  const find = async (id: string): Promise<Memory | undefined> => {
    try {
      return parseMemory(await readFile(path(id), 'utf8'))
    } catch {
      return undefined
    }
  }

  const save: MemoryStore['save'] = (rawDraft, source) =>
    serial(async () => {
      const draft = MemoryDraft.parse(rawDraft)
      const stamp = now().toISOString()
      const previous = draft.id ? await find(draft.id) : undefined
      if (draft.id && !previous) throw new MemoryNotFoundError(draft.id)
      if (!previous && (await readAll()).memories.length >= MEMORY_MAX_COUNT)
        throw new MemoryFullError()
      const src = previous?.source ?? source
      const memory = Memory.parse({
        id: previous?.id ?? newId(),
        title: draft.title,
        kind: draft.kind,
        body: draft.body,
        createdAt: previous?.createdAt ?? stamp,
        updatedAt: stamp,
        ...(src ? { source: src } : {}),
      })
      await write(memory)
      return { memory, previous }
    })

  return {
    list: () => serial(readAll),
    get: (id) => find(id),
    save,
    forget: (id) =>
      serial(async () => {
        const previous = await find(id)
        if (previous) await rm(path(id), { force: true })
        return previous
      }),
    clear: () =>
      serial(async () => {
        const { memories } = await readAll()
        await Promise.all(memories.map((m) => rm(path(m.id), { force: true })))
        return memories.length
      }),
    restore: (id, memory) =>
      serial(async () => {
        if (memory) await write(memory)
        else await rm(path(id), { force: true })
      }),
  }
}

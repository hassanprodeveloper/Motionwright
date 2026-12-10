import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import type { Output, OutputVersion } from '@shared/outputs'
import type { OutputStore } from '../../harness/ports'

type Meta = Partial<Omit<OutputVersion, 'id' | 'createdAt' | 'files'>>
export type FakeOutputs = OutputStore & {
  all: Output[]
  /** Absolute source files of every version (create = v1, then addVersion), in order. */
  added: { outputId: string; files: string[]; meta?: Meta }[]
}

/** In-memory OutputStore for tests (kernel v2: `create` makes v1 from `files`). */
export function fakeOutputs(root = '/outputs'): FakeOutputs {
  const all: Output[] = []
  const added: FakeOutputs['added'] = []
  const find = (id: string): Output => {
    const o = all.find((x) => x.id === id)
    if (!o) throw new Error(`No output ${id}`)
    return o
  }
  const push = (o: Output, files: string[], meta?: Meta): Output => {
    o.lastVersion = o.versions.length === 0 ? 1 : o.lastVersion + 1
    const id = `v${o.lastVersion}`
    added.push({ outputId: o.id, files, meta })
    o.versions.push({
      ...meta,
      id,
      createdAt: new Date().toISOString(),
      files: files.map((f) => `${id}/${basename(f)}`),
    })
    o.current = id
    return o
  }
  return {
    all,
    added,
    create: async ({ sessionId, kind, title, destination, files, meta }) => {
      const now = new Date().toISOString()
      const o: Output = {
        id: randomUUID(),
        sessionId,
        kind,
        title,
        destination,
        createdAt: now,
        updatedAt: now,
        current: 'v1',
        lastVersion: 0,
        versions: [],
        collectionIds: [],
      }
      all.push(o)
      return push(o, files, meta)
    },
    addVersion: async (ref, files, meta) => push(find(ref.outputId), files, meta),
    get: async (_sessionId, outputId) => all.find((x) => x.id === outputId),
    list: async (sessionId) => all.filter((o) => !sessionId || o.sessionId === sessionId),
    rollback: async (_s, outputId, to) => ({ ...find(outputId), current: to }),
    absolutePath: (sessionId, outputId, relative) => `${root}/${sessionId}/${outputId}/${relative}`,
  }
}
